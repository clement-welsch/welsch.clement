function luminance(data, pixels) {
  const values = new Uint8Array(pixels);
  const histogram = new Uint32Array(256);
  for (let i = 0; i < pixels; i++) {
    const p = i * 4;
    values[i] = Math.round(.2126 * data[p] + .7152 * data[p + 1] + .0722 * data[p + 2]);
    histogram[values[i]]++;
  }
  return { values, histogram };
}

function otsuThreshold(histogram, total) {
  const weightedTotal = histogram.reduce((sum, count, value) => sum + count * value, 0);
  let darkCount = 0;
  let darkSum = 0;
  let bestVariance = 0;
  let threshold = 255;
  for (let value = 0; value < 255; value++) {
    darkCount += histogram[value];
    darkSum += histogram[value] * value;
    const lightCount = total - darkCount;
    if (!darkCount || !lightCount) continue;
    const meanDifference = darkSum / darkCount - (weightedTotal - darkSum) / lightCount;
    const variance = darkCount * lightCount * meanDifference ** 2;
    if (variance > bestVariance) {
      bestVariance = variance;
      threshold = value;
    }
  }
  return threshold;
}

function largestBrightBoundary(values, width, height, threshold) {
  const seen = new Uint8Array(values.length);
  const queue = new Int32Array(values.length);
  let largest = [];
  let largestSize = 0;
  for (let seed = 0; seed < values.length; seed++) {
    if (seen[seed] || values[seed] <= threshold) continue;

    const boundary = [];
    let found = 1;
    seen[seed] = 1;
    queue[0] = seed;
    for (let head = 0; head < found; head++) {
      const index = queue[head];
      const x = index % width;
      const y = Math.floor(index / width);
      let edge = false;
      for (let direction = 0; direction < 4; direction++) {
        const neighborX = x + (direction === 0 ? -1 : direction === 1 ? 1 : 0);
        const neighborY = y + (direction === 2 ? -1 : direction === 3 ? 1 : 0);
        const neighbor = neighborY * width + neighborX;
        if (neighborX < 0 || neighborX >= width || neighborY < 0 || neighborY >= height || values[neighbor] <= threshold) {
          edge = true;
        } else if (!seen[neighbor]) {
          seen[neighbor] = 1;
          queue[found++] = neighbor;
        }
      }
      if (edge) boundary.push({ x, y });
    }
    if (found > largestSize) {
      largest = boundary;
      largestSize = found;
    }
  }
  return largestSize >= values.length * .06 && largestSize <= values.length * .94 ? largest : [];
}

function cross(a, b, c) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function convexHull(points) {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  function half(sequence) {
    const hull = [];
    sequence.forEach(point => {
      while (hull.length >= 2 && cross(hull.at(-2), hull.at(-1), point) <= 0) hull.pop();
      hull.push(point);
    });
    return hull.slice(0, -1);
  }
  return [...half(sorted), ...half(sorted.reverse())];
}

export function validCorners(points, width, height) {
  const minEdge = Math.min(width, height) * .045;
  const minArea = width * height * .008;
  return points.length === 4 && points.every((point, i) => {
    const next = points[(i + 1) % 4];
    const after = points[(i + 2) % 4];
    return Number.isFinite(point.x) && Number.isFinite(point.y) &&
      Math.hypot(next.x - point.x, next.y - point.y) >= minEdge &&
      cross(point, next, after) >= minArea;
  });
}

export function detectCorners({ data, width, height }) {
  const { values, histogram } = luminance(data, width * height);
  const threshold = otsuThreshold(histogram, values.length);
  const hull = convexHull(largestBrightBoundary(values, width, height, threshold));

  // Keep the four vertices that contribute most to the shape of the bright contour.
  while (hull.length > 4) {
    let least = 0;
    let leastArea = Infinity;
    hull.forEach((point, i) => {
      const area = cross(hull[(i + hull.length - 1) % hull.length], point, hull[(i + 1) % hull.length]);
      if (area < leastArea) {
        leastArea = area;
        least = i;
      }
    });
    hull.splice(least, 1);
  }
  if (!validCorners(hull, width, height)) return null;

  const start = hull.reduce((best, point, index) =>
    point.x + point.y < hull[best].x + hull[best].y ? index : best, 0);
  return [...hull.slice(start), ...hull.slice(0, start)];
}

function projectiveMap(points) {
  const unitSquare = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const rows = points.flatMap(({ x, y }, i) => {
    const [u, v] = unitSquare[i];
    return [[u, v, 1, 0, 0, 0, -u * x, -v * x, x],
      [0, 0, 0, u, v, 1, -u * y, -v * y, y]];
  });
  rows.forEach((_, column) => {
    let pivot = column;
    for (let row = column + 1; row < rows.length; row++) {
      if (Math.abs(rows[row][column]) > Math.abs(rows[pivot][column])) pivot = row;
    }
    [rows[column], rows[pivot]] = [rows[pivot], rows[column]];
    const divisor = rows[column][column];
    for (let i = column; i < 9; i++) rows[column][i] /= divisor;
    rows.forEach((row, i) => {
      if (i === column) return;
      const scale = row[column];
      for (let j = column; j < 9; j++) row[j] -= scale * rows[column][j];
    });
  });
  return rows.map(row => row[8]);
}

export function rectify(source, target, points) {
  const [a, b, c, d, e, f, g, h] = projectiveMap(points);
  for (let row = 0; row < target.height; row++) {
    const v = row / (target.height - 1);
    for (let column = 0; column < target.width; column++) {
      const u = column / (target.width - 1);
      const denominator = g * u + h * v + 1;
      const x = Math.max(0, Math.min(source.width - 1, (a * u + b * v + c) / denominator));
      const y = Math.max(0, Math.min(source.height - 1, (d * u + e * v + f) / denominator));
      const left = Math.floor(x);
      const top = Math.floor(y);
      const right = Math.min(left + 1, source.width - 1);
      const bottom = Math.min(top + 1, source.height - 1);
      const fractionX = x - left;
      const fractionY = y - top;
      const dst = (row * target.width + column) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const topValue = source.data[(top * source.width + left) * 4 + channel] * (1 - fractionX) +
          source.data[(top * source.width + right) * 4 + channel] * fractionX;
        const bottomValue = source.data[(bottom * source.width + left) * 4 + channel] * (1 - fractionX) +
          source.data[(bottom * source.width + right) * 4 + channel] * fractionX;
        target.data[dst + channel] = topValue * (1 - fractionY) + bottomValue * fractionY;
      }
      target.data[dst + 3] = 255;
    }
  }
}
