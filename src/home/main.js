import '../shared/base.css';
import './estilo.css';
import { gsap } from 'gsap';
import { Draggable } from 'gsap/Draggable';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { semMovimento } from '../shared/efeitos.js';

gsap.registerPlugin(Draggable, ScrollTrigger);

const interior = document.getElementById('interior');
const frente = document.getElementById('frente');
const trecos = gsap.utils.toArray('.treco');

// as tralhas podem ser arrastadas; clicar (ou Enter) dá um pulinho
Draggable.create(trecos, { bounds: interior, onClick() { pular(this.target); } });
trecos.forEach(t => t.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pular(t); }
}));
function pular(el) {
  if (semMovimento) return;
  gsap.fromTo(el.firstElementChild, { y: 0, rotation: 0 },
    { keyframes: { y: [0, -45, 0, -12, 0] }, rotation: '+=360', duration: .9 });
}

const gaveta = gsap.timeline({ paused: true })
  .fromTo(interior, { clipPath: 'inset(100% 0 0 0)', y: 40 }, { clipPath: 'inset(0% 0 0 0)', y: 0, duration: .8, ease: 'power3.out' })
  .from('.presente, .treco', { y: 90, scale: 0, rotation: () => gsap.utils.random(-90, 90), duration: .7, stagger: .08, ease: 'back.out(1.8)' }, .25);

let aberta = true;
frente.addEventListener('click', () => {
  aberta = !aberta;
  frente.setAttribute('aria-expanded', aberta);
  interior.inert = !aberta;
  if (semMovimento) interior.style.visibility = aberta ? '' : 'hidden';
  else if (aberta) gaveta.timeScale(1).play();
  else gaveta.timeScale(2).reverse();
});

if (semMovimento) gaveta.progress(1);
else {
  gsap.from('h1 span', { y: -120, rotation: () => gsap.utils.random(-25, 25), opacity: 0, duration: 1, stagger: .12, ease: 'bounce.out' });
  gaveta.delay(.5).play();
  gsap.to('.presente svg', { rotation: 6, duration: .12, repeat: 5, yoyo: true, delay: 2.4, transformOrigin: '50% 100%' });
  gsap.utils.toArray('.revela').forEach(el => gsap.from(el, {
    y: 50, opacity: 0, duration: .7, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' }
  }));
  gsap.from('.amostra', { rotation: -14, y: 120, ease: 'none', scrollTrigger: { trigger: '.destaque', start: 'top bottom', end: 'center center', scrub: true } });
}
