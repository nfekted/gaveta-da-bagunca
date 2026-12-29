// Sorteio do amigo secreto. Não usa o DOM, para poder ser testado no Node.

export function inteiroAleatorio(n) {
  // descarta a sobra para não favorecer os primeiros números
  const limite = Math.floor(0x100000000 / n) * n;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf); while (buf[0] >= limite);
  return buf[0] % n;
}

export function embaralhar(lista) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = inteiroAleatorio(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export class ErroSorteio extends Error {}

const IMPOSSIVEL = 'Com essas exclusões não existe sorteio possível. Remova alguma e tente de novo.';

/**
 * @param {number} n           quantidade de pessoas
 * @param {'aleatorio'|'circular'} modo
 * @param {[number, number][]} exclusoes  pares que não se sorteiam (vale para os dois lados)
 * @returns {number[]} alvo[i] = quem a pessoa i tirou
 */
export function sortear(n, modo, exclusoes = []) {
  if (n < 3) throw new ErroSorteio('Cadastre pelo menos 3 pessoas.');
  const pode = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => a !== b));
  for (const [a, b] of exclusoes) pode[a][b] = pode[b][a] = false;

  const minimo = modo === 'circular' ? 2 : 1;
  if (pode.some(linha => linha.filter(Boolean).length < minimo)) throw new ErroSorteio(IMPOSSIVEL);

  // Primeiro por tentativa: todo resultado válido tem a mesma chance.
  const todos = [...Array(n).keys()];
  for (let t = 0; t < 2000; t++) {
    const alvo = modo === 'circular' ? emCiclo(embaralhar(todos)) : embaralhar(todos);
    if (alvo.every((b, a) => pode[a][b])) return alvo;
  }
  // Com muitas exclusões, procura de forma dirigida.
  return modo === 'circular' ? buscarCiclo(pode) : buscarPares(pode);
}

function emCiclo(ordem) {
  const alvo = Array(ordem.length);
  ordem.forEach((p, i) => { alvo[p] = ordem[(i + 1) % ordem.length]; });
  return alvo;
}

function buscarPares(pode) {
  const n = pode.length;
  const dono = Array(n).fill(-1); // dono[b] = quem tirou b
  const tentar = (a, visto) => embaralhar([...Array(n).keys()]).some(b => {
    if (!pode[a][b] || visto.has(b)) return false;
    visto.add(b);
    if (dono[b] !== -1 && !tentar(dono[b], visto)) return false;
    dono[b] = a;
    return true;
  });
  for (const a of embaralhar([...Array(n).keys()])) {
    if (!tentar(a, new Set())) throw new ErroSorteio(IMPOSSIVEL);
  }
  const alvo = Array(n);
  dono.forEach((a, b) => { alvo[a] = b; });
  return alvo;
}

function buscarCiclo(pode) {
  const n = pode.length;
  const caminho = [0];
  const usado = new Set(caminho);
  let passos = 300000;
  const avancar = () => {
    if (caminho.length === n) return pode[caminho[n - 1]][0];
    if (--passos < 0) return false;
    const fim = caminho[caminho.length - 1];
    for (const b of embaralhar([...Array(n).keys()])) {
      if (usado.has(b) || !pode[fim][b]) continue;
      caminho.push(b); usado.add(b);
      if (avancar()) return true;
      caminho.pop(); usado.delete(b);
    }
    return false;
  };
  if (avancar()) return emCiclo(caminho);
  throw new ErroSorteio(passos < 0
    ? 'Não consegui fechar o círculo com tantas exclusões. Remova alguma ou use o modo aleatório.'
    : IMPOSSIVEL);
}
