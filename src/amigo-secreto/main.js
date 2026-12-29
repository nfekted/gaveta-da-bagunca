import '../shared/base.css';
import './estilo.css';
import { gsap } from 'gsap';
import { neve, semMovimento } from '../shared/efeitos.js';
import { iniciarCadastro } from './cadastro.js';
import { iniciarPresente } from './presente.js';

const $ = id => document.getElementById(id);
const telas = ['telaInicio', 'telaCadastro', 'telaResultado', 'telaSenha', 'telaPresente', 'telaRuim'].map($);

function mostrar(id) {
  telas.forEach(t => { t.hidden = t.id !== id; });
  scrollTo(0, 0);
  if (!semMovimento) gsap.from(`#${id} > *`, { y: 24, opacity: 0, duration: .55, stagger: .08, ease: 'power3.out', clearProps: 'all' });
}

neve($('neve'));
const cadastro = iniciarCadastro(mostrar);
const presente = iniciarPresente(mostrar);

// A mesma página apresenta (sem nada depois do #), cria o sorteio (#novo) e abre um link recebido.
function rotear() {
  const hash = location.hash.slice(1);
  // quem já sorteou neste navegador cai direto na lista de envios
  const inicio = hash === '' && !cadastro.temResultado();
  $('linkDemo').hidden = inicio || (hash !== '' && hash !== 'novo');
  if (inicio) mostrar('telaInicio');
  else if (hash === '' || hash === 'novo') cadastro.mostrar();
  else presente.abrirLink(hash);
}
addEventListener('hashchange', rotear);
rotear();
