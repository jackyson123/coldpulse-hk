export interface ChartBox {
  width: number;
  height: number;
  padLeft: number;
  padRight: number;
  padTop: number;
  padBottom: number;
  yMin: number;
  yMax: number;
}

export interface Point {
  x: number;
  y: number;
}

export function xAt(index: number, count: number, box: ChartBox): number {
  if (count <= 1) return box.padLeft;
  const usable = box.width - box.padLeft - box.padRight;
  return box.padLeft + (usable * index) / (count - 1);
}

export function yAt(value: number, box: ChartBox): number {
  const usable = box.height - box.padTop - box.padBottom;
  const ratio = (box.yMax - value) / Math.max(box.yMax - box.yMin, 0.001);
  return box.padTop + usable * Math.min(1, Math.max(0, ratio));
}

export function pointsFor(values: number[], box: ChartBox): Point[] {
  return values.map((value, index) => ({ x: xAt(index, values.length, box), y: yAt(value, box) }));
}

const r1 = (n: number) => Math.round(n * 100) / 100;

/** Catmull-Rom → cubic bézier, tuned so daily swings stay smooth without overshooting. */
export function smoothPath(points: Point[], tension = 0.22): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${r1(points[0].x)} ${r1(points[0].y)}`;
  let d = `M ${r1(points[0].x)} ${r1(points[0].y)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) * tension;
    const c1y = p1.y + (p2.y - p0.y) * tension;
    const c2x = p2.x - (p3.x - p1.x) * tension;
    const c2y = p2.y - (p3.y - p1.y) * tension;
    d += ` C ${r1(c1x)} ${r1(c1y)}, ${r1(c2x)} ${r1(c2y)}, ${r1(p2.x)} ${r1(p2.y)}`;
  }
  return d;
}

/** Closed band between the max line and the min line. */
export function bandPath(maxValues: number[], minValues: number[], box: ChartBox): string {
  const top = smoothPath(pointsFor(maxValues, box));
  const bottom = smoothPath(pointsFor(minValues, box).reverse()).replace(/^M/, "L");
  return `${top} ${bottom} Z`;
}

/** Nice tick values covering [min, max] at a given step. */
export function ticks(min: number, max: number, step: number): number[] {
  const start = Math.floor(min / step) * step;
  const out: number[] = [];
  for (let value = start; value <= Math.ceil(max / step) * step; value += step) out.push(value);
  return out;
}
