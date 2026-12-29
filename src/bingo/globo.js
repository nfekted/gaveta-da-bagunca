// As bolinhas dentro do globo: uma física simples desenhada em canvas.
const CORES = ['#e5484d', '#ffc53d', '#30a46c', '#5b9cf6', '#f08a3c'];
export const corDe = n => CORES[(n - 1) % CORES.length];

export function criarGlobo(canvas, parado) {
  const ctx = canvas.getContext('2d');
  let lado = 0, bolas = [], agito = 0, girando = false, dormindo = false, quietos = 0;
  const acordar = () => { dormindo = false; quietos = 0; };
  const raioBola = () => Math.min(lado * .085, lado / 2 * Math.sqrt(.4 / Math.max(10, bolas.length)));

  function medir() {
    const novo = canvas.clientWidth;
    if (!novo || novo === lado) return;
    const escala = Math.min(devicePixelRatio || 1, 2);
    const fator = lado ? novo / lado : 1;
    lado = novo;
    canvas.width = canvas.height = lado * escala;
    ctx.setTransform(escala, 0, 0, escala, 0, 0);
    bolas.forEach(b => { b.x *= fator; b.y *= fator; b.px = b.x; b.py = b.y; });
    acordar();
    assentar();
  }

  // Cada bola guarda onde está (x, y) e onde estava (px, py): a diferença é a velocidade.
  // As colisões corrigem a posição várias vezes por passo, o que deixa o monte firme.
  const PASSOS = 2, VOLTAS = 6;

  function passo(c, R, r) {
    const calmo = !girando && agito < .02;
    for (const b of bolas) {
      let vx = (b.x - b.px) * .985, vy = (b.y - b.py) * .985;
      if (calmo && vx * vx + vy * vy < .06) { vx *= .5; vy *= .5; } // quase parada: freia
      vy += .28 / (PASSOS * PASSOS);
      if (girando) {
        vx += -(b.y - c) / R * .12 / (PASSOS * PASSOS);
        vy += (b.x - c) / R * .34 / (PASSOS * PASSOS);
      }
      if (agito > .02 && Math.random() < .12) {
        vx += (Math.random() - .5) * 3.5 * agito;
        vy -= Math.random() * 3 * agito;
      }
      b.px = b.x; b.py = b.y;
      b.x += vx; b.y += vy;
    }
    const limite = R - r;
    for (let volta = 0; volta < VOLTAS; volta++) {
      for (let i = 0; i < bolas.length; i++) {
        for (let j = i + 1; j < bolas.length; j++) {
          const a = bolas[i], b = bolas[j];
          const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
          if (d2 >= 4 * r * r) continue;
          const d = Math.sqrt(d2) || .01, meia = (2 * r - d) / d * .5;
          a.x -= dx * meia; a.y -= dy * meia; b.x += dx * meia; b.y += dy * meia;
        }
      }
      for (const b of bolas) {
        const dx = b.x - c, dy = b.y - c, d = Math.hypot(dx, dy);
        if (d > limite) { b.x = c + dx / d * limite; b.y = c + dy / d * limite; }
      }
    }
  }

  function mover() {
    if (dormindo && !girando && agito < .02) return;
    const c = lado / 2, R = c - 8, r = raioBola();
    let maior = 0;
    const antes = bolas.map(b => [b.x, b.y]);
    for (let i = 0; i < PASSOS; i++) passo(c, R, r);
    bolas.forEach((b, i) => { maior = Math.max(maior, Math.hypot(b.x - antes[i][0], b.y - antes[i][1])); });
    agito *= .96;
    // meio segundo sem quase se mexer: o monte para de vez
    quietos = !girando && agito < .02 && maior < .25 ? quietos + 1 : 0;
    dormindo = quietos > 30;
  }

  function pintar() {
    const c = lado / 2, r = raioBola();
    ctx.clearRect(0, 0, lado, lado);
    ctx.beginPath(); ctx.arc(c, c, c - 5, 0, 6.29);
    ctx.fillStyle = 'rgb(255 255 255 / .08)'; ctx.fill();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `700 ${r * .95}px 'Bricolage Grotesque Variable', sans-serif`;
    for (const b of bolas) {
      ctx.fillStyle = corDe(b.n);
      ctx.beginPath(); ctx.arc(b.x, b.y, r - .5, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#fff8ea';
      ctx.beginPath(); ctx.arc(b.x, b.y, r * .64, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#1d2a27';
      if (r >= 8) ctx.fillText(b.n, b.x, b.y + r * .06);
    }
    ctx.lineWidth = 6; ctx.strokeStyle = '#ffc53d';
    ctx.beginPath(); ctx.arc(c, c, c - 5, 0, 6.29); ctx.stroke();
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgb(255 255 255 / .28)'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(c, c, c - 22, 3.55, 4.35); ctx.stroke();
  }

  // para quem prefere menos movimento: deixa as bolas paradas no fundo
  function assentar() {
    if (!parado) return;
    for (let i = 0; i < 160; i++) mover();
    pintar();
  }

  function nova(n) {
    const x = lado * (.25 + Math.random() * .5), y = lado * (.2 + Math.random() * .4);
    return { n, x, y, px: x, py: y };
  }

  function quadro() {
    medir();
    mover();
    pintar();
    requestAnimationFrame(quadro);
  }

  medir();
  if (parado) addEventListener('resize', medir);
  else requestAnimationFrame(quadro);

  return {
    // mantém onde estão as bolas que continuam e cria as que faltam
    definir(numeros) {
      const antes = new Map(bolas.map(b => [b.n, b]));
      bolas = numeros.map(n => antes.get(n) ?? nova(n));
      acordar();
      assentar();
    },
    agitar() { agito = 1; acordar(); },
    girar(v) { girando = v; acordar(); }
  };
}
