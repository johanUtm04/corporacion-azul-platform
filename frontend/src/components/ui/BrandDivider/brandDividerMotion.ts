export function shouldAnimateBrandDivider(
  prefersReducedMotion: boolean,
  supportsIntersectionObserver: boolean
): boolean {
  return !prefersReducedMotion && supportsIntersectionObserver
}
