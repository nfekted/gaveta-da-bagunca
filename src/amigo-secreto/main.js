import '../shared/base.css';
import './estilo.css';
import { gsap } from 'gsap';
import { neve, semMovimento } from '../shared/efeitos.js';
import { iniciarCadastro } from './cadastro.js';
import { iniciarPresente } from './presente.js';

const $ = id => document.getElementById(id);
const telas = ['telaCadastro', 'telaResultado', 'telaSenha', 'telaPresente', 'telaRuim'].map($);

function mostrar(id) {
  telas.forEach(t => { t.hidden = t.id !== id; });
  scrollTo(0, 0);
  if (!semMovimento) gsap.from(`#${id} > *`, { y: 24, opacity: 0, duration: .55, stagger: .08, ease: 'power3.out', clearProps: 'all' });
}

neve($('neve'));
const cadastro = iniciarCadastro(mostrar);
const presente = iniciarPresente(mostrar);

// A mesma página cria o sorteio (sem nada depois do #) e abre um link recebido.
function rotear() {
  const hash = location.hash.slice(1);
  $('linkDemo').hidden = hash !== '';
  if (hash) presente.abrirLink(hash);
  else cadastro.mostrar();
}
addEventListener('hashchange', rotear);
rotear();
