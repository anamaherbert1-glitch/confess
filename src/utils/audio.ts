export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatNumberFR(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatCompact(n: number): string {
  if (n >= 1000) {
    const val = (n / 1000).toFixed(1).replace('.', ',');
    return `${val.endsWith(',0') ? val.slice(0, -2) : val}k`;
  }
  return String(n);
}

export function makeWaveform(seed: string, length = 48): number[] {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const bars: number[] = [];
  for (let i = 0; i < length; i++) {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    const raw = (hash % 100) / 100;
    const edge = Math.sin((i / (length - 1)) * Math.PI);
    const val = Math.max(0.18, Math.min(1, raw * 0.72 + edge * 0.38));
    bars.push(Number(val.toFixed(2)));
  }
  return bars;
}
