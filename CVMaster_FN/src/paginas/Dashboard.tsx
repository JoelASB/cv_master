import { elegirResumen, type Avance, type Dashboard as Datos } from '@cvmaster/shared'
import { Link } from 'react-router'
import { api, useDatos } from '../lib/api.ts'
import { Carga } from '../ui/basicos.tsx'
import { FichaCv } from '../ui/FichaCv.tsx'
import { useTitulo } from '../lib/pantalla.ts'
import { iniciales } from '../lib/textos.ts'

const cargar = () => api.get<Datos>('/dashboard')

const RUTAS: Record<string, string> = {
  'Datos personales': '/perfil', Resumen: '/perfil', Estudios: '/estudios', Experiencia: '/experiencia',
  Proyectos: '/proyectos', Habilidades: '/habilidades', Idiomas: '/habilidades', Certificados: '/certificados',
}

export function Dashboard() {
  useTitulo('Dashboard')
  const r = useDatos(cargar)
  return (
    <Carga r={r}>
      {(d) => {
        const resumen = elegirResumen(d.perfil.resumenes, 'General') || d.perfil.resumenes[0]?.texto
        return (
          <>
            <header className="mb-10 flex flex-wrap items-center gap-6">
              <span aria-hidden className="grid size-24 shrink-0 place-items-center rounded-full bg-tinta text-3xl font-extrabold text-white">
                {iniciales(d.perfil.nombre)}
              </span>
              <div className="min-w-0 flex-1 basis-64 wrap-anywhere">
                <h1 className="text-3xl font-extrabold tracking-tight">{d.perfil.nombre}</h1>
                {d.perfil.titular && <p className="text-lg">{d.perfil.titular}</p>}
                {resumen && <p className="mt-2 line-clamp-3 max-w-prose text-gris">{resumen}</p>}
              </div>
            </header>
            {d.totalCvs === 0 ? <Pasos avance={d.avance} /> : <ConCvs d={d} />}
          </>
        )
      }}
    </Carga>
  )
}

function Pasos({ avance }: { avance: Avance }) {
  const pasos = [
    ['Completa tu perfil', `Registra tus datos, estudios y experiencia. Llevas ${avance.porcentaje} %.`, '/perfil', 'Ir al perfil'],
    ['Crea tu primer CV', 'Ponle un sector y elige qué ítems de tu perfil incluir.', '/cvs/nuevo', 'Crear CV'],
    ['Descárgalo en PDF', 'Podrás bajarlo desde el editor, desde Mis CVs o desde aquí.', '', ''],
  ]
  return (
    <section>
      <h2 className="mb-4 text-xl font-bold">Tu primer CV en tres pasos</h2>
      <ol className="grid gap-4 md:grid-cols-3">
        {pasos.map(([titulo, texto, ruta, accion], i) => (
          <li key={titulo} className="ficha flex flex-col items-start gap-2">
            <span aria-hidden className="text-3xl font-black text-azul">{i + 1}</span>
            <h3 className="text-lg font-bold">{titulo}</h3>
            <p className="text-gris">{texto}</p>
            {ruta && <Link to={ruta} className={`boton mt-auto ${i === 0 ? 'boton-principal' : ''}`}>{accion}</Link>}
          </li>
        ))}
      </ol>
    </section>
  )
}

function ConCvs({ d }: { d: Datos }) {
  const { porcentaje, secciones } = d.avance
  return (
    <div className="grid gap-10 xl:grid-cols-[1fr_18rem]">
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">CVs recientes</h2>
          {(d.limite === null || d.totalCvs < d.limite) && <Link to="/cvs/nuevo" className="boton boton-principal">Crear CV</Link>}
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{d.recientes.map((cv) => <FichaCv key={cv.id} cv={cv} />)}</ul>
      </section>
      <section>
        <h2 className="mb-4 text-xl font-bold">Perfil al {porcentaje} %</h2>
        <progress aria-label="Avance del perfil" className="h-2 w-full appearance-none overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-archivo [&::-webkit-progress-value]:bg-azul [&::-moz-progress-bar]:bg-azul" max={100} value={porcentaje} />
        <ul className="mt-3">
          {secciones.map((s) => (
            <li key={s.clave} className="flex justify-between gap-3 border-b border-linea py-1.5 text-sm">
              <span>{s.clave}</span>
              {s.completa ? <span className="text-gris">Listo</span> : <Link className="font-semibold text-azul" aria-label={`Completar ${s.clave}`} to={RUTAS[s.clave]}>Completar</Link>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
