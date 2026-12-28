import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { getPageTitle } from '../../lib/routeMeta'

export default function DocumentTitle() {
  const { pathname } = useLocation()

  useEffect(() => {
    document.title = getPageTitle(pathname)
  }, [pathname])

  return null
}
