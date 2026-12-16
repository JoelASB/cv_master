import { experienciaSchema, logroSchema, periodo, type Experiencia as Exp, type Logro } from '@cvmaster/shared'
import { useState } from 'react'
import { api, useLista } from '../lib/api.ts'
import { docsDe, useDocumentos } from '../lib/documentos.ts'
import { BotonBorrar, Cabecera, Carga } from '../ui/basicos.tsx'
import { VerRespaldo, Vista } from '../ui/Documentos.tsx'
import { Formulario } from '../ui/Formulario.tsx'

export function Experiencia() {
  const exps = useLista<Exp>('/experiencias')
  const logros = useLista<Logro>('/logros')
  const docs = useDocumentos()
  const [elegida, setElegida] = useState('')
  const [editando, setEditando] = useState<Exp | 'nuevo' | null>(null)
  const [logro, setLogro] = useState<Logro | 'nuevo' | null>(null)
  const actual = exps.datos?.find((e) => e.id === elegida) ?? exps.datos?.[0]
  const d = actual ? docsDe(docs.datos, 'EXPERIENCIA', actual.id) : {}

  return (
    <>
      <Cabecera titulo="Experiencia" detalle="Trabajos, prácticas y voluntariado, con los logros de cada uno." />
      <Carga r={exps}>
        {(lista) => (
          <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
            <ul className="space-y-3 lg:max-h-[70dvh] lg:overflow-y-auto lg:p-1">
              {lista.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    aria-pressed={e === actual}
                    onClick={() => setElegida(e.id)}
                    className="ficha w-full text-left wrap-anywhere hover:border-azul aria-pressed:border-azul aria-pressed:bg-celeste"
                  >
                    <span className="block font-bold">{e.empresa}</span>
                    <span className="block">{e.puesto}</span>
                    <span className="block text-sm text-gris">{periodo(e.inicio, e.fin)}</span>
                  </button>
                </li>
              ))}
              <li>
                <button type="button" className="nuevo w-full" onClick={() => setEditando('nuevo')}>+ Nueva experiencia</button>
              </li>
            </ul>
            {actual && (
              <article className="ficha min-w-0 self-start wrap-anywhere sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  {d.VISTA && <Vista doc={d.VISTA} className="h-28 w-22 shrink-0 rounded-lg border border-linea" />}
                  <div className="min-w-0 grow">
                    <h2 className="text-2xl font-extrabold">{actual.empresa}</h2>
                    <p>{actual.puesto}</p>
                    <p className="text-gris">{periodo(actual.inicio, actual.fin)}</p>
                    <VerRespaldo doc={d.RESPALDO} texto="Ver constancia de trabajo" />
                  </div>
                  <div className="flex">
                    <button type="button" className="boton-texto" aria-label={`Editar ${actual.empresa}`} onClick={() => setEditando(actual)}>Editar</button>
                    <BotonBorrar
                      key={actual.id}
                      nombre={actual.empresa}
                      detalle="Se eliminarán también sus logros, y ambos se quitarán de tus CVs. No se puede deshacer."
                      alBorrar={async () => {
                        await api.borrar(`/experiencias/${actual.id}`)
                        exps.recargar()
                        logros.recargar()
                      }}
                    />
                  </div>
                </div>
                {actual.descripcion && <p className="mt-4 max-w-prose whitespace-pre-line">{actual.descripcion}</p>}
                <h3 className="mt-6 mb-2 text-lg font-bold">Logros</h3>
                <Carga r={logros}>
                  {(todos) => (
                    <ul className="divide-y divide-linea">
                      {todos.filter((l) => l.experienciaId === actual.id).map((l) => (
                        <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                          <p className="min-w-0 max-w-prose">{l.textoGeneral}</p>
                          <div className="flex">
                            <button type="button" className="boton-texto" aria-label={`Editar logro: ${l.textoGeneral}`} onClick={() => setLogro(l)}>Editar</button>
                            <BotonBorrar nombre="este logro" alBorrar={async () => { await api.borrar(`/logros/${l.id}`); logros.recargar() }} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </Carga>
                <button type="button" className="boton mt-3" onClick={() => setLogro('nuevo')}>Agregar logro</button>
              </article>
            )}
          </div>
        )}
      </Carga>
      {editando && (
        <Formulario<Omit<Exp, 'id'>>
          titulo={editando === 'nuevo' ? 'Nueva experiencia' : 'Editar experiencia'}
          ruta="/experiencias"
          esquema={experienciaSchema}
          item={editando === 'nuevo' ? undefined : editando}
          vacio={{ empresa: '', puesto: '', inicio: '', fin: '', descripcion: '' }}
          campos={[
            { nombre: 'empresa', label: 'Empresa' },
            { nombre: 'puesto', label: 'Puesto' },
            { nombre: 'inicio', label: 'Desde', tipo: 'mes' },
            { nombre: 'fin', label: 'Hasta', tipo: 'mes', ayuda: 'Vacío si sigues ahí' },
            { nombre: 'descripcion', label: 'Descripción (opcional)', tipo: 'largo' },
          ]}
          documentos={{
            ruta: 'experiencias',
            respaldo: 'Constancia o certificado de trabajo',
            actuales: editando === 'nuevo' ? {} : docsDe(docs.datos, 'EXPERIENCIA', editando.id),
          }}
          alCerrar={() => setEditando(null)}
          alGuardar={(e) => { setElegida(e.id); exps.recargar(); docs.recargar() }}
        />
      )}
      {logro && actual && (
        <Formulario<Omit<Logro, 'id'>>
          titulo={logro === 'nuevo' ? 'Nuevo logro' : 'Editar logro'}
          ruta="/logros"
          esquema={logroSchema}
          item={logro === 'nuevo' ? undefined : logro}
          vacio={{ experienciaId: actual.id, textoGeneral: '', textoTecnico: '' }}
          campos={[
            { nombre: 'textoGeneral', label: 'Logro', tipo: 'largo', ayuda: 'Qué hiciste y qué resultado tuvo. Si puedes, con cifras.' },
          ]}
          alCerrar={() => setLogro(null)}
          alGuardar={logros.recargar}
        />
      )}
    </>
  )
}
