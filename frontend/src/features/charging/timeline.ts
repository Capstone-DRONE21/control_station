export type TimeWindow = { start: number; end: number };

export function positionInWindow(ms: number, range: TimeWindow) {
  return (ms - range.start) / (range.end - range.start);
}

export function barGeometry(startMs: number, endMs: number, range: TimeWindow) {
  const span = range.end - range.start;
  const start = Math.max(startMs, range.start);
  const end = Math.min(endMs, range.end);
  if (span <= 0 || end <= start) return null;
  return {
    left: ((start - range.start) / span) * 100,
    width: ((end - start) / span) * 100,
  };
}

export function timeTicks(range: TimeWindow, stepMs: number) {
  const ticks: number[] = [];
  for (let t = Math.ceil(range.start / stepMs) * stepMs; t <= range.end; t += stepMs) {
    ticks.push(t);
  }
  return ticks;
}
