import { certificadoSchema, formatoMes, type Certificado } from '@cvmaster/shared'
import { useState } from 'react'
import { api, useLista } from '../lib/api.ts'
import { BotonBorrar, Cabecera, Carga } from '../ui/basicos.tsx'
import { Formulario } from '../ui/Formulario.tsx'

export function Certificados() {
  const r = useLista<Certificado>('/certificados')
  const [editando, setEditando] = useState<Certificado | 'nuevo' | null>(null)
  return (
    <>
      <Cabecera titulo="Certificados" detalle="Cursos, talleres y certificaciones." />
      <Carga r={r}>
        {(lista) => (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {lista.map((c) => (
              <li key={c.id} className="flex min-h-52 min-w-0 flex-col overflow-hidden rounded-2xl border border-linea wrap-anywhere">
                <div className="grow bg-celeste p-5">
                  <p className="font-semibold">{c.institucion}</p>
                  <p className="text-sm text-gris">{[formatoMes(c.fecha), c.nivel].filter(Boolean).join(', ')}</p>
                  {c.etiqueta && <p className="etiqueta mt-3 inline-block bg-white">{c.etiqueta}</p>}
                </div>
                <div className="border-t border-linea p-5">
                  <h2 className="text-lg font-bold">{c.nombre}</h2>
                  <div className="mt-2 flex flex-wrap items-center">
                    {c.enlace && <a className="text-sm underline" href={c.enlace} target="_blank" rel="noreferrer">Verificar</a>}
                    <div className="ml-auto flex">
                      <button type="button" className="boton-texto" aria-label={`Editar ${c.nombre}`} onClick={() => setEditando(c)}>Editar</button>
                      <BotonBorrar nombre={c.nombre} alBorrar={async () => { await api.borrar(`/certificados/${c.id}`); r.recargar() }} />
                    </div>
                  </div>
                </div>
              </li>
            ))}
            <li><button type="button" className="nuevo h-full min-h-52 w-full" onClick={() => setEditando('nuevo')}>+ Nuevo certificado</button></li>
          </ul>
        )}
      </Carga>
      {editando && (
        <Formulario<Omit<Certificado, 'id'>>
          titulo={editando === 'nuevo' ? 'Nuevo certificado' : 'Editar certificado'}
          ruta="/certificados"
          esquema={certificadoSchema}
          item={editando === 'nuevo' ? undefined : editando}
          vacio={{ nombre: '', institucion: '', nivel: '', fecha: '', etiqueta: '', enlace: '' }}
          campos={[
            { nombre: 'nombre', label: 'Nombre' },
            { nombre: 'institucion', label: 'Institución' },
            { nombre: 'nivel', label: 'Nivel (opcional)' },
            { nombre: 'fecha', label: 'Fecha', tipo: 'mes' },
            { nombre: 'etiqueta', label: 'Etiqueta (opcional)', ayuda: 'Por ejemplo, el sector' },
            { nombre: 'enlace', label: 'Enlace de verificación (opcional)', tipo: 'url' },
          ]}
          alCerrar={() => setEditando(null)}
          alGuardar={r.recargar}
        />
      )}
    </>
  )
}
