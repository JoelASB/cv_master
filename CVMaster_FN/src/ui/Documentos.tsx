import type { DocumentoMeta } from '@cvmaster/shared'
import { useId, useRef, useState, type ReactNode } from 'react'
import { mensaje } from '../lib/api.ts'
import { abrirDocumento, ACEPTA, useMiniatura, validarArchivo } from '../lib/documentos.ts'

const esPdf = (d: { mime?: string; type?: string }) => (d.mime ?? d.type) === 'application/pdf'

/** Imagen del documento para la tarjeta (de un PDF, su primera página). Al hacer clic lo abre completo. */
export function Vista({ doc, className = '' }: { doc?: DocumentoMeta; className?: string }) {
  const m = useMiniatura(doc)
  const [error, setError] = useState('')
  if (!doc) return null
  return (
    <button
      type="button"
      title={`Abrir ${doc.nombre}`}
      aria-label={`Abrir ${doc.nombre}`}
      onClick={() => abrirDocumento(doc).catch((e) => setError(mensaje(e)))}
      className={`group relative block overflow-hidden bg-archivo ${className}`}
    >
      {m.url ? (
        <img src={m.url} alt="" className="size-full object-cover object-top transition-transform group-hover:scale-[1.02]" onError={() => setError('Vista no disponible')} />
      ) : (
        <span className="grid size-full place-items-center p-3 text-sm text-gris">
          {m.error || error ? `${esPdf(doc) ? 'PDF' : 'Imagen'}: ${doc.nombre}` : 'Cargando…'}
        </span>
      )}
      {error && m.url && <span className="absolute inset-x-0 bottom-0 bg-papel/90 p-1 text-xs text-rojo">{error}</span>}
    </button>
  )
}

/** Enlace para ver el certificado o constancia que respalda el ítem. */
export function VerRespaldo({ doc, texto = 'Ver certificado' }: { doc?: DocumentoMeta; texto?: string }) {
  const [error, setError] = useState('')
  if (!doc) return null
  return (
    <>
      <button type="button" className="text-sm underline" title={doc.nombre} onClick={() => abrirDocumento(doc).catch((e) => setError(mensaje(e)))}>
        {texto}
      </button>
      {error && <span role="alert" className="text-sm text-rojo">{error}</span>}
    </>
  )
}

/**
 * Campo opcional de archivo. `valor`: undefined = sin cambios, null = quitar el actual, File = subir este.
 */
export function CampoArchivo({ label, ayuda, actual, valor, alCambiar, children }: {
  label: string
  ayuda: string
  actual?: DocumentoMeta
  valor: File | null | undefined
  alCambiar(v: File | null | undefined): void
  children?: ReactNode
}) {
  const id = useId()
  const entrada = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [abriendo, setAbriendo] = useState('')
  const limpiarEntrada = () => {
    if (entrada.current) entrada.current.value = ''
  }
  return (
    <div className="rounded-lg border border-dashed border-linea p-3">
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      {actual && valor === undefined && (
        <p className="mb-2 flex flex-wrap items-center gap-x-2 text-sm wrap-anywhere">
          <span className="text-gris">Actual:</span> {actual.nombre}
          <button type="button" className="boton-texto" onClick={() => abrirDocumento(actual).catch((e) => setAbriendo(mensaje(e)))}>Ver</button>
          <button type="button" className="boton-texto boton-rojo" onClick={() => alCambiar(null)}>Quitar</button>
        </p>
      )}
      {actual && valor === null && (
        <p className="mb-2 flex flex-wrap items-center gap-x-2 text-sm">
          <span className="text-rojo">Se quitará al guardar.</span>
          <button type="button" className="boton-texto" onClick={() => alCambiar(undefined)}>Deshacer</button>
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={entrada}
          id={id}
          type="file"
          accept={ACEPTA}
          aria-invalid={!!error}
          aria-describedby={id + '-nota'}
          className="min-w-0 flex-1 text-sm file:mr-3 file:rounded-lg file:border file:border-linea file:bg-papel file:px-3 file:py-1.5 file:font-semibold file:text-tinta hover:file:border-tinta"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (!f) return alCambiar(undefined)
            const problema = validarArchivo(f)
            setError(problema)
            if (problema) {
              limpiarEntrada()
              alCambiar(undefined)
            } else alCambiar(f)
          }}
        />
        {valor instanceof File && (
          <button type="button" className="boton-texto" onClick={() => { limpiarEntrada(); alCambiar(undefined) }}>
            Quitar
          </button>
        )}
      </div>
      <p id={id + '-nota'} className={`mt-1 text-sm ${error || abriendo ? 'text-rojo' : 'text-gris'}`}>{error || abriendo || ayuda}</p>
      {children}
    </div>
  )
}
