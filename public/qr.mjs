// QR Model 2, byte mode, error correction L, using single-block versions 3–5.
const formats = [
  { side: 29, dataWords: 55, eccWords: 15 },
  { side: 33, dataWords: 80, eccWords: 20 },
  { side: 37, dataWords: 108, eccWords: 26 }
];

function multiply(a, b) {
  let result = 0;
  while (b) {
    if (b & 1) result ^= a;
    a = (a << 1) ^ ((a & 0x80) ? 0x11d : 0);
    b >>>= 1;
  }
  return result;
}

function codewords(bytes, { dataWords, eccWords }) {
  const bits = [];
  function append(value, width) {
    for (let bit = width - 1; bit >= 0; bit--) bits.push((value >>> bit) & 1);
  }
  append(4, 4);
  append(bytes.length, 8);
  for (const byte of bytes) append(byte, 8);
  append(0, 4);
  while (bits.length % 8) bits.push(0);

  const words = [];
  for (let i = 0; i < bits.length; i += 8) {
    words.push(bits.slice(i, i + 8).reduce((word, bit) => (word << 1) | bit, 0));
  }
  for (let pad = 0; words.length < dataWords; pad++) words.push(pad % 2 ? 0x11 : 0xec);

  let generator = [1];
  for (let power = 0, root = 1; power < eccWords; power++, root = multiply(root, 2)) {
    const next = new Array(generator.length + 1).fill(0);
    generator.forEach((value, i) => {
      next[i] ^= value;
      next[i + 1] ^= multiply(value, root);
    });
    generator = next;
  }

  const remainder = [...words, ...new Array(eccWords).fill(0)];
  for (let i = 0; i < dataWords; i++) {
    const leading = remainder[i];
    generator.forEach((value, j) => { remainder[i + j] ^= multiply(leading, value); });
  }
  return [...words, ...remainder.slice(dataWords)];
}

export function qrMatrix(text) {
  const bytes = new TextEncoder().encode(text);
  const format = formats.find(({ dataWords }) => bytes.length <= dataWords - 2);
  if (!format) return null;
  const { side } = format;
  const words = codewords(bytes, format);
  const grid = Array.from({ length: side }, () => new Array(side).fill(null));
  function set(x, y, black) {
    if (x >= 0 && x < side && y >= 0 && y < side) grid[y][x] = Number(black);
  }
  for (let i = 0; i < side; i++) {
    set(i, 6, i % 2 === 0);
    set(6, i, i % 2 === 0);
  }
  for (const [cx, cy] of [[3, 3], [side - 4, 3], [3, side - 4]]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const radius = Math.max(Math.abs(dx), Math.abs(dy));
        set(cx + dx, cy + dy, radius !== 2 && radius !== 4);
      }
    }
  }
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      set(side - 7 + dx, side - 7 + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  }

  // Precomputed format information for error correction level L and mask 0.
  const formatBit = i => (0x77c4 >>> i) & 1;
  for (let i = 0; i <= 5; i++) set(8, i, formatBit(i));
  set(8, 7, formatBit(6));
  set(8, 8, formatBit(7));
  set(7, 8, formatBit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, formatBit(i));
  for (let i = 0; i < 8; i++) set(side - 1 - i, 8, formatBit(i));
  for (let i = 8; i < 15; i++) set(8, side - 15 + i, formatBit(i));
  set(8, side - 8, true);

  let bit = 0;
  let goingUp = true;
  for (let right = side - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let row = 0; row < side; row++) {
      const y = goingUp ? side - 1 - row : row;
      for (const x of [right, right - 1]) {
        if (grid[y][x] !== null) continue;
        const value = (words[bit >>> 3] ?? 0) >>> (7 - (bit & 7)) & 1;
        set(x, y, value ^ Number((x + y) % 2 === 0));
        bit++;
      }
    }
    goingUp = !goingUp;
  }
  return grid;
}

export function drawQr(canvas, text) {
  const matrix = qrMatrix(text);
  if (!matrix) {
    canvas.hidden = true;
    return;
  }
  const scale = 5;
  canvas.hidden = false;
  canvas.width = canvas.height = (matrix.length + 8) * scale;
  const context = canvas.getContext('2d');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#102018';
  matrix.forEach((row, y) => row.forEach((black, x) => {
    if (black) context.fillRect((x + 4) * scale, (y + 4) * scale, scale, scale);
  }));
}
