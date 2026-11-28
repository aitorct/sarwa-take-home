// Draws a sparkline's points into any path sink with d3-shape's monotone curve, the curve plan
// 007's chart uses through Victory, so the line never overshoots the real high or low. The sink is
// a Skia path builder on device and a recorder in tests.
import { curveMonotoneX, line } from 'd3-shape';

import type { SparkPoint } from './series';

/** The canvas-style path methods d3-shape calls when given a context. */
export type PathSink = {
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  bezierCurveTo(x1: number, y1: number, x2: number, y2: number, x: number, y: number): void;
  closePath(): void;
};

export type SparkFrame = {
  width: number;
  height: number;
  /** Space kept clear on every side, half the stroke, so peaks and ends aren't clipped. */
  inset: number;
};

export function drawSparkline(
  points: readonly SparkPoint[],
  { width, height, inset }: SparkFrame,
  sink: PathSink,
): void {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return;

  let low = Infinity;
  let high = -Infinity;
  for (const point of points) {
    low = Math.min(low, point.value);
    high = Math.max(high, point.value);
  }
  const span = last.ts - first.ts;
  const drawWidth = width - inset * 2;
  const drawHeight = height - inset * 2;
  const x = (ts: number) => inset + (span > 0 ? ((ts - first.ts) / span) * drawWidth : drawWidth);
  // A flat line sits in the middle.
  const y = (value: number) =>
    inset + (high > low ? (1 - (value - low) / (high - low)) * drawHeight : drawHeight / 2);

  line<SparkPoint>()
    .x((point) => x(point.ts))
    .y((point) => y(point.value))
    .curve(curveMonotoneX)
    // d3-shape's types ask for a canvas context; it only calls the PathSink methods.
    .context(sink as unknown as CanvasRenderingContext2D)(points as SparkPoint[]);
}
