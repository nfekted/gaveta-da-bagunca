// Sorteio sem viés, usado pelo amigo secreto e pelo bingo.
export function inteiroAleatorio(n) {
  // descarta a sobra para não favorecer os primeiros números
  const limite = Math.floor(0x100000000 / n) * n;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf); while (buf[0] >= limite);
  return buf[0] % n;
}
