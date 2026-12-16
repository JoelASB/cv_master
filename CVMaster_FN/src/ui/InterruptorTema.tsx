import { cambiarTema, useTema } from '../lib/tema.ts'

/** Interruptor deslizante entre modo claro y oscuro. */
export function InterruptorTema({ className = '' }: { className?: string }) {
  const oscuro = useTema() === 'oscuro'
  return (
    <button
      type="button"
      role="switch"
      aria-checked={oscuro}
      onClick={() => cambiarTema(oscuro ? 'claro' : 'oscuro')}
      className={`group inline-flex items-center gap-2 rounded-full py-1 text-sm font-semibold text-gris hover:text-tinta ${className}`}
    >
      <span aria-hidden className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-linea bg-celeste transition-colors group-aria-checked:bg-azul">
        <span className="absolute left-0.5 grid size-5 place-items-center rounded-full bg-papel text-[0.7rem] leading-none shadow transition-transform duration-200 group-aria-checked:translate-x-5">
          {oscuro ? '☾' : '☀'}
        </span>
      </span>
      Modo oscuro
    </button>
  )
}
