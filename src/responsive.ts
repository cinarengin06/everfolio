/** Layout decisions use logical screen width and accessibility text scale, never physical pixels. */
export function responsiveLayout(width: number, fontScale = 1) {
  const w = Math.min(Math.max(width, 1), 600);
  const scale = Math.max(1, fontScale);
  const usable = Math.max(1, w - 40) / scale;
  const compact = w < 400 || scale > 1.1;
  return {
    compact,
    stackLogin: usable < 310,
    stackCapture: usable < 300,
    homeColumns: usable < 220 ? 1 : compact ? 2 : 4,
    entryColumns: usable < 220 ? 2 : compact ? 3 : 5,
  } as const;
}
