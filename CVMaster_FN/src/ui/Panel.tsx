import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { guardarSesion, useSesion } from '../lib/api.ts'
import { iniciales } from '../lib/textos.ts'
import { InterruptorTema } from './InterruptorTema.tsx'

const MENU = [
  { grupo: 'General', enlaces: [['/', 'Dashboard'], ['/cvs', 'Mis CVs']] },
  {
    grupo: 'Perfil maestro',
    enlaces: [
      ['/perfil', 'Perfil'], ['/estudios', 'Estudios'], ['/experiencia', 'Experiencia'], ['/proyectos', 'Proyectos'],
      ['/habilidades', 'Habilidades e idiomas'], ['/certificados', 'Certificados'],
    ],
  },
]

export function Panel() {
  const usuario = useSesion()?.usuario
  const [abierto, setAbierto] = useState(false)
  return (
    <div className="min-h-dvh md:flex">
      <aside className="flex flex-col p-4 md:sticky md:top-0 md:h-dvh md:w-60 md:shrink-0 md:overflow-y-auto md:py-6 md:pr-0">
        <div className="flex items-center justify-between md:mb-6 md:px-3">
          <span className="text-2xl font-black tracking-tight">CV-MASTER</span>
          <button type="button" className="boton md:hidden" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>Menú</button>
        </div>
        <div className={`${abierto ? 'flex' : 'hidden'} mt-4 grow flex-col md:mt-0 md:flex`}>
          <nav aria-label="Principal" className="space-y-5">
            {MENU.map(({ grupo, enlaces }) => (
              <div key={grupo}>
                <p className="mb-1 px-3 text-sm text-gris">{grupo}</p>
                {enlaces.map(([ruta, texto]) => (
                  // La pestaña activa se funde con la hoja, como en el boceto
                  <NavLink
                    key={ruta}
                    to={ruta}
                    end={ruta === '/'}
                    onClick={() => setAbierto(false)}
                    className={({ isActive }) =>
                      `block rounded-lg px-3 py-2 font-bold -outline-offset-2 md:rounded-r-none ${isActive ? 'bg-papel text-azul' : 'hover:bg-papel/50'}`
                    }
                  >
                    {texto}
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>
          <InterruptorTema className="mt-6 self-start px-3 md:mt-auto md:pt-6" />
          <div className="mt-4 flex items-center gap-3 px-3">
            <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-tinta text-sm font-bold text-papel">
              {iniciales(usuario?.nombre ?? '')}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{usuario?.nombre}</p>
              <button type="button" className="text-sm text-gris underline hover:text-tinta" onClick={() => guardarSesion(null)}>
                Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      </aside>
      <main className="min-w-0 grow bg-papel p-4 sm:p-8 md:my-3 md:mr-3 md:rounded-2xl lg:p-10">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
