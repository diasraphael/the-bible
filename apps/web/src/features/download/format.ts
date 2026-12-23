/** 5093153 -> "5.1 MB" (decimal megabytes, as download sizes are usually shown). */
export function formatMegabytes(bytes: number): string {
  return `${(bytes / 1_000_000).toFixed(1)} MB`
}
