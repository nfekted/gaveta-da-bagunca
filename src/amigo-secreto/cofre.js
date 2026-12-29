// O "link secreto": nome e lista compactados e cifrados (PBKDF2 + AES-GCM) dentro da própria URL.
// Formato: 1.<para quem é o link>.<salt>.<iv>.<conteúdo>
// Mudou o formato depois de publicar? Use outro número de versão, senão os links antigos param.

const ITERACOES = 300000;
const enc = new TextEncoder();
const dec = new TextDecoder();

function paraB64(bytes) {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function deB64(texto) {
  const s = atob(texto.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, c => c.charCodeAt(0));
}

const passar = async (bytes, fluxo) =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(fluxo)).arrayBuffer());

async function derivar(senha, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(senha), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: ITERACOES, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function lacrar(para, conteudo, senha) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const compacto = await passar(enc.encode(JSON.stringify(conteudo)), new CompressionStream('deflate-raw'));
  const cifrado = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await derivar(senha, salt), compacto);
  return ['1', paraB64(enc.encode(para)), paraB64(salt), paraB64(iv), paraB64(cifrado)].join('.');
}

export function lerEnvelope(token) {
  const partes = token.split('.');
  if (partes.length !== 5 || partes[0] !== '1') throw new Error('link inválido');
  const [para, salt, iv, cifrado] = partes.slice(1).map(deB64);
  if (salt.length !== 16 || iv.length !== 12 || cifrado.length < 17) throw new Error('link incompleto');
  return { para: dec.decode(para), salt, iv, cifrado };
}

export async function abrir(envelope, senha) {
  const { salt, iv, cifrado } = envelope;
  const compacto = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await derivar(senha, salt), cifrado);
  return JSON.parse(dec.decode(await passar(compacto, new DecompressionStream('deflate-raw'))));
}
