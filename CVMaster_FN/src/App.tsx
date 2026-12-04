import { createBrowserRouter, Link, Navigate, Outlet, RouterProvider } from 'react-router'
import { useSesion } from './lib/api.ts'
import { Acceso } from './paginas/Acceso.tsx'
import { Certificados } from './paginas/Certificados.tsx'
import { Dashboard } from './paginas/Dashboard.tsx'
import { EditarCv } from './paginas/EditarCv.tsx'
import { Estudios } from './paginas/Estudios.tsx'
import { Experiencia } from './paginas/Experiencia.tsx'
import { Habilidades } from './paginas/Habilidades.tsx'
import { MisCvs } from './paginas/MisCvs.tsx'
import { Perfil } from './paginas/Perfil.tsx'
import { Proyectos } from './paginas/Proyectos.tsx'
import { Panel } from './ui/Panel.tsx'

function ConSesion() {
  const id = useSesion()?.usuario.id
  // key: al cambiar de usuario se descarta todo el estado anterior
  return id ? <Panel key={id} /> : <Navigate to="/login" replace />
}
function SinSesion() {
  return useSesion() ? <Navigate to="/" replace /> : <Outlet />
}
function NoExiste() {
  return <p>Esta página no existe. <Link className="text-azul underline" to="/">Ir al dashboard</Link></p>
}
function Fallo() {
  return (
    <div className="p-10" role="alert">
      <p className="mb-4">Algo falló al mostrar esta página.</p>
      <button type="button" className="boton" onClick={() => location.reload()}>Recargar</button>
    </div>
  )
}

const router = createBrowserRouter([
  {
    element: <SinSesion />,
    errorElement: <Fallo />,
    children: [
      { path: '/login', element: <Acceso key="login" modo="login" /> },
      { path: '/registro', element: <Acceso key="registro" modo="registro" /> },
    ],
  },
  {
    element: <ConSesion />,
    errorElement: <Fallo />,
    children: [
      { path: '/', element: <Dashboard /> },
      { path: '/cvs', element: <MisCvs /> },
      { path: '/cvs/nuevo', element: <EditarCv key="nuevo" /> },
      { path: '/cvs/:id', element: <EditarCv key="editar" /> },
      { path: '/perfil', element: <Perfil /> },
      { path: '/estudios', element: <Estudios /> },
      { path: '/experiencia', element: <Experiencia /> },
      { path: '/proyectos', element: <Proyectos /> },
      { path: '/habilidades', element: <Habilidades /> },
      { path: '/certificados', element: <Certificados /> },
      { path: '*', element: <NoExiste /> },
    ],
  },
])

export function App() {
  return <RouterProvider router={router} />
}
