import { habilidadSchema, idiomaSchema, type Habilidad, type Idioma } from '@cvmaster/shared'
import { useState } from 'react'
import { api, useLista } from '../lib/api.ts'
import { docsDe, useDocumentos } from '../lib/documentos.ts'
import { NIVELES } from '../lib/textos.ts'
import { BotonBorrar, Cabecera, Carga } from '../ui/basicos.tsx'
import { VerRespaldo, Vista } from '../ui/Documentos.tsx'
import { Formulario } from '../ui/Formulario.tsx'

export function Habilidades() {
  const hab = useLista<Habilidad>('/habilidades')
  const idi = useLista<Idioma>('/idiomas')
  const docs = useDocumentos()
  const [h, setH] = useState<Habilidad | 'nuevo' | null>(null)
  const [i, setI] = useState<Idioma | 'nuevo' | null>(null)
  return (
    <>
      <Cabecera titulo="Habilidades e idiomas" detalle="Etiqueta cada habilidad con sus sectores para encontrarla rápido al armar un CV." />
      <div className="grid gap-10 lg:grid-cols-[3fr_2fr]">
        <section>
          <h2 className="mb-3 text-xl font-bold">Habilidades</h2>
          <Carga r={hab}>
            {(lista) => (
              <ul className="divide-y divide-linea border-y border-linea">
                {lista.map((x) => {
                  const d = docsDe(docs.datos, 'HABILIDAD', x.id)
                  return (
                  <li key={x.id} className="flex flex-wrap items-center gap-2 py-2 wrap-anywhere">
                    {d.VISTA && <Vista doc={d.VISTA} className="h-12 w-10 shrink-0 rounded border border-linea" />}
                    <span className="font-semibold">{x.nombre}</span>
                    {x.etiquetas.map((t) => <span key={t} className="etiqueta">{t}</span>)}
                    <VerRespaldo doc={d.RESPALDO} />
                    <div className="ml-auto flex">
                      <button type="button" className="boton-texto" aria-label={`Editar ${x.nombre}`} onClick={() => setH(x)}>Editar</button>
                      <BotonBorrar nombre={x.nombre} alBorrar={async () => { await api.borrar(`/habilidades/${x.id}`); hab.recargar() }} />
                    </div>
                  </li>
                  )
                })}
              </ul>
            )}
          </Carga>
          <button type="button" className="boton mt-4" onClick={() => setH('nuevo')}>Agregar habilidad</button>
        </section>
        <section>
          <h2 className="mb-3 text-xl font-bold">Idiomas</h2>
          <Carga r={idi}>
            {(lista) => (
              <ul className="divide-y divide-linea border-y border-linea">
                {lista.map((x) => {
                  const d = docsDe(docs.datos, 'IDIOMA', x.id)
                  return (
                  <li key={x.id} className="flex flex-wrap items-center gap-2 py-2 wrap-anywhere">
                    {d.VISTA && <Vista doc={d.VISTA} className="h-12 w-10 shrink-0 rounded border border-linea" />}
                    <span className="font-semibold">{x.idioma}</span>
                    <span className="text-gris">{NIVELES[x.nivel]}</span>
                    <VerRespaldo doc={d.RESPALDO} />
                    <div className="ml-auto flex">
                      <button type="button" className="boton-texto" aria-label={`Editar ${x.idioma}`} onClick={() => setI(x)}>Editar</button>
                      <BotonBorrar nombre={x.idioma} alBorrar={async () => { await api.borrar(`/idiomas/${x.id}`); idi.recargar() }} />
                    </div>
                  </li>
                  )
                })}
              </ul>
            )}
          </Carga>
          <button type="button" className="boton mt-4" onClick={() => setI('nuevo')}>Agregar idioma</button>
        </section>
      </div>
      {h && (
        <Formulario<Omit<Habilidad, 'id'>>
          titulo={h === 'nuevo' ? 'Nueva habilidad' : 'Editar habilidad'}
          ruta="/habilidades"
          esquema={habilidadSchema}
          item={h === 'nuevo' ? undefined : h}
          vacio={{ nombre: '', etiquetas: [] }}
          campos={[
            { nombre: 'nombre', label: 'Habilidad' },
            { nombre: 'etiquetas', label: 'Sectores', tipo: 'lista', ayuda: 'Separados por comas. Ejemplo: Web, Videojuegos' },
          ]}
          documentos={{
            ruta: 'habilidades',
            respaldo: 'Certificado de la habilidad',
            actuales: h === 'nuevo' ? {} : docsDe(docs.datos, 'HABILIDAD', h.id),
          }}
          alCerrar={() => setH(null)}
          alGuardar={() => { hab.recargar(); docs.recargar() }}
        />
      )}
      {i && (
        <Formulario<Omit<Idioma, 'id'>>
          titulo={i === 'nuevo' ? 'Nuevo idioma' : 'Editar idioma'}
          ruta="/idiomas"
          esquema={idiomaSchema}
          item={i === 'nuevo' ? undefined : i}
          vacio={{ idioma: '', nivel: 'BASICO' }}
          campos={[
            { nombre: 'idioma', label: 'Idioma' },
            { nombre: 'nivel', label: 'Nivel', tipo: 'opciones', opciones: NIVELES },
          ]}
          documentos={{
            ruta: 'idiomas',
            respaldo: 'Certificado de idioma',
            actuales: i === 'nuevo' ? {} : docsDe(docs.datos, 'IDIOMA', i.id),
          }}
          alCerrar={() => setI(null)}
          alGuardar={() => { idi.recargar(); docs.recargar() }}
        />
      )}
    </>
  )
}
