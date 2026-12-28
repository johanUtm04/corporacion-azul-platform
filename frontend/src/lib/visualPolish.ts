export function getBrandInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (words.length === 0) return '?'

  if (words.length === 1) {
    const clean = words[0].replace(
      /[^a-zA-Z0-9ÁÉÍÓÚáéíóúÑñ]/g,
      ''
    )
    return clean.slice(0, 2).toUpperCase() || '?'
  }

  const first = words[0][0] ?? ''
  const second = words[1][0] ?? ''
  return `${first}${second}`.toUpperCase()
}

export function shouldElevateHeader(scrollY: number): boolean {
  return Number.isFinite(scrollY) && scrollY > 12
}
