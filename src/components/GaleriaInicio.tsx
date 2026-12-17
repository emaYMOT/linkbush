import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { FormaBoton, FotoInicio } from '../lib/types'

/** Las fotos redondean sus esquinas como los botones, para que el inicio se vea de una sola pieza. */
const RADIO: Record<FormaBoton, string> = {
  pildora: '1.5rem',
  redondeado: '1rem',
  suave: '.5rem',
  recto: '0',
  hoja: '1.5rem .35rem',
}

const SOMBRA = 'shadow-[0_14px_32px_-16px_rgba(0,0,0,.8)] ring-1 ring-cal/10'

/**
 * Galería del inicio, debajo de los botones. Con una foto se ve entera; con varias van en una fila que se
 * desliza con el dedo, y cada foto deja ver el borde de la siguiente para que se note que hay más.
 * Al tocar una se abre en grande.
 */
export default function GaleriaInicio({ fotos, nombre, forma }: { fotos: FotoInicio[]; nombre: string; forma: FormaBoton }) {
  const [abierta, setAbierta] = useState<number | null>(null)
  const [actual, setActual] = useState(0)
  const fila = useRef<HTMLDivElement>(null)
  if (!fotos.length) return null

  const radio = RADIO[forma] ?? RADIO.redondeado
  const alt = (f: FotoInicio, i: number) => f.texto?.trim() || `${nombre}: foto ${i + 1} de ${fotos.length}`

  function alDeslizar() {
    const el = fila.current
    const primera = el?.firstElementChild as HTMLElement | null
    if (!el || !primera) return
    setActual(Math.min(fotos.length - 1, Math.round(el.scrollLeft / (primera.offsetWidth + 12))))
  }

  return (
    <>
      {fotos.length === 1 ? (
        <button type="button" onClick={() => setAbierta(0)} className={`block w-full overflow-hidden ${SOMBRA}`} style={{ borderRadius: radio }} aria-label={`Ver en grande: ${alt(fotos[0], 0)}`}>
          <img src={fotos[0].url} alt={alt(fotos[0], 0)} loading="lazy" decoding="async" className="block max-h-[75vh] w-full object-cover" />
        </button>
      ) : (
        <>
          {/* Sale hasta el borde de la pantalla (-mx-5) para que el deslizamiento se sienta natural. */}
          <div ref={fila} onScroll={alDeslizar} className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-pl-5 gap-3 overflow-x-auto px-5 pb-1">
            {fotos.map((f, i) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setAbierta(i)}
                className={`relative aspect-[4/5] w-[82%] shrink-0 snap-start overflow-hidden ${SOMBRA}`}
                style={{ borderRadius: radio }}
                aria-label={`Ver en grande: ${alt(f, i)}`}
              >
                <img src={f.url} alt={alt(f, i)} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
              </button>
            ))}
          </div>
          <div className="mt-3 flex justify-center gap-1.5" aria-hidden>
            {fotos.map((f, i) => (
              <span key={f.id} className={`h-1.5 rounded-full transition-all duration-300 ${i === actual ? 'w-4 bg-cobre' : 'w-1.5 bg-cal/35'}`} />
            ))}
          </div>
        </>
      )}
      {/* En un portal: la animación de entrada del inicio usa filter, y eso rompería el position: fixed del visor. */}
      {abierta !== null && createPortal(<Visor fotos={fotos} inicio={abierta} nombre={nombre} alt={alt} onClose={() => setAbierta(null)} />, document.body)}
    </>
  )
}

const pasar = (el: HTMLElement | null, direccion: -1 | 1) => el?.scrollBy({ left: direccion * el.clientWidth, behavior: 'smooth' })

/** Las fotos en pantalla completa: se pasan deslizando (o con las flechas en computador) y se cierra con la X o Esc. */
function Visor({ fotos, inicio, nombre, alt, onClose }: { fotos: FotoInicio[]; inicio: number; nombre: string; alt: (f: FotoInicio, i: number) => string; onClose: () => void }) {
  const fila = useRef<HTMLDivElement>(null)
  const cerrar = useRef<HTMLButtonElement>(null)
  const [actual, setActual] = useState(inicio)
  const alCerrar = useRef(onClose)
  alCerrar.current = onClose

  useEffect(() => {
    const el = fila.current
    if (el) el.scrollLeft = inicio * el.clientWidth
    cerrar.current?.focus()
    // Mientras está abierto, la página de atrás no se mueve.
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') alCerrar.current()
      if (e.key === 'ArrowRight') pasar(fila.current, 1)
      if (e.key === 'ArrowLeft') pasar(fila.current, -1)
    }
    addEventListener('keydown', tecla)
    return () => {
      document.body.style.overflow = antes
      removeEventListener('keydown', tecla)
    }
  }, [inicio])

  const varias = fotos.length > 1
  const boton = 'grid size-11 place-items-center rounded-full bg-white/12 text-white backdrop-blur-md transition hover:bg-white/20 disabled:opacity-30'

  return (
    <div role="dialog" aria-modal="true" aria-label={`Fotos de ${nombre}`} className="aparecer fixed inset-0 z-50 bg-black/95 backdrop-blur-md">
      <div
        ref={fila}
        onScroll={(e) => setActual(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto"
      >
        {fotos.map((f, i) => (
          // Tocar fuera de la foto también cierra.
          <figure key={f.id} onClick={onClose} className="flex h-full w-full shrink-0 snap-center flex-col items-center justify-center px-4 py-16">
            <img src={f.url} alt={alt(f, i)} onClick={(e) => e.stopPropagation()} className="max-h-full max-w-full rounded-lg object-contain" />
            {f.texto?.trim() && <figcaption className="mt-3 max-w-[40ch] text-center text-sm text-white/80">{f.texto}</figcaption>}
          </figure>
        ))}
      </div>

      <div className="pointer-events-none fixed inset-x-0 top-0 flex items-center justify-between px-3 pt-[max(.75rem,env(safe-area-inset-top))]">
        <span className="pl-2 text-sm text-white/70 tabular-nums" aria-live="polite">{varias && `${actual + 1} / ${fotos.length}`}</span>
        <button ref={cerrar} type="button" onClick={onClose} className={`pointer-events-auto ${boton}`} aria-label="Cerrar">
          <X size={22} />
        </button>
      </div>

      {/* En celular se pasa con el dedo; las flechas son para computador. */}
      {varias && (
        <>
          <button type="button" onClick={() => pasar(fila.current, -1)} disabled={actual === 0} className={`fixed top-1/2 left-3 -translate-y-1/2 max-sm:hidden ${boton}`} aria-label="Foto anterior">
            <ChevronLeft size={24} />
          </button>
          <button type="button" onClick={() => pasar(fila.current, 1)} disabled={actual === fotos.length - 1} className={`fixed top-1/2 right-3 -translate-y-1/2 max-sm:hidden ${boton}`} aria-label="Foto siguiente">
            <ChevronRight size={24} />
          </button>
        </>
      )}
    </div>
  )
}
