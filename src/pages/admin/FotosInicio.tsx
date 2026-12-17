import { ImagePlus, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { TextInput } from '../../components/Field'
import SortableList from '../../components/SortableList'
import { alOriginal, miniatura } from '../../lib/medios'
import { store } from '../../lib/store'
import type { FotoInicio } from '../../lib/types'

/** Más de esto ya es un catálogo: el inicio debe cargar rápido en el celular. */
export const MAX_FOTOS = 12

type Cambio = (fotos: FotoInicio[]) => FotoInicio[]

/**
 * Editor de la galería del inicio: subir varias a la vez, describirlas, ordenarlas y quitarlas.
 * Los cambios llegan como funciones (`cambio`) porque las fotos terminan de subir una por una
 * mientras la persona puede seguir escribiendo en otras.
 */
export default function FotosInicio({ siteId, value, onChange }: { siteId: string; value: FotoInicio[]; onChange: (cambio: Cambio) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [subiendo, setSubiendo] = useState<{ van: number; total: number } | null>(null)
  const lleno = value.length >= MAX_FOTOS

  async function agregar(files: FileList | null) {
    const elegidos = [...(files ?? [])]
    if (input.current) input.current.value = ''
    if (!elegidos.length) return
    const fotos = elegidos.filter((f) => f.type.startsWith('image/'))
    if (fotos.length < elegidos.length) toast.error('Algunos archivos no eran fotos y no se subieron. Usa JPG, PNG o WEBP.')
    const cupo = MAX_FOTOS - value.length
    if (fotos.length > cupo) toast.error(`Caben ${MAX_FOTOS} fotos en total: se subirán solo ${cupo}.`)
    const aSubir = fotos.slice(0, cupo)
    if (!aSubir.length) return

    setSubiendo({ van: 1, total: aSubir.length })
    try {
      for (const [i, file] of aSubir.entries()) {
        setSubiendo({ van: i + 1, total: aSubir.length })
        const url = await store.uploadImage(file, siteId, 'fotos')
        // Cada una aparece apenas termina: si falla la tercera, las dos primeras ya quedaron.
        onChange((actuales) => [...actuales, { id: crypto.randomUUID(), url, texto: null }])
      }
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setSubiendo(null)
    }
  }

  const textoBoton = subiendo
    ? subiendo.total > 1 ? `Subiendo ${subiendo.van} de ${subiendo.total}…` : 'Subiendo…'
    : lleno ? `Ya tienes ${MAX_FOTOS} fotos, el máximo` : value.length ? 'Agregar más fotos' : 'Agregar fotos'

  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <SortableList
          items={value}
          onReorder={(ordenadas) => onChange(() => ordenadas)}
          renderItem={(f) => (
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <img src={miniatura(f.url)} onError={alOriginal(f.url)} alt="" className="size-14 shrink-0 rounded-xl bg-papel object-cover" />
              <TextInput
                aria-label="Descripción de la foto"
                placeholder="Descripción (opcional)"
                value={f.texto ?? ''}
                maxLength={120}
                onChange={(e) => onChange((fotos) => fotos.map((x) => (x.id === f.id ? { ...x, texto: e.target.value || null } : x)))}
                className="min-w-0 flex-1"
              />
              <button
                type="button"
                onClick={() => onChange((fotos) => fotos.filter((x) => x.id !== f.id))}
                className="grid size-11 shrink-0 place-items-center rounded-lg text-peligro transition-colors hover:bg-peligro/8"
                aria-label="Quitar foto"
                title="Quitar foto"
              >
                <Trash2 size={18} />
              </button>
            </div>
          )}
        />
      )}
      <button
        type="button"
        disabled={lleno || !!subiendo}
        onClick={() => input.current?.click()}
        className="presion-suave flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-linea bg-papel px-4 text-sm font-medium text-gris hover:border-resalte/50 hover:text-resalte disabled:pointer-events-none disabled:opacity-60"
      >
        <ImagePlus size={20} aria-hidden /> {textoBoton}
      </button>
      {!value.length && <p className="text-sm text-gris">Puedes elegir varias a la vez. Si no subes ninguna, el inicio queda solo con los botones.</p>}
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => agregar(e.target.files)} />
    </div>
  )
}
