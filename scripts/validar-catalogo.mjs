// Uso: node scripts/validar-catalogo.mjs [--verbose]   (exit 1 si hay errores)
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { plants, categories } from '../src/data/plants.js'
import { trabajos } from '../src/data/trabajos.js'
import { accesorios as accesoriosBase } from '../src/data/accesorios.js'
import { expandirTamanos } from '../src/data/tamanos.js'

const accesorios = expandirTamanos(accesoriosBase)

const ENUMS = {
  luz: ['sol', 'media', 'sombra'],
  riego: ['bajo', 'medio', 'alto'],
  tamano: ['chico', 'mediano', 'grande'],
  mantenimiento: ['bajo', 'medio', 'alto'],
}
const UNIDADES = ['m²', 'm³', 'ml', 'u', 'jornada', 'global']
const categoriasValidas = categories.map((c) => c.id).filter((id) => id !== 'todos')

const errores = []
const avisos = []
const vistos = new Set()

for (const it of [...plants, ...trabajos, ...accesorios]) {
  if (!it.id) errores.push(`Ítem sin id: ${it.nombre}`)
  else if (vistos.has(it.id)) errores.push(`id duplicado: ${it.id}`)
  else if (/[^a-z0-9-]/.test(it.id)) errores.push(`${it.id}: id con caracteres no permitidos (usar a-z0-9-)`)
  vistos.add(it.id)
  if (!it.nombre) errores.push(`${it.id}: sin nombre`)
}

for (const p of plants) {
  if (!categoriasValidas.includes(p.categoria)) errores.push(`${p.id}: categoría inválida "${p.categoria}"`)
  for (const [campo, validos] of Object.entries(ENUMS)) {
    if (!validos.includes(p[campo])) errores.push(`${p.id}: ${campo}="${p[campo]}" no es uno de ${validos.join('/')}`)
  }
  if (!Number.isInteger(p.precio) || p.precio < 0) errores.push(`${p.id}: precio inválido (${p.precio})`)
  if (!p.imagen) avisos.push(`${p.id}: sin imagen`)
  else if (!existsSync(join('public', p.imagen))) errores.push(`${p.id}: no existe public/${p.imagen}`)
}

for (const t of [...trabajos, ...accesorios]) {
  if (!UNIDADES.includes(t.unidad)) errores.push(`${t.id}: unidad inválida "${t.unidad}"`)
  if (t.precio != null && (!Number.isInteger(t.precio) || t.precio < 0)) errores.push(`${t.id}: precio inválido`)
  if (t.precio == null) avisos.push(`${t.id}: precio sin definir`)
}

console.log(`Plantas: ${plants.length} · Trabajos: ${trabajos.length} · Accesorios: ${accesorios.length}`)
console.log(`⚠️  ${avisos.length} avisos · ❌ ${errores.length} errores`)
errores.forEach((e) => console.log('  ❌', e))
if (process.argv.includes('--verbose')) avisos.forEach((a) => console.log('  ⚠️ ', a))
process.exit(errores.length ? 1 : 0)
