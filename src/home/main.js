import '../shared/base.css';
import './estilo.css';
import { gsap } from 'gsap';
import { Draggable } from 'gsap/Draggable';
import { semMovimento } from '../shared/efeitos.js';

gsap.registerPlugin(Draggable);

const interior = document.getElementById('interior');
// as tralhas podem ser arrastadas dentro da própria gaveta; clicar (ou Enter) dá um pulinho
gsap.utils.toArray('.treco').forEach(t => {
  Draggable.create(t, { bounds: t.closest('.interior'), onClick() { pular(t); } });
  t.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pular(t); }
  });
});
function pular(el) {
  if (semMovimento) return;
  gsap.fromTo(el.firstElementChild, { y: 0, rotation: 0 },
    { keyframes: { y: [0, -45, 0, -12, 0] }, rotation: '+=360', duration: .9 });
}

const gaveta = gsap.timeline({ paused: true })
  .fromTo(interior, { clipPath: 'inset(100% 0 0 0)', y: 40 }, { clipPath: 'inset(0% 0 0 0)', y: 0, duration: .8, ease: 'power3.out' })
  .from(interior.querySelectorAll('.projeto, .treco'), { y: 90, scale: 0, rotation: () => gsap.utils.random(-90, 90), duration: .7, stagger: .08, ease: 'back.out(1.8)' }, .25);

// as duas gavetas abrem e recolhem do mesmo jeito
function puxar(botao) {
  const gavetaEl = document.getElementById(botao.getAttribute('aria-controls'));
  const abrir = botao.getAttribute('aria-expanded') === 'false';
  botao.setAttribute('aria-expanded', abrir);
  gavetaEl.inert = !abrir;
  if (gavetaEl === interior) gaveta.progress(1).pause(); // encerra a animação de entrada
  gsap.killTweensOf(gavetaEl);
  const fim = () => { gavetaEl.hidden = !abrir; gsap.set(gavetaEl, { clearProps: 'all' }); };
  if (semMovimento) return fim();
  const fechada = { height: 0, minHeight: 0, paddingTop: 0, paddingBottom: 0, borderTopWidth: 0 };
  gavetaEl.hidden = false;
  gsap.set(gavetaEl, { overflow: 'hidden' });
  if (abrir) gsap.from(gavetaEl, { ...fechada, duration: .6, ease: 'power3.out', onComplete: fim });
  else gsap.to(gavetaEl, { ...fechada, duration: .35, ease: 'power2.in', onComplete: fim });
}
document.querySelectorAll('.frente').forEach(b => b.addEventListener('click', () => puxar(b)));

if (semMovimento) gaveta.progress(1);
else {
  gsap.from('h1 span', { y: -120, rotation: () => gsap.utils.random(-25, 25), opacity: 0, duration: 1, stagger: .12, ease: 'bounce.out' });
  gaveta.delay(.5).play();
  gsap.to('.projeto > :is(svg, img)', { rotation: 6, duration: .12, repeat: 5, yoyo: true, delay: 2.4, stagger: .15, transformOrigin: '50% 100%' });
}
