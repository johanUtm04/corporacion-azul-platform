import { Navigate, useLocation } from 'react-router'
import { buildRedirectTarget } from '../../lib/routeMeta'

interface LegacyRedirectProps {
  to: string
}

export default function LegacyRedirect({ to }: LegacyRedirectProps) {
  const location = useLocation()
  const target = buildRedirectTarget(to, location.search)

  return <Navigate to={target} replace />
}
