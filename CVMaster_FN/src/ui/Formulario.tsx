import { ROLES_DOCUMENTO, type LecturaIa, type RolDocumento, type RutaDocumento } from '@cvmaster/shared'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm, type DefaultValues, type FieldValues, type Path, type Resolver } from 'react-hook-form'
import type { ZodType } from 'zod'
import { api, mensaje } from '../lib/api.ts'
import { prepararParaIa, useIaDisponible, type DocsItem } from '../lib/documentos.ts'
import { confirmarSalida, useAvisoCambios } from '../lib/pantalla.ts'
import { Aviso, Campo, Dialogo } from './basicos.tsx'
import { CampoArchivo } from './Documentos.tsx'

export type DefCampo<T> = {
  nombre: keyof T & string
  label: string
  tipo?: 'texto' | 'largo' | 'mes' | 'lista' | 'opciones' | 'url'
  opciones?: Record<string, string>
  ayuda?: string
}

type Props<T> = {
  titulo: string
  ruta: string
  esquema: ZodType
  campos: DefCampo<T>[]
  vacio: T
  item?: T & { id: string }
  /** Activa los archivos opcionales: certificado o constancia (con lectura por IA) e imagen para la tarjeta. */
  documentos?: { ruta: RutaDocumento; actuales: DocsItem; respaldo: string }
  alCerrar(): void
  alGuardar(guardado: T & { id: string }): void
}

type Archivos = Partial<Record<RolDocumento, File | null>>

/** Formulario de alta y edición para cualquier recurso del perfil maestro. */
export function Formulario<T extends FieldValues>({ titulo, ruta, esquema, campos, vacio, item, documentos, alCerrar, alGuardar }: Props<T>) {
  const [error, setError] = useState('')
  const [archivos, setArchivos] = useState<Archivos>({})
  // Si se guardaron los datos pero falló un archivo, el reintento edita en vez de crear otro
  const [guardado, setGuardado] = useState<T & { id: string }>()
  const [ia, setIa] = useState<{ leyendo?: boolean; nota?: string; error?: string }>({})
  const [vuelta, setVuelta] = useState(0) // remonta las listas tras rellenarlas con IA
  const iaDisponible = useIaDisponible()
  const { register, control, handleSubmit, formState, setValue } = useForm<T>({
    // El esquema llega como ZodType genérico: su salida coincide con T por construcción
    resolver: zodResolver(esquema as never) as unknown as Resolver<T>,
    defaultValues: (item ?? vacio) as DefaultValues<T>,
  })

  const hayArchivos = Object.values(archivos).some((v) => v !== undefined)
  const isDirty = formState.isDirty || hayArchivos
  useAvisoCambios(isDirty)
  const cerrar = () => {
    if (!isDirty || confirmarSalida()) alCerrar()
  }

  const enviar = handleSubmit(async (datos) => {
    setError('')
    const base = guardado ?? item
    let g: T & { id: string }
    try {
      g = base ? await api.put(`${ruta}/${base.id}`, datos) : await api.post(ruta, datos)
      setGuardado(g)
    } catch (e) {
      return setError(mensaje(e))
    }
    const pendientes = { ...archivos }
    try {
      for (const rol of ROLES_DOCUMENTO) {
        const v = pendientes[rol]
        const actual = documentos?.actuales[rol]
        if (v) await api.subir('PUT', `/documentos/${documentos!.ruta}/${g.id}/${rol}`, v, v.name)
        else if (v === null && actual) await api.borrar(`/documentos/${actual.id}`)
        delete pendientes[rol]
      }
    } catch (e) {
      setArchivos(pendientes)
      alGuardar(g)
      return setError(`Se guardaron los datos, pero no el archivo: ${mensaje(e)}`)
    }
    alGuardar(g)
    alCerrar()
  })

  async function leerConIa(f: File) {
    setIa({ leyendo: true })
    try {
      const archivo = await prepararParaIa(f)
      const { campos: leidos } = await api.subir<LecturaIa>('POST', `/ia/${documentos!.ruta}`, archivo, archivo.name)
      const usados = campos.filter((c) => leidos[c.nombre] !== undefined)
      for (const c of usados) {
        setValue(c.nombre as unknown as Path<T>, leidos[c.nombre] as never, { shouldDirty: true, shouldValidate: true })
      }
      setVuelta((v) => v + 1)
      setIa({
        nota: usados.length
          ? `Se completaron ${usados.length} campos: ${usados.map((c) => c.label.replace(/ \(opcional\)/, '')).join(', ')}. Revísalos antes de guardar.`
          : 'No se encontraron datos para este formulario.',
      })
    } catch (e) {
      setIa({ error: mensaje(e) })
    }
  }
  const respaldo = archivos.RESPALDO

  return (
    <Dialogo titulo={titulo} alCerrar={cerrar}>
      <form onSubmit={enviar} noValidate className="space-y-4">
        {campos.map((c) => {
          const nombre = c.nombre as unknown as Path<T>
          const err = formState.errors[c.nombre] as { message?: string } | undefined
          // En una lista el error puede estar en un elemento
          const texto = err && (err.message ?? (Array.isArray(err) ? 'Cada elemento admite hasta 40 caracteres' : 'Valor no válido'))
          return (
            <Campo key={c.nombre} label={c.label} ayuda={c.ayuda} error={texto}>
              {(p) => {
                if (c.tipo === 'largo') return <textarea {...p} rows={4} {...register(nombre)} />
                if (c.tipo === 'opciones')
                  return (
                    <select {...p} {...register(nombre)}>
                      {Object.entries(c.opciones ?? {}).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                    </select>
                  )
                if (c.tipo === 'lista')
                  return (
                    <Controller
                      control={control}
                      name={nombre}
                      render={({ field }) => <EntradaLista key={vuelta} {...p} valor={field.value} alCambiar={field.onChange} />}
                    />
                  )
                const type = c.tipo === 'mes' ? 'month' : c.tipo === 'url' ? 'url' : 'text'
                return <input {...p} type={type} placeholder={c.tipo === 'mes' ? 'AAAA-MM' : undefined} {...register(nombre)} />
              }}
            </Campo>
          )
        })}
        {documentos && (
          <>
            <CampoArchivo
              label={`${documentos.respaldo} (opcional)`}
              ayuda={`PDF o imagen, hasta 8 MB.${iaDisponible ? ' Puedes usarlo para completar el formulario con IA.' : ''}`}
              actual={documentos.actuales.RESPALDO}
              valor={respaldo}
              alCambiar={(v) => {
                setArchivos((a) => ({ ...a, RESPALDO: v }))
                setIa({})
              }}
            >
              {iaDisponible && respaldo && (
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <button type="button" className="boton" disabled={ia.leyendo} onClick={() => leerConIa(respaldo)}>
                    {ia.leyendo ? 'Leyendo documento…' : '✦ Completar con IA'}
                  </button>
                  <span role="status" className={`text-sm ${ia.error ? 'text-rojo' : 'text-gris'}`}>{ia.error ?? ia.nota}</span>
                </div>
              )}
            </CampoArchivo>
            <CampoArchivo
              label="Imagen para la tarjeta (opcional)"
              ayuda="PDF o imagen del documento. Se muestra en la tarjeta de esta sección."
              actual={documentos.actuales.VISTA}
              valor={archivos.VISTA}
              alCambiar={(v) => setArchivos((a) => ({ ...a, VISTA: v }))}
            />
          </>
        )}
        {error && <Aviso>{error}</Aviso>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="boton" onClick={cerrar}>Cancelar</button>
          <button className="boton boton-principal" disabled={formState.isSubmitting || ia.leyendo}>
            {formState.isSubmitting ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}

type PropsLista = { id: string; className: string; valor: string[]; alCambiar(v: string[]): void }
function EntradaLista({ valor, alCambiar, ...p }: PropsLista) {
  // Se conserva el texto tal cual se escribe; si no, la coma final desaparecería
  const [texto, setTexto] = useState(valor.join(', '))
  return (
    <input
      {...p}
      type="text"
      value={texto}
      onChange={(e) => {
        setTexto(e.target.value)
        const partes = e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
        alCambiar([...new Set(partes)])
      }}
    />
  )
}
