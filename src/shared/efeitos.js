import { gsap } from 'gsap';

export const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function confete(quantidade = 110) {
  if (semMovimento) return;
  const camada = document.createElement('div');
  camada.className = 'confete';
  camada.setAttribute('aria-hidden', 'true');
  const cores = ['#e5484d', '#ffc53d', '#30a46c', '#5b9cf6', '#ffffff'];
  for (let i = 0; i < quantidade; i++) {
    const p = document.createElement('i');
    p.style.background = cores[i % cores.length];
    camada.append(p);
    gsap.fromTo(p,
      { x: innerWidth / 2, y: innerHeight * .55, rotation: 0 },
      {
        keyframes: [
          { x: gsap.utils.random(0, innerWidth), y: gsap.utils.random(0, innerHeight * .4), duration: .8, ease: 'power3.out' },
          { y: innerHeight + 40, x: `+=${gsap.utils.random(-90, 90)}`, duration: gsap.utils.random(1.6, 3), ease: 'power1.in' }
        ],
        rotation: gsap.utils.random(-900, 900),
        rotationX: gsap.utils.random(0, 720),
        delay: gsap.utils.random(0, .25)
      });
  }
  document.body.append(camada);
  setTimeout(() => camada.remove(), 4500);
}

export function neve(canvas) {
  const ctx = canvas.getContext('2d');
  let flocos = [], w = 0, h = 0;
  function medir() {
    const escala = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * escala; canvas.height = h * escala;
    ctx.setTransform(escala, 0, 0, escala, 0, 0);
    flocos = Array.from({ length: Math.round(Math.min(140, w * h / 9000)) }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: .8 + Math.random() * 2.4, fase: Math.random() * 6.28
    }));
  }
  function pintar(t) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fff';
    for (const f of flocos) {
      if (!semMovimento) {
        f.y += f.r * .28;
        f.x += Math.sin(t / 1400 + f.fase) * .25;
        if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
      }
      ctx.globalAlpha = .25 + f.r / 6;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 6.29);
      ctx.fill();
    }
    if (!semMovimento) requestAnimationFrame(pintar);
  }
  addEventListener('resize', () => { medir(); if (semMovimento) pintar(0); });
  medir();
  pintar(0);
}
