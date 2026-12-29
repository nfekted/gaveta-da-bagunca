import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { proximoNumero, chegouNaMetade, conferirCartela, MAXIMO } from '../src/bingo/regras.js';

test('sorteia todos os números sem repetir', () => {
  for (const max of [10, 75, 99]) {
    const saiu = [];
    let n;
    while ((n = proximoNumero(max, saiu)) !== null) saiu.push(n);
    assert.equal(saiu.length, max);
    assert.equal(new Set(saiu).size, max);
    assert.ok(saiu.every(x => x >= 1 && x <= max));
  }
});

test('a frase da metade vem antes do 26º de 50 e do 50º de 99', () => {
  assert.ok(chegouNaMetade(50, 25));
  assert.ok(chegouNaMetade(99, 49));
  assert.ok(!chegouNaMetade(99, 50));
});

test('todo número e frase tem áudio', () => {
  const nomes = ['inicio', 'metade', ...Array.from({ length: MAXIMO }, (_, i) => i + 1)];
  for (const n of nomes) assert.ok(existsSync(new URL(`../public/bingo/audio/${n}.mp3`, import.meta.url)), `${n}.mp3`);
});

test('a cartela só vence quando todos os números saíram', () => {
  assert.ok(conferirCartela('3, 7.12 20', 75, [20, 12, 7, 3, 50]).venceu);
  const r = conferirCartela('3,7,8,90,3', 75, [3, 7]);
  assert.deepEqual([r.venceu, r.faltam, r.fora, r.repetidos], [false, [8], [90], 1]);
  assert.ok(!conferirCartela('', 75, [1]).venceu);
});
