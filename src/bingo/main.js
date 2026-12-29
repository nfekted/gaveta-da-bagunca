import '../shared/base.css';
import './estilo.css';
import { gsap } from 'gsap';
import { confete, semMovimento } from '../shared/efeitos.js';
import { MINIMO, MAXIMO, faltantes, proximoNumero, chegouNaMetade, conferirCartela } from './regras.js';
import { criarGlobo, corDe } from './globo.js';

const CHAVE = 'gaveta:bingo:1';
const $ = id => document.getElementById(id);
const audio = new Audio();
const globo = criarGlobo($('globo'), semMovimento);

const estado = carregar();
let pos = estado.sorteados.length - 1; // qual número do histórico está no pote
let vez = 0;        // muda a cada pausa ou salto; o que estava em andamento desiste
let jogando = false; // sorteio automático ligado
let ocupado = false; // sorteio manual em andamento
let soltarAudio = () => {};

function carregar() {
  const padrao = { max: 75, intervalo: 3, narracao: true, sorteados: [] };
  try {
    const s = { ...padrao, ...JSON.parse(localStorage.getItem(CHAVE)) };
    const validos = Array.isArray(s.sorteados) && s.sorteados.every(n => n >= 1 && n <= s.max);
    if (s.max >= MINIMO && s.max <= MAXIMO && validos) return s;
  } catch { /* sem armazenamento ou dado corrompido */ }
  return padrao;
}
function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch { /* segue sem salvar */ }
}

// ---------- áudio ----------
const caminho = nome => `./audio/${nome}.mp3`;
audio.addEventListener('ended', () => soltarAudio());
audio.addEventListener('error', () => soltarAudio());

function falar(nome) {
  if (!estado.narracao) return Promise.resolve();
  return new Promise(resolve => {
    soltarAudio = resolve;
    audio.src = caminho(nome);
    audio.play().catch(resolve);
  });
}
function calar() {
  audio.pause();
  soltarAudio();
}
const esperar = ms => new Promise(r => setTimeout(r, ms));

// ---------- pote ----------
function mostrarNoPote(n) {
  $('numero').textContent = n ?? '?';
  $('bola').style.setProperty('--cor', n ? corDe(n) : '#8aa0b4');
}

async function cair(n) {
  globo.agitar();
  if (semMovimento) return mostrarNoPote(n);
  gsap.set('#bola', { opacity: 0 });
  await esperar(450);
  mostrarNoPote(n);
  // sai pelo fundo do globo, passa pelo cano e quica no pote
  const alto = $('globo').getBoundingClientRect().bottom - $('bola').getBoundingClientRect().top - 20;
  await gsap.timeline()
    .fromTo('#bola', { y: alto, scale: .28, opacity: 1, rotation: -200 }, { y: alto * .45, duration: .25, ease: 'power1.in' })
    .to('#bola', { y: 0, scale: 1, rotation: 0, duration: .75, ease: 'bounce.out' });
}

// ---------- jogo ----------
const temMais = () => pos < estado.sorteados.length - 1 || estado.sorteados.length < estado.max;

// um passo: repete o próximo do histórico ou sorteia um novo
async function avancar(minhaVez) {
  if (pos < estado.sorteados.length - 1) {
    pos++;
    atualizar();
    globo.agitar();
    mostrarNoPote(estado.sorteados[pos]);
    if (!semMovimento) gsap.fromTo('#bola', { scale: .5 }, { scale: 1, duration: .4, ease: 'back.out(2)' });
    return falar(estado.sorteados[pos]);
  }
  const quantos = estado.sorteados.length;
  if (quantos === 0) await falar('inicio');
  else if (chegouNaMetade(estado.max, quantos)) await falar('metade');
  if (minhaVez !== vez) return;

  const n = proximoNumero(estado.max, estado.sorteados);
  if (n === null) return;
  estado.sorteados.push(n);
  pos = quantos;
  salvar();
  globo.definir(faltantes(estado.max, estado.sorteados));
  await cair(n);
  atualizar();
  if (estado.sorteados.length === estado.max) confete();
  if (minhaVez !== vez) return;
  await falar(n);
}

// o intervalo conta a partir do fim da narração
async function rodar(minhaVez, esperarAntes = false) {
  jogando = true;
  globo.girar(true);
  atualizar();
  while (minhaVez === vez && estado.intervalo && temMais()) {
    if (esperarAntes) await esperar(estado.intervalo * 1000);
    if (minhaVez !== vez) break;
    await avancar(minhaVez);
    esperarAntes = true;
  }
  if (minhaVez === vez) pausar();
}

function pausar() {
  vez++;
  jogando = false;
  ocupado = false;
  calar();
  globo.girar(false);
  atualizar();
}

async function sortearUm() {
  const minhaVez = ++vez;
  ocupado = true;
  atualizar();
  await avancar(minhaVez);
  if (minhaVez === vez) { ocupado = false; atualizar(); }
}

// volta (ou avança) até um número do histórico; se estava jogando, segue dali
async function irPara(i) {
  const seguia = jogando;
  pausar();
  const minhaVez = vez;
  pos = i;
  mostrarNoPote(estado.sorteados[pos]);
  if (!semMovimento) gsap.fromTo('#bola', { scale: .5, opacity: 1, y: 0 }, { scale: 1, duration: .4, ease: 'back.out(2)' });
  jogando = seguia;
  globo.girar(seguia);
  atualizar();
  await falar(estado.sorteados[pos]);
  if (seguia && minhaVez === vez) rodar(minhaVez, true);
}

// ---------- tela ----------
function atualizar() {
  const { sorteados, max, intervalo } = estado;
  const total = sorteados.length, manual = !intervalo;

  $('jogar').textContent = manual ? 'Sortear' : jogando ? 'Pausar' : total ? 'Continuar' : 'Jogar';
  $('jogar').disabled = ocupado || !temMais();
  $('voltar').disabled = pos <= 0;
  $('novo').disabled = !total;
  $('max').disabled = total > 0;
  $('avisoMax').hidden = !total;
  $('maxValor').textContent = max;

  $('situacao').textContent =
    !total ? `${max} bolas no globo`
    : pos < total - 1 ? `Revendo o ${pos + 1}º de ${total}`
    : total === max ? 'Todas as bolas saíram!'
    : `${total}º sorteado, faltam ${max - total}`;

  $('contagem').textContent = total ? `(${total} de ${max})` : '';
  $('vazio').hidden = total > 0;
  $('linha').replaceChildren(...sorteados.map((n, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = n;
    b.style.setProperty('--cor', corDe(n));
    b.ariaLabel = `Voltar ao ${n}, o ${i + 1}º sorteado`;
    if (i === pos) b.ariaCurrent = 'true';
    b.addEventListener('click', () => irPara(i));
    const li = document.createElement('li');
    li.append(b);
    return li;
  }).reverse()); // o mais recente vem primeiro
  conferir();
}

function conferir() {
  const texto = $('busca').value;
  const n = Number(texto);
  const i = estado.sorteados.indexOf(n);
  const r = $('resposta');
  r.className = 'resposta';
  if (!texto) r.textContent = '';
  else if (n < 1 || n > estado.max) r.textContent = `Este jogo vai de 1 a ${estado.max}.`;
  else if (i < 0) r.textContent = `O ${n} ainda não saiu.`;
  else { r.textContent = `O ${n} já saiu! Foi o ${i + 1}º.`; r.classList.add('sim'); }
}

function limparVeredito() {
  $('veredito').textContent = '';
  $('veredito').className = 'resposta';
}

function validarCartela() {
  const r = conferirCartela($('cartela').value, estado.max, estado.sorteados);
  const v = $('veredito');
  limparVeredito();
  if (!r.numeros.length) { v.textContent = 'Digite os números da cartela.'; return; }
  const partes = [];
  if (r.venceu) {
    partes.push(`Bingo! Cartela vencedora: saíram os ${r.numeros.length} números.`);
    v.classList.add('vencedora');
    if (jogando) pausar(); // alguém ganhou: o sorteio espera
    confete();
  } else {
    partes.push('Ainda não venceu.');
    if (r.faltam.length) partes.push(`Falta${r.faltam.length > 1 ? 'm' : ''} sair: ${r.faltam.join(', ')}.`);
    if (r.fora.length) partes.push(`Fora deste jogo (1 a ${estado.max}): ${r.fora.join(', ')}.`);
  }
  if (r.repetidos) partes.push('Há números repetidos, contados uma vez só.');
  v.textContent = partes.join(' ');
}

// ---------- eventos ----------
$('formCartela').addEventListener('submit', e => { e.preventDefault(); validarCartela(); });
$('cartela').addEventListener('input', limparVeredito);
// Enter confere, sem precisar do botão
$('cartela').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); validarCartela(); } });
$('jogar').addEventListener('click', () => {
  // baixa os áudios antes, para não engasgar no meio do jogo
  if (estado.narracao) ['metade', ...faltantes(estado.max, estado.sorteados)].forEach(n => fetch(caminho(n)).catch(() => {}));
  if (!estado.intervalo) sortearUm();
  else if (jogando) pausar();
  else rodar(++vez);
});
$('voltar').addEventListener('click', () => irPara(pos - 1));
$('novo').addEventListener('click', () => {
  if (!confirm('Começar um novo jogo? Os números sorteados serão apagados.')) return;
  pausar();
  estado.sorteados = [];
  pos = -1;
  salvar();
  gsap.set('#bola', { clearProps: 'all' });
  mostrarNoPote(null);
  globo.definir(faltantes(estado.max, []));
  $('busca').value = '';
  $('cartela').value = '';
  limparVeredito();
  atualizar();
});
$('max').addEventListener('input', e => {
  estado.max = Number(e.target.value);
  salvar();
  globo.definir(faltantes(estado.max, []));
  atualizar();
});
document.querySelectorAll('[name=intervalo]').forEach(r => r.addEventListener('change', () => {
  pausar();
  estado.intervalo = Number(r.value);
  salvar();
  atualizar();
}));
$('narracao').addEventListener('change', e => {
  estado.narracao = e.target.checked;
  salvar();
  if (!estado.narracao) calar();
});
$('busca').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, ''); conferir(); });

$('max').value = estado.max;
$('narracao').checked = estado.narracao;
const marcado = document.querySelector(`[name=intervalo][value="${estado.intervalo}"]`);
if (marcado) marcado.checked = true;
globo.definir(faltantes(estado.max, estado.sorteados));
mostrarNoPote(estado.sorteados[pos] ?? null);
atualizar();
