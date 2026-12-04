import { armarCv, type Cv, type CvItem, type Maestro } from '@cvmaster/shared'
import { api, cargarMaestro } from './api.ts'

type DatosPdf = { nombre: string; sector: string; items: CvItem[] }

/** react-pdf pesa bastante: se descarga solo cuando hace falta un PDF. */
export async function crearPdf(maestro: Maestro, cv: DatosPdf) {
  const { generarPdf } = await import('../pdf/generar.tsx')
  return generarPdf(armarCv(maestro, cv.sector, cv.items), cv.nombre)
}

export async function descargarPdf(maestro: Maestro, cv: DatosPdf) {
  const url = URL.createObjectURL(await crearPdf(maestro, cv))
  const a = document.createElement('a')
  a.href = url
  a.download = `${maestro.perfil.nombre} - ${cv.nombre}`.replace(/[\\/:*?"<>|]/g, '') + '.pdf'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export async function descargarCv(id: string) {
  const [cv, maestro] = await Promise.all([api.get<Cv>(`/cvs/${id}`), cargarMaestro()])
  await descargarPdf(maestro, cv)
}
