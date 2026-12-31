export function shouldAnimateEyebrowLine(
  prefersReducedMotion: boolean,
  supportsIntersectionObserver: boolean
): boolean {
  return !prefersReducedMotion && supportsIntersectionObserver
}
