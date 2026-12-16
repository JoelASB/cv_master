import { loginSchema, registroSchema, type Registro, type Sesion } from '@cvmaster/shared'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { Link } from 'react-router'
import { api, guardarSesion, mensaje } from '../lib/api.ts'
import { useTitulo } from '../lib/pantalla.ts'
import { Aviso, Campo } from '../ui/basicos.tsx'
import { InterruptorTema } from '../ui/InterruptorTema.tsx'

export function Acceso({ modo }: { modo: 'login' | 'registro' }) {
  const nuevo = modo === 'registro'
  useTitulo(nuevo ? 'Crear cuenta' : 'Iniciar sesión')
  const [error, setError] = useState('')
  const { register, handleSubmit, formState } = useForm<Registro>({
    resolver: zodResolver((nuevo ? registroSchema : loginSchema) as never) as unknown as Resolver<Registro>,
    defaultValues: { nombre: '', email: '', password: '' },
  })
  const e = formState.errors

  const enviar = handleSubmit(async (datos) => {
    setError('')
    try {
      guardarSesion(await api.post<Sesion>(`/auth/${modo}`, datos))
    } catch (err) {
      setError(mensaje(err))
    }
  })

  return (
    <main className="relative grid min-h-dvh items-center gap-10 p-6 pt-16 lg:grid-cols-2 lg:p-16">
      <InterruptorTema className="absolute top-4 right-6" />
      <div className="max-w-xl">
        <p className="text-2xl font-black tracking-tight">CV-MASTER</p>
        <h1 className="mt-6 text-4xl font-extrabold tracking-tight lg:text-6xl">Un perfil. Un CV para cada postulación.</h1>
        <p className="mt-4 max-w-prose text-lg text-gris">
          Registra tus estudios, experiencia y proyectos una sola vez. Elige qué va en cada CV y descárgalo en PDF.
        </p>
      </div>
      <form onSubmit={enviar} noValidate className="w-full max-w-md space-y-4 rounded-2xl bg-papel p-6 sm:p-8 lg:justify-self-center">
        <h2 className="text-2xl font-extrabold">{nuevo ? 'Crear cuenta' : 'Iniciar sesión'}</h2>
        {nuevo && (
          <Campo label="Nombre completo" error={e.nombre?.message}>
            {(p) => <input {...p} autoComplete="name" {...register('nombre')} />}
          </Campo>
        )}
        <Campo label="Correo" error={e.email?.message}>
          {(p) => <input {...p} type="email" autoComplete="email" {...register('email')} />}
        </Campo>
        <Campo label="Contraseña" error={e.password?.message} ayuda={nuevo ? 'Mínimo 8 caracteres' : undefined}>
          {(p) => <input {...p} type="password" autoComplete={nuevo ? 'new-password' : 'current-password'} {...register('password')} />}
        </Campo>
        {error && <Aviso>{error}</Aviso>}
        <button className="boton boton-principal w-full" disabled={formState.isSubmitting}>
          {nuevo ? 'Crear cuenta' : 'Iniciar sesión'}
        </button>
        <p className="text-sm text-gris">
          {nuevo ? '¿Ya tienes cuenta? ' : '¿Aún no tienes cuenta? '}
          <Link className="font-semibold text-azul underline" to={nuevo ? '/login' : '/registro'}>
            {nuevo ? 'Inicia sesión' : 'Créala gratis'}
          </Link>
        </p>
      </form>
    </main>
  )
}
