import { perfilSchema, type Perfil as DatosPerfil } from '@cvmaster/shared'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { actualizarUsuario, api, mensaje, useDatos } from '../lib/api.ts'
import { useAvisoCambios } from '../lib/pantalla.ts'
import { Aviso, Cabecera, Campo, Carga } from '../ui/basicos.tsx'

const cargar = () => api.get<DatosPerfil>('/perfil')

const CAMPOS = [
  ['nombre', 'Nombre completo', 'text'],
  ['titular', 'Titular (p. ej. Desarrollador web)', 'text'],
  ['emailContacto', 'Correo de contacto', 'email'],
  ['telefono', 'Teléfono', 'tel'],
  ['ciudad', 'Ciudad', 'text'],
  ['linkedin', 'LinkedIn', 'url'],
  ['github', 'GitHub', 'url'],
  ['web', 'Sitio web', 'url'],
] as const

export function Perfil() {
  const r = useDatos(cargar)
  return (
    <>
      <Cabecera titulo="Perfil" detalle="Tus datos y un resumen para cada sector al que postulas." />
      <Carga r={r}>{(p) => <FormPerfil perfil={p} />}</Carga>
    </>
  )
}

function FormPerfil({ perfil }: { perfil: DatosPerfil }) {
  const [error, setError] = useState('')
  const [guardado, setGuardado] = useState(false)
  const { register, control, handleSubmit, reset, formState } = useForm<DatosPerfil>({
    resolver: zodResolver(perfilSchema),
    defaultValues: perfil,
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'resumenes' })
  const { errors, isSubmitting, isDirty } = formState
  useAvisoCambios(isDirty)

  const enviar = handleSubmit(async (datos) => {
    setError('')
    setGuardado(false)
    try {
      const p = await api.put<DatosPerfil>('/perfil', datos)
      reset(p)
      actualizarUsuario({ nombre: p.nombre })
      setGuardado(true)
    } catch (e) {
      setError(mensaje(e))
    }
  })

  return (
    <form onSubmit={enviar} noValidate className="max-w-3xl space-y-10">
      <section>
        <h2 className="mb-4 text-xl font-bold">Datos y contacto</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {CAMPOS.map(([nombre, label, type]) => (
            <Campo key={nombre} label={label} error={errors[nombre]?.message}>
              {(p) => <input {...p} type={type} placeholder={type === 'url' ? 'https://' : undefined} {...register(nombre)} />}
            </Campo>
          ))}
        </div>
      </section>
      <section>
        <h2 className="text-xl font-bold">Resúmenes por sector</h2>
        <p className="mt-1 mb-4 max-w-prose text-gris">
          Cada CV usa el resumen de su mismo sector. Si no existe, usa el que se llame “General”.
        </p>
        <div className="space-y-4">
          {fields.map((f, i) => (
            <div key={f.id} className="ficha space-y-4">
              <Campo label="Sector" error={errors.resumenes?.[i]?.sector?.message}>
                {(p) => <input {...p} {...register(`resumenes.${i}.sector`)} />}
              </Campo>
              <Campo label="Resumen" error={errors.resumenes?.[i]?.texto?.message}>
                {(p) => <textarea {...p} rows={4} {...register(`resumenes.${i}.texto`)} />}
              </Campo>
              <button type="button" className="boton-texto boton-rojo" onClick={() => remove(i)}>Quitar resumen</button>
            </div>
          ))}
        </div>
        {fields.length < 10 && (
          <button type="button" className="boton mt-4" onClick={() => append({ sector: fields.length ? '' : 'General', texto: '' })}>
            Agregar resumen
          </button>
        )}
      </section>
      {error && <Aviso>{error}</Aviso>}
      <div className="sticky bottom-0 flex items-center gap-4 border-t border-linea bg-papel py-4">
        <button className="boton boton-principal" disabled={isSubmitting}>Guardar perfil</button>
        <span role="status" className="text-sm text-gris">{isDirty ? 'Hay cambios sin guardar' : guardado ? 'Perfil guardado' : ''}</span>
      </div>
    </form>
  )
}
