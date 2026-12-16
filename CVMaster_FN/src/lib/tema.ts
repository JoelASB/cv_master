import { useSyncExternalStore } from 'react'

export type Tema = 'claro' | 'oscuro'
const CLAVE = 'cv-master:tema'
const sistema = matchMedia('(prefers-color-scheme: dark)')

// Sin elección guardada se sigue al sistema operativo
function leer(): Tema {
  const t = localStorage.getItem(CLAVE)
  return t === 'claro' || t === 'oscuro' ? t : sistema.matches ? 'oscuro' : 'claro'
}

let actual = leer()
const oyentes = new Set<() => void>()
function aplicar() {
  actual = leer()
  // index.html aplica la clase antes de pintar; esto la mantiene al día
  document.documentElement.classList.toggle('oscuro', actual === 'oscuro')
  oyentes.forEach((f) => f())
}
sistema.addEventListener('change', aplicar)
window.addEventListener('storage', (e) => {
  if (e.key === CLAVE || e.key === null) aplicar()
})

export function cambiarTema(t: Tema) {
  localStorage.setItem(CLAVE, t)
  aplicar()
}

export const useTema = () =>
  useSyncExternalStore(
    (f) => {
      oyentes.add(f)
      return () => void oyentes.delete(f)
    },
    () => actual,
  )
