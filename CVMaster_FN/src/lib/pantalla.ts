import { useCallback, useEffect } from 'react'
import { useBlocker } from 'react-router'
import { haySesion } from './api.ts'

export function useTitulo(titulo: string) {
  useEffect(() => {
    document.title = `${titulo} | CV-MASTER`
  }, [titulo])
}

export const confirmarSalida = () => window.confirm('Hay cambios sin guardar. ¿Salir y descartarlos?')

/** Pide confirmación antes de navegar o cerrar la pestaña con cambios pendientes. */
export function useAvisoCambios(pendiente: boolean) {
  // Sin sesión no se bloquea: hay que poder llegar al login
  const bloqueo = useBlocker(useCallback(() => pendiente && haySesion() && !confirmarSalida(), [pendiente]))
  useEffect(() => {
    if (bloqueo.state === 'blocked') bloqueo.reset()
  }, [bloqueo])
  useEffect(() => {
    if (!pendiente) return
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [pendiente])
}
