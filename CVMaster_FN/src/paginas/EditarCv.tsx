import { cvSchema, elegirResumen, periodo, formatoMes, type Cv, type CvItem, type DatosCv, type ListaCvs, type Maestro, type TipoItem } from '@cvmaster/shared'
import { zodResolver } from '@hookform/resolvers/zod'
import { useCallback, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'
import { api, cargarMaestro, mensaje, useDatos } from '../lib/api.ts'
import { crearPdf, descargarPdf } from '../lib/descargar.ts'
import { NIVELES } from '../lib/textos.ts'
import { useAvisoCambios } from '../lib/pantalla.ts'
import { Aviso, Cabecera, Campo, Carga } from '../ui/basicos.tsx'

export function EditarCv() {
  const { id } = useParams()
  const r = useDatos(
    useCallback(async () => {
      const [maestro, cv, lista] = await Promise.all([
        cargarMaestro(),
        id ? api.get<Cv>(`/cvs/${id}`) : undefined,
        id ? undefined : api.get<ListaCvs>('/cvs'),
      ])
      const lleno = !!lista && lista.limite !== null && lista.cvs.length >= lista.limite
      return { maestro, cv, lleno }
    }, [id]),
  )
  return (
    <>
      <Cabecera titulo={id ? 'Editar CV' : 'Crear CV'}>
        <Link to="/cvs" className="boton">Volver a Mis CVs</Link>
      </Cabecera>
      <Carga r={r}>
        {({ maestro, cv, lleno }) =>
          lleno ? (
            <p>Llegaste al límite de CVs del plan gratuito. <Link className="text-azul underline" to="/cvs">Ver mis CVs</Link></p>
          ) : (
            <Editor key={cv?.id ?? 'nuevo'} maestro={maestro} cv={cv} />
          )
        }
      </Carga>
    </>
  )
}

type Opcion = { id: string; texto: string; detalle?: string }
type Grupo = { tipo: TipoItem; titulo: string; ruta: string; opciones: Opcion[] }

function grupos(m: Maestro): Grupo[] {
  return [
    { tipo: 'EXPERIENCIA', titulo: 'Experiencia', ruta: '/experiencia', opciones: m.experiencias.map((e) => ({ id: e.id, texto: `${e.puesto}, ${e.empresa}`, detalle: periodo(e.inicio, e.fin) })) },
    { tipo: 'PROYECTO', titulo: 'Proyectos', ruta: '/proyectos', opciones: m.proyectos.map((p) => ({ id: p.id, texto: p.nombre, detalle: p.tecnologias.join(', ') })) },
    { tipo: 'ESTUDIO', titulo: 'Estudios', ruta: '/estudios', opciones: m.estudios.map((e) => ({ id: e.id, texto: e.institucion, detalle: e.carrera })) },
    { tipo: 'HABILIDAD', titulo: 'Habilidades', ruta: '/habilidades', opciones: m.habilidades.map((h) => ({ id: h.id, texto: h.nombre, detalle: h.etiquetas.join(', ') })) },
    { tipo: 'IDIOMA', titulo: 'Idiomas', ruta: '/habilidades', opciones: m.idiomas.map((i) => ({ id: i.id, texto: i.idioma, detalle: NIVELES[i.nivel] })) },
    { tipo: 'CERTIFICADO', titulo: 'Certificados', ruta: '/certificados', opciones: m.certificados.map((c) => ({ id: c.id, texto: c.nombre, detalle: [c.institucion, formatoMes(c.fecha), c.etiqueta].filter(Boolean).join(', ') })) },
  ]
}

function Editor({ maestro: inicial, cv }: { maestro: Maestro; cv?: Cv }) {
  const [maestro, setMaestro] = useState(inicial)
  const navegar = useNavigate()
  const [items, setItems] = useState<CvItem[]>(cv?.items ?? [])
  const [error, setError] = useState('')
  const [estado, setEstado] = useState<'' | 'guardado' | 'pendiente'>('')
  const { register, control, handleSubmit, formState } = useForm<DatosCv>({
    resolver: zodResolver(cvSchema),
    defaultValues: { nombre: cv?.nombre ?? '', sector: cv?.sector ?? '', plantilla: cv?.plantilla ?? 'CLASICA' },
  })
  useAvisoCambios(estado === 'pendiente')
  const valores = useWatch({ control })
  const datosPdf = { nombre: valores.nombre?.trim() || 'CV', sector: valores.sector ?? '', items }
  const sectores = [...new Set(maestro.perfil.resumenes.map((r) => r.sector))]
  const logrosDe = (id: string) => maestro.logros.filter((l) => l.experienciaId === id).map((l) => ({ id: l.id, texto: l.textoGeneral }))

  function cambiar(nuevos: CvItem[]) {
    setItems(nuevos)
    setEstado('pendiente')
  }
  function alternar(tipo: TipoItem, id: string) {
    const ref = (t: TipoItem, itemId: string): CvItem => ({ tipo: t, itemId, version: 'GENERAL' })
    const logros = tipo === 'EXPERIENCIA' ? logrosDe(id).map((l) => l.id) : []
    if (items.some((i) => i.tipo === tipo && i.itemId === id)) {
      cambiar(items.filter((i) => !(i.tipo === tipo && i.itemId === id) && !(i.tipo === 'LOGRO' && logros.includes(i.itemId))))
    } else {
      // Al incluir una experiencia entran todos sus logros; luego se puede quitar alguno
      cambiar([...items, ref(tipo, id), ...logros.map((l) => ref('LOGRO', l))])
    }
  }
  /** Intercambia el ítem con el vecino seleccionado de su mismo grupo. */
  function mover(tipo: TipoItem, id: string, vecino: string) {
    const a = items.findIndex((i) => i.tipo === tipo && i.itemId === id)
    const b = items.findIndex((i) => i.tipo === tipo && i.itemId === vecino)
    const copia = [...items]
      ;[copia[a], copia[b]] = [copia[b], copia[a]]
    cambiar(copia)
  }

  const guardar = handleSubmit(async (datos) => {
    setError('')
    try {
      if (cv) {
        await api.put(`/cvs/${cv.id}`, { ...datos, items })
        setEstado('guardado')
      } else {
        const nuevo = await api.post<Cv>('/cvs', { ...datos, items })
        flushSync(() => setEstado('')) // ya está guardado: no pedir confirmación al navegar
        navegar(`/cvs/${nuevo.id}`, { replace: true })
      }
    } catch (e) {
      setError(mensaje(e))
      // Quizá se borró un ítem en otra pestaña: se actualiza la lista para poder reintentar
      const m = await cargarMaestro().catch(() => null)
      if (!m) return
      const vivos = new Set([m.estudios, m.experiencias, m.logros, m.proyectos, m.habilidades, m.idiomas, m.certificados].flat().map((x) => x.id))
      setMaestro(m)
      setItems((l) => l.filter((i) => vivos.has(i.itemId)))
    }
  })

  async function descargar() {
    setError('')
    try {
      await descargarPdf(maestro, datosPdf)
    } catch (e) {
      setError(mensaje(e))
    }
  }

  const { errors, isSubmitting } = formState
  const resumen = elegirResumen(maestro.perfil.resumenes, datosPdf.sector)
  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form onSubmit={guardar} onChange={() => setEstado('pendiente')} noValidate className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Nombre del CV" error={errors.nombre?.message} ayuda="Se usa en el nombre del archivo PDF">
            {(p) => <input {...p} {...register('nombre')} />}
          </Campo>
          <Campo label="Sector" error={errors.sector?.message} ayuda={resumen ? 'Se incluye el resumen que corresponde' : 'No hay resumen para este sector'}>
            {(p) => <input {...p} list="sectores" {...register('sector')} />}
          </Campo>
          <datalist id="sectores">{sectores.map((x) => <option key={x} value={x} />)}</datalist>
          <Campo label="Plantilla" error={errors.plantilla?.message}>
            {(p) => <select {...p} {...register('plantilla')}><option value="CLASICA">Clásica (una columna)</option></select>}
          </Campo>
        </div>

        {grupos(maestro).map((g) => (
          <fieldset key={g.tipo}>
            <legend className="mb-2 text-lg font-bold">{g.titulo}</legend>
            {g.opciones.length === 0 && (
              <p className="text-gris">Aún no hay nada aquí. <Link className="text-azul underline" to={g.ruta}>Agregar en {g.titulo}</Link></p>
            )}
            <Opciones tipo={g.tipo} opciones={g.opciones} items={items} alternar={alternar} mover={mover} logrosDe={logrosDe} />
          </fieldset>
        ))}

        {error && <Aviso>{error}</Aviso>}
        <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-linea bg-papel py-4">
          <button className="boton boton-principal" disabled={isSubmitting}>{cv ? 'Guardar CV' : 'Crear CV'}</button>
          <button type="button" className="boton" onClick={descargar}>Descargar PDF</button>
          <span role="status" className="text-sm text-gris">
            {estado === 'pendiente' ? 'Hay cambios sin guardar' : estado === 'guardado' ? 'CV guardado' : ''}
          </span>
        </div>
      </form>
      <VistaPrevia maestro={maestro} {...datosPdf} />
    </div>
  )
}

type PropsOpciones = {
  tipo: TipoItem
  opciones: Opcion[]
  items: CvItem[]
  alternar(tipo: TipoItem, id: string): void
  mover(tipo: TipoItem, id: string, vecino: string): void
  logrosDe(id: string): Opcion[]
}
function Opciones(props: PropsOpciones) {
  const { tipo, opciones, items, alternar, mover, logrosDe } = props
  // Primero los elegidos, en el orden en que saldrán en el CV
  const elegidos = items.filter((i) => i.tipo === tipo).flatMap((i) => opciones.find((o) => o.id === i.itemId) ?? [])
  const resto = opciones.filter((o) => !elegidos.includes(o))
  return (
    <ul className="space-y-1">
      {[...elegidos, ...resto].map((o, n) => {
        const activo = n < elegidos.length
        const logros = activo && tipo === 'EXPERIENCIA' ? logrosDe(o.id) : []
        return (
          <li key={o.id}>
            <div className="flex items-start gap-2 rounded-lg px-2 py-1.5 hover:bg-celeste">
              <label className="flex min-w-0 grow cursor-pointer items-start gap-3 wrap-anywhere">
                <input type="checkbox" className="mt-1 size-4 shrink-0 accent-azul" checked={activo} onChange={() => alternar(tipo, o.id)} />
                <span className="min-w-0">
                  {o.texto}
                  {o.detalle && <span className="block text-sm text-gris">{o.detalle}</span>}
                </span>
              </label>
              {activo && elegidos.length > 1 && (
                <span className="flex shrink-0">
                  <button type="button" className="boton-texto disabled:opacity-30" aria-label={`Subir ${o.texto}`} disabled={n === 0} onClick={() => mover(tipo, o.id, elegidos[n - 1].id)}>↑</button>
                  <button type="button" className="boton-texto disabled:opacity-30" aria-label={`Bajar ${o.texto}`} disabled={n === elegidos.length - 1} onClick={() => mover(tipo, o.id, elegidos[n + 1].id)}>↓</button>
                </span>
              )}
            </div>
            {logros.length > 0 && <div className="ml-7"><Opciones {...props} tipo="LOGRO" opciones={logros} /></div>}
          </li>
        )
      })}
    </ul>
  )
}

/** Muestra el mismo PDF que se descarga, así la vista previa nunca difiere. */
function VistaPrevia({ maestro, nombre, sector, items }: { maestro: Maestro; nombre: string; sector: string; items: CvItem[] }) {
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    let vigente = true
    const t = setTimeout(() => {
      crearPdf(maestro, { nombre, sector, items }).then(
        (blob) => {
          if (!vigente) return
          setError('')
          setUrl(URL.createObjectURL(blob))
        },
        (e) => vigente && setError(mensaje(e)),
      )
    }, 400)
    return () => {
      vigente = false
      clearTimeout(t)
    }
  }, [maestro, nombre, sector, items])
  useEffect(() => () => URL.revokeObjectURL(url), [url])

  return (
    <section aria-label="Vista previa" className="xl:sticky xl:top-6 xl:self-start">
      {error && <Aviso>No se pudo generar la vista previa: {error}</Aviso>}
      <div className="aspect-[210/297] max-h-[85dvh] w-full overflow-hidden rounded-lg border border-linea bg-archivo">
        {url ? (
          <iframe key={url} title="Vista previa del CV en A4" src={`${url}#toolbar=0&navpanes=0&view=Fit`} className="size-full" />
        ) : (
          <p className="p-6 text-gris">Generando vista previa…</p>
        )}
      </div>
      {url && <a className="mt-2 inline-block text-sm underline" href={url} target="_blank" rel="noreferrer">Abrir vista previa en otra pestaña</a>}
    </section>
  )
}
