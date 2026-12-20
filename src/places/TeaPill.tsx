import { useLocation, useNavigate } from 'react-router'
import { TeaTimerPill } from './Tea'

/** Compte à rebours du thé visible partout sauf à la boulangerie (la feuille le montre déjà). */
export function TeaPill() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  return <TeaTimerPill onOpen={pathname === '/b/bakery' ? undefined : () => navigate('/b/bakery')} />
}
