export type PaginationToken = number | 'ellipsis'

// Builds compact numeric page tokens like Figma's "1 | 2 | 3 | 4 | 5 | ...".
export function getPaginationTokens(
  currentPage: number,
  totalPages: number
): PaginationToken[] {
  if (totalPages <= 0) return []
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  const pages = new Set<number>([1, totalPages])
  for (
    let p = Math.max(2, currentPage - 1);
    p <= Math.min(totalPages - 1, currentPage + 1);
    p++
  ) {
    pages.add(p)
  }

  if (currentPage <= 4) {
    for (let p = 2; p <= 5; p++) pages.add(p)
  }
  if (currentPage >= totalPages - 3) {
    for (let p = totalPages - 4; p <= totalPages - 1; p++) pages.add(p)
  }

  const sorted = [...pages].sort((a, b) => a - b)
  const tokens: PaginationToken[] = []

  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) {
      tokens.push('ellipsis')
    }
    tokens.push(page)
  })

  return tokens
}
