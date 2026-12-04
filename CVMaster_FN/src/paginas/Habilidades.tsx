import { habilidadSchema, idiomaSchema, type Habilidad, type Idioma } from '@cvmaster/shared'
import { useState } from 'react'
import { api, useLista } from '../lib/api.ts'
import { NIVELES } from '../lib/textos.ts'
import { BotonBorrar, Cabecera, Carga } from '../ui/basicos.tsx'
import { Formulario } from '../ui/Formulario.tsx'

export function Habilidades() {
  const hab = useLista<Habilidad>('/habilidades')
  const idi = useLista<Idioma>('/idiomas')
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
                {lista.map((x) => (
                  <li key={x.id} className="flex flex-wrap items-center gap-2 py-2 wrap-anywhere">
                    <span className="font-semibold">{x.nombre}</span>
                    {x.etiquetas.map((t) => <span key={t} className="etiqueta">{t}</span>)}
                    <div className="ml-auto flex">
                      <button type="button" className="boton-texto" aria-label={`Editar ${x.nombre}`} onClick={() => setH(x)}>Editar</button>
                      <BotonBorrar nombre={x.nombre} alBorrar={async () => { await api.borrar(`/habilidades/${x.id}`); hab.recargar() }} />
                    </div>
                  </li>
                ))}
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
                {lista.map((x) => (
                  <li key={x.id} className="flex flex-wrap items-center gap-2 py-2 wrap-anywhere">
                    <span className="font-semibold">{x.idioma}</span>
                    <span className="text-gris">{NIVELES[x.nivel]}</span>
                    <div className="ml-auto flex">
                      <button type="button" className="boton-texto" aria-label={`Editar ${x.idioma}`} onClick={() => setI(x)}>Editar</button>
                      <BotonBorrar nombre={x.idioma} alBorrar={async () => { await api.borrar(`/idiomas/${x.id}`); idi.recargar() }} />
                    </div>
                  </li>
                ))}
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
          alCerrar={() => setH(null)}
          alGuardar={hab.recargar}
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
          alCerrar={() => setI(null)}
          alGuardar={idi.recargar}
        />
      )}
    </>
  )
}
