import type { Maestro, Sesion, Usuario } from '@cvmaster/shared'
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'

const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '') + '/api'
const CLAVE = 'cv-master:sesion'

// --- Sesión ---
function leer(): Sesion | null {
  try {
    const s: Sesion | null = JSON.parse(localStorage.getItem(CLAVE) ?? 'null')
    return s?.token && s.usuario?.id ? s : null
  } catch {
    return null
  }
}
let actual = leer()
const oyentes = new Set<() => void>()
function avisar() {
  oyentes.forEach((f) => f())
}
// Cerrar sesión en una pestaña la cierra en las demás
window.addEventListener('storage', (e) => {
  if (e.key === CLAVE || e.key === null) {
    actual = leer()
    avisar()
  }
})

export function guardarSesion(s: Sesion | null) {
  actual = s
  if (s) localStorage.setItem(CLAVE, JSON.stringify(s))
  else localStorage.removeItem(CLAVE)
  avisar()
}
export function actualizarUsuario(cambios: Partial<Usuario>) {
  if (actual) guardarSesion({ ...actual, usuario: { ...actual.usuario, ...cambios } })
}
const suscribir = (f: () => void) => {
  oyentes.add(f)
  return () => void oyentes.delete(f)
}
export const haySesion = () => actual !== null
export const useSesion = () => useSyncExternalStore(suscribir, () => actual)

// --- Peticiones ---
export const mensaje = (e: unknown) => (e instanceof Error ? e.message : 'Ocurrió un error')

async function pedir<T>(metodo: string, ruta: string, body?: unknown, como: 'json' | 'blob' = 'json'): Promise<T> {
  const token = actual?.token
  let r: Response
  try {
    r = await fetch(BASE + ruta, {
      method: metodo,
      headers: {
        // FormData lleva su propio Content-Type (multipart con separador)
        ...(body !== undefined && !(body instanceof FormData) && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    })
  } catch {
    throw new Error('No hay conexión con el servidor. Inténtalo de nuevo.')
  }
  if (r.status === 204) return undefined as T
  if (r.ok && como === 'blob') return (await r.blob()) as T
  const datos = await r.json().catch(() => null)
  if (!r.ok || datos === null) {
    // Solo si el rechazo corresponde al token que sigue activo
    if (r.status === 401 && token && token === actual?.token) guardarSesion(null)
    throw new Error(datos?.error ?? 'El servidor no responde. Inténtalo en unos segundos.')
  }
  return datos
}

export const api = {
  get: <T>(ruta: string) => pedir<T>('GET', ruta),
  post: <T>(ruta: string, body: unknown) => pedir<T>('POST', ruta, body),
  put: <T>(ruta: string, body: unknown) => pedir<T>('PUT', ruta, body),
  borrar: (ruta: string) => pedir<void>('DELETE', ruta),
  /** Envía un archivo como multipart en el campo `archivo`. */
  subir: <T>(metodo: 'POST' | 'PUT', ruta: string, archivo: Blob, nombre: string) => {
    const f = new FormData()
    f.append('archivo', archivo, nombre)
    return pedir<T>(metodo, ruta, f)
  },
  blob: (ruta: string) => pedir<Blob>('GET', ruta, undefined, 'blob'),
}

export async function cargarMaestro(): Promise<Maestro> {
  const [perfil, estudios, experiencias, logros, proyectos, habilidades, idiomas, certificados] = await Promise.all([
    api.get<Maestro['perfil']>('/perfil'),
    api.get<Maestro['estudios']>('/estudios'),
    api.get<Maestro['experiencias']>('/experiencias'),
    api.get<Maestro['logros']>('/logros'),
    api.get<Maestro['proyectos']>('/proyectos'),
    api.get<Maestro['habilidades']>('/habilidades'),
    api.get<Maestro['idiomas']>('/idiomas'),
    api.get<Maestro['certificados']>('/certificados'),
  ])
  return { perfil, estudios, experiencias, logros, proyectos, habilidades, idiomas, certificados }
}

/** Carga datos al montar. `cargar` debe ser estable (función de módulo o useCallback). */
export function useDatos<T>(cargar: () => Promise<T>) {
  const [estado, setEstado] = useState<{ datos?: T; error?: string }>({})
  const [vuelta, setVuelta] = useState(0)
  useEffect(() => {
    let vigente = true
    cargar().then(
      (datos) => vigente && setEstado({ datos }),
      (e) => vigente && setEstado((s) => ({ ...s, error: mensaje(e) })),
    )
    return () => {
      vigente = false
    }
  }, [cargar, vuelta])
  const recargar = useCallback(() => setVuelta((v) => v + 1), [])
  return { ...estado, recargar }
}

export function useLista<T>(ruta: string) {
  return useDatos(useCallback(() => api.get<T[]>(ruta), [ruta]))
}
