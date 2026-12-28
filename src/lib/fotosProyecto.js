import { comprimirFoto } from './fotos.js'

const KEY = 'eugi_proyecto_fotos'
const MAX_FOTOS = 12

export function loadFotosProyecto() {
  try {
    const raw = localStorage.getItem(KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveFotosProyecto(fotos) {
  localStorage.setItem(KEY, JSON.stringify(fotos.slice(0, MAX_FOTOS)))
}

export async function comprimirFotoProyecto(file) {
  return comprimirFoto(file, 900, 0.7)
}

export async function agregarFotosProyecto(archivos) {
  const actuales = loadFotosProyecto()
  const nuevos = []
  for (const file of Array.from(archivos || [])) {
    if (actuales.length + nuevos.length >= MAX_FOTOS) break
    if (!file?.type?.startsWith('image/')) continue
    try {
      const dataUrl = await comprimirFotoProyecto(file)
      nuevos.push({
        id: `fp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        dataUrl,
        nota: '',
        creadaEn: new Date().toISOString(),
      })
    } catch (err) {
      console.error('No se pudo procesar una foto', err)
    }
  }
  const resultado = [...actuales, ...nuevos]
  saveFotosProyecto(resultado)
  return resultado
}

export function quitarFotoProyecto(id) {
  const next = loadFotosProyecto().filter((f) => f.id !== id)
  saveFotosProyecto(next)
  return next
}

export function setNotaFotoProyecto(id, nota) {
  const next = loadFotosProyecto().map((f) => (f.id === id ? { ...f, nota } : f))
  saveFotosProyecto(next)
  return next
}

export function limpiarFotosProyecto() {
  saveFotosProyecto([])
}

export { MAX_FOTOS }
