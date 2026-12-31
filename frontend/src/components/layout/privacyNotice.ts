import { createContext, useContext } from 'react'

export interface PrivacyNoticeContextValue {
  openPrivacyNotice: () => void
}

export const PrivacyNoticeContext =
  createContext<PrivacyNoticeContextValue | null>(null)

export function usePrivacyNotice() {
  const context = useContext(PrivacyNoticeContext)
  if (!context) {
    throw new Error(
      'usePrivacyNotice must be used within PrivacyNoticeProvider'
    )
  }
  return context
}
