import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortear, ErroSorteio } from '../src/amigo-secreto/sorteio.js';
import { lacrar, lerEnvelope, abrir } from '../src/amigo-secreto/cofre.js';

function conferir(alvo, modo, exclusoes) {
  const n = alvo.length;
  assert.equal(new Set(alvo).size, n, 'cada pessoa é tirada uma vez');
  alvo.forEach((b, a) => assert.notEqual(a, b, 'ninguém tira a si mesmo'));
  for (const [a, b] of exclusoes) {
    assert.notEqual(alvo[a], b);
    assert.notEqual(alvo[b], a);
  }
  if (modo === 'circular') {
    let p = 0, passos = 0;
    do { p = alvo[p]; passos++; } while (p !== 0 && passos <= n);
    assert.equal(passos, n, 'um círculo só');
  }
}

test('os dois modos respeitam as regras', () => {
  const exclusoes = [[0, 1], [2, 3]];
  for (const modo of ['aleatorio', 'circular']) {
    for (let i = 0; i < 300; i++) conferir(sortear(6, modo, exclusoes), modo, exclusoes);
  }
});

test('o modo aleatório permite duas pessoas se tirarem; o circular não', () => {
  let houveDupla = false;
  for (let i = 0; i < 300; i++) {
    const a = sortear(4, 'aleatorio');
    houveDupla ||= a.some((b, x) => a[b] === x);
    const c = sortear(4, 'circular');
    assert.ok(c.every((b, x) => c[b] !== x));
  }
  assert.ok(houveDupla);
});

test('muitas exclusões ainda encontram o único círculo possível', () => {
  const n = 12, exclusoes = [];
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) if (b - a !== 1 && !(a === 0 && b === n - 1)) exclusoes.push([a, b]);
  }
  for (const modo of ['aleatorio', 'circular']) conferir(sortear(n, modo, exclusoes), modo, exclusoes);
});

test('avisa quando o sorteio é impossível', () => {
  assert.throws(() => sortear(3, 'circular', [[0, 1]]), ErroSorteio);
  assert.throws(() => sortear(4, 'aleatorio', [[0, 1], [0, 2], [0, 3]]), ErroSorteio);
  assert.throws(() => sortear(2, 'aleatorio'), ErroSorteio);
});

test('o link abre só com a senha certa e não expõe quem foi tirado', async () => {
  const conteudo = { nome: 'Beatriz', lista: '• Caneca térmica\n• Chocolate 🍫' };
  const token = await lacrar('Ana', conteudo, '4821');
  const envelope = lerEnvelope(token);
  assert.equal(envelope.para, 'Ana');
  assert.deepEqual(await abrir(envelope, '4821'), conteudo);
  await assert.rejects(abrir(envelope, '0000'));
  assert.ok(!token.includes(Buffer.from('Beatriz').toString('base64url')));
  assert.match(token, /^[\w.-]+$/);
  assert.throws(() => lerEnvelope(token.slice(0, 20)));
});
