import { alOriginal, miniatura } from '../lib/medios'
import type { Theme } from '../lib/types'

/** Foto de perfil (o el nombre, si no hay foto) con la forma y el aro elegidos en el panel. */
export default function Avatar({ src, name, size = 104, avatar }: { src: string | null; name: string; size?: number; avatar: Theme['avatar'] }) {
  // Logo libre: la imagen completa, más ancha que alta si así es el logo. Va la original y no la miniatura,
  // porque un logo ancho se ve mucho más grande que una foto redonda.
  if (avatar.forma === 'libre' && src) {
    return (
      // Imagen y reflejo comparten la misma celda: el reflejo (enmascarado con el mismo logo) mide justo lo que la imagen.
      // El ancho máximo va sin porcentajes: con "100%" el contenedor y la imagen se medían el uno al otro y no coincidían.
      <div className="avatar-libre" data-brillo={avatar.brillo} style={{ ['--logo' as string]: `url("${src}")` }}>
        <img src={src} alt={name} style={{ maxWidth: `min(${Math.round(size * 2.6)}px, calc(100vw - 2.5rem))`, maxHeight: Math.round(size * 1.45) }} />
        {avatar.brillo === 'reflejo' && <span className="avatar-reflejo" aria-hidden />}
      </div>
    )
  }
  // Sin foto, el nombre va en un círculo: "libre" no tiene forma propia que dibujar.
  if (avatar.forma === 'libre') avatar = { ...avatar, forma: 'circulo' }
  return (
    <div className="avatar" data-aro={avatar.aro} data-forma={avatar.forma} style={{ width: size, height: size }}>
      <div className="avatar-foto">
        {src ? (
          <img src={miniatura(src)} onError={alOriginal(src)} alt={name} className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center px-[14%] text-center font-display text-[length:calc(var(--s)*var(--f))] leading-[1.05] text-balance italic text-cal [overflow-wrap:anywhere]" style={{ ['--s' as string]: `${size}px`, ['--f' as string]: name.length > 8 ? 0.17 : 0.24 }}>
            {name}
          </div>
        )}
      </div>
    </div>
  )
}
