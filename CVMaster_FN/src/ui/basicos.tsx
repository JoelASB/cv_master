import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { mensaje } from '../lib/api.ts'
import { useTitulo } from '../lib/pantalla.ts'

export function Cabecera({ titulo, detalle, children }: { titulo: string; detalle?: string; children?: ReactNode }) {
  useTitulo(titulo)
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">{titulo}</h1>
        {detalle && <p className="mt-1 max-w-prose text-gris">{detalle}</p>}
      </div>
      {children}
    </header>
  )
}

export function Aviso({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-lg border border-rojo/30 bg-rojo/10 px-4 py-3 text-sm text-rojo">
      {children}
    </p>
  )
}

/** Muestra el contenido cuando hay datos; si no, la carga o el error con reintento. */
export function Carga<T>({ r, children }: { r: { datos?: T; error?: string; recargar(): void }; children: (d: T) => ReactNode }) {
  return (
    <>
      {r.error && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Aviso>{r.error}</Aviso>
          <button type="button" className="boton" onClick={r.recargar}>Reintentar</button>
        </div>
      )}
      {r.datos !== undefined ? children(r.datos) : !r.error && <p role="status" className="text-gris">Cargando…</p>}
    </>
  )
}

export function Campo({ label, error, ayuda, children }: {
  label: string
  error?: string
  ayuda?: string
  children: (p: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string; className: string }) => ReactNode
}) {
  const id = useId()
  const nota = error ?? ayuda
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': nota ? id + '-nota' : undefined, className: 'campo' })}
      {nota && <p id={id + '-nota'} className={`mt-1 text-sm ${error ? 'text-rojo' : 'text-gris'}`}>{nota}</p>}
    </div>
  )
}

export function Dialogo({ titulo, alCerrar, children }: { titulo: string; alCerrar(): void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault()
        alCerrar()
      }}
      // Con Escape repetido Chrome cierra sin pasar por onCancel
      onClose={() => {
        alCerrar()
        setTimeout(() => ref.current && !ref.current.open && ref.current.showModal())
      }}
      className="m-auto w-[min(36rem,calc(100vw-2rem))] rounded-2xl bg-papel p-6 text-tinta backdrop:bg-black/60"
    >
      <h2 className="mb-4 text-xl font-extrabold">{titulo}</h2>
      {children}
    </dialog>
  )
}

export function BotonBorrar({ nombre, detalle, alBorrar }: { nombre: string; detalle?: string; alBorrar(): Promise<void> }) {
  const [abierto, setAbierto] = useState(false)
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function confirmar() {
    setOcupado(true)
    setError('')
    try {
      await alBorrar()
      setAbierto(false)
    } catch (e) {
      setError(mensaje(e))
    } finally {
      setOcupado(false)
    }
  }
  return (
    <>
      <button type="button" className="boton-texto boton-rojo" aria-label={`Eliminar ${nombre}`} onClick={() => setAbierto(true)}>
        Eliminar
      </button>
      {abierto && (
        <Dialogo titulo={`¿Eliminar ${nombre}?`} alCerrar={() => setAbierto(false)}>
          <p className="mb-4 text-gris">{detalle ?? 'También se quitará de los CVs que lo usan. No se puede deshacer.'}</p>
          {error && <Aviso>{error}</Aviso>}
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className="boton" onClick={() => setAbierto(false)}>Cancelar</button>
            <button type="button" className="boton border-rojo text-rojo" disabled={ocupado} onClick={confirmar}>Eliminar</button>
          </div>
        </Dialogo>
      )}
    </>
  )
}
