/** Distância máxima aproximada no espaço RGB (0..441) usada como régua da sensibilidade. */
const MAX_RGB_DISTANCE = Math.sqrt(3 * 255 * 255);

/**
 * Remove o fundo por preenchimento a partir das bordas: a cor média da borda é a semente e o
 * preenchimento avança por vizinhança enquanto o pixel for parecido com a semente ou com o
 * vizinho aceito (tolera fundos com leve gradiente). Devolve uma cópia com alfa zero no fundo e
 * um suavizado de 1 pixel na transição.
 */
export function removeBackgroundPixels(
  source: Uint8ClampedArray,
  width: number,
  height: number,
  tolerance: number,
): { data: Uint8ClampedArray; changed: number } {
  const data = new Uint8ClampedArray(source);
  const total = width * height;
  if (width <= 0 || height <= 0 || total === 0) return { data, changed: 0 };

  const threshold = (Math.min(100, Math.max(0, tolerance)) / 100) * MAX_RGB_DISTANCE;
  const thresholdSq = threshold * threshold;
  const neighborSq = thresholdSq * 0.25;

  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let borderCount = 0;
  const border: number[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x !== 0 && y !== 0 && x !== width - 1 && y !== height - 1) continue;
      const index = y * width + x;
      border.push(index);
      const offset = index * 4;
      sumR += data[offset];
      sumG += data[offset + 1];
      sumB += data[offset + 2];
      borderCount++;
    }
  }
  if (borderCount === 0) return { data, changed: 0 };
  const bgR = sumR / borderCount;
  const bgG = sumG / borderCount;
  const bgB = sumB / borderCount;

  const distanceSq = (offset: number, r: number, g: number, b: number): number => {
    const dr = data[offset] - r;
    const dg = data[offset + 1] - g;
    const db = data[offset + 2] - b;
    return dr * dr + dg * dg + db * db;
  };

  const background = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  const enqueue = (index: number) => {
    if (background[index]) return;
    background[index] = 1;
    queue[tail++] = index;
  };

  // Sementes: pixels da borda próximos da cor média (o dobro da tolerância evita cortar
  // objetos que encostam na borda quando a moldura é heterogênea).
  for (const index of border) {
    if (distanceSq(index * 4, bgR, bgG, bgB) <= thresholdSq * 4) enqueue(index);
  }

  while (head < tail) {
    const index = queue[head++];
    const x = index % width;
    const y = (index - x) / width;
    const offset = index * 4;
    const r = data[offset];
    const g = data[offset + 1];
    const b = data[offset + 2];
    const neighbors: [number, number][] = [];
    if (x > 0) neighbors.push([index - 1, 0]);
    if (x < width - 1) neighbors.push([index + 1, 0]);
    if (y > 0) neighbors.push([index - width, 0]);
    if (y < height - 1) neighbors.push([index + width, 0]);
    for (const [neighbor] of neighbors) {
      if (background[neighbor]) continue;
      const no = neighbor * 4;
      const toAverage = distanceSq(no, bgR, bgG, bgB);
      if (toAverage <= thresholdSq) {
        enqueue(neighbor);
        continue;
      }
      const dr = data[no] - r;
      const dg = data[no + 1] - g;
      const db = data[no + 2] - b;
      if (dr * dr + dg * dg + db * db <= neighborSq) enqueue(neighbor);
    }
  }

  let changed = 0;
  for (let index = 0; index < total; index++) {
    if (!background[index]) continue;
    const offset = index * 4;
    if (data[offset + 3] === 0) continue;
    data[offset + 3] = 0;
    changed++;
  }

  // Suaviza apenas o primeiro anel fora do fundo quando a cor ainda é próxima da semente.
  if (changed > 0 && threshold > 0) {
    for (let index = 0; index < total; index++) {
      if (background[index]) continue;
      const x = index % width;
      const y = (index - x) / width;
      const touchesBackground =
        (x > 0 && background[index - 1]) ||
        (x < width - 1 && background[index + 1]) ||
        (y > 0 && background[index - width]) ||
        (y < height - 1 && background[index + width]);
      if (!touchesBackground) continue;
      const offset = index * 4;
      const distance = Math.sqrt(distanceSq(offset, bgR, bgG, bgB));
      if (distance < threshold * 1.5 && distance > threshold) {
        const alpha = Math.round(255 * clamp01((distance - threshold) / (threshold * 0.5)));
        data[offset + 3] = Math.min(data[offset + 3], Math.max(32, alpha));
        changed++;
      }
    }
  }

  return { data, changed };
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Aplica a remoção de fundo em uma imagem já decodificada e devolve o canvas com alfa. */
export function removeBackgroundFromImage(
  image: CanvasImageSource,
  width: number,
  height: number,
  tolerance: number,
  doc: Document = document,
): HTMLCanvasElement {
  const canvas = doc.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas indisponível");
  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height);
  const result = removeBackgroundPixels(pixels.data, width, height, tolerance);
  pixels.data.set(result.data);
  context.putImageData(pixels, 0, 0);
  return canvas;
}
