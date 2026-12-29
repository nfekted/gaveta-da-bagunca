// Regras do bingo, sem DOM, para poder testar no Node.
import { inteiroAleatorio } from '../shared/aleatorio.js';

export const MINIMO = 10;
export const MAXIMO = 99;

export function faltantes(max, sorteados) {
  const saiu = new Set(sorteados);
  return Array.from({ length: max }, (_, i) => i + 1).filter(n => !saiu.has(n));
}

export function proximoNumero(max, sorteados) {
  const resto = faltantes(max, sorteados);
  return resto.length ? resto[inteiroAleatorio(resto.length)] : null;
}

// A frase da metade toca antes do sorteio seguinte a este total: 25 de 50, 49 de 99.
export const chegouNaMetade = (max, quantos) => quantos === Math.floor(max / 2);

// Aceita a cartela separada por vírgula, ponto, espaço ou o que mais não for número.
export function conferirCartela(texto, max, sorteados) {
  const lidos = (texto.match(/\d+/g) ?? []).map(Number);
  const numeros = [...new Set(lidos)];
  const saiu = new Set(sorteados);
  const fora = numeros.filter(n => n < 1 || n > max);
  const faltam = numeros.filter(n => !saiu.has(n) && !fora.includes(n));
  return {
    numeros, fora, faltam,
    repetidos: lidos.length - numeros.length,
    venceu: numeros.length > 0 && !fora.length && !faltam.length
  };
}
