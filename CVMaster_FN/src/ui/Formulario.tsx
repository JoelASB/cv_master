import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm, type DefaultValues, type FieldValues, type Path, type Resolver } from 'react-hook-form'
import type { ZodType } from 'zod'
import { api, mensaje } from '../lib/api.ts'
import { confirmarSalida, useAvisoCambios } from '../lib/pantalla.ts'
import { Aviso, Campo, Dialogo } from './basicos.tsx'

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
  alCerrar(): void
  alGuardar(guardado: T & { id: string }): void
}

/** Formulario de alta y edición para cualquier recurso del perfil maestro. */
export function Formulario<T extends FieldValues>({ titulo, ruta, esquema, campos, vacio, item, alCerrar, alGuardar }: Props<T>) {
  const [error, setError] = useState('')
  const { register, control, handleSubmit, formState } = useForm<T>({
    // El esquema llega como ZodType genérico: su salida coincide con T por construcción
    resolver: zodResolver(esquema as never) as unknown as Resolver<T>,
    defaultValues: (item ?? vacio) as DefaultValues<T>,
  })

  const { isDirty } = formState
  useAvisoCambios(isDirty)
  const cerrar = () => {
    if (!isDirty || confirmarSalida()) alCerrar()
  }

  const enviar = handleSubmit(async (datos) => {
    setError('')
    try {
      alGuardar(item ? await api.put(`${ruta}/${item.id}`, datos) : await api.post(ruta, datos))
      alCerrar()
    } catch (e) {
      setError(mensaje(e))
    }
  })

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
                      render={({ field }) => <EntradaLista {...p} valor={field.value} alCambiar={field.onChange} />}
                    />
                  )
                const type = c.tipo === 'mes' ? 'month' : c.tipo === 'url' ? 'url' : 'text'
                return <input {...p} type={type} placeholder={c.tipo === 'mes' ? 'AAAA-MM' : undefined} {...register(nombre)} />
              }}
            </Campo>
          )
        })}
        {error && <Aviso>{error}</Aviso>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="boton" onClick={cerrar}>Cancelar</button>
          <button className="boton boton-principal" disabled={formState.isSubmitting}>Guardar</button>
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
