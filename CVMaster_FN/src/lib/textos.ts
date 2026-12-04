import type { Estudio, Idioma } from '@cvmaster/shared'

export const ESTADOS: Record<Estudio['estado'], string> = {
  EN_PROCESO: 'En proceso',
  CONCLUIDO: 'Concluido',
  EGRESADO: 'Egresado',
  TITULADO: 'Titulado',
}
export const NIVELES: Record<Idioma['nivel'], string> = {
  BASICO: 'Básico',
  INTERMEDIO: 'Intermedio',
  AVANZADO: 'Avanzado',
  NATIVO: 'Nativo',
}
export const fechaCorta = (iso: string) =>
  new Date(iso).toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' })
export const iniciales = (nombre: string) =>
  nombre.trim().split(/\s+/).slice(0, 2).map((p) => [...p][0] ?? '').join('').toUpperCase()
