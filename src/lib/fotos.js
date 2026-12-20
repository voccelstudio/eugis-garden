export async function comprimirFoto(file, maxPx = 1280, calidad = 0.82) {
  const bmp = await createImageBitmap(file)
  const escala = Math.min(1, maxPx / Math.max(bmp.width, bmp.height))
  const ancho = Math.round(bmp.width * escala)
  const alto = Math.round(bmp.height * escala)

  const canvas = document.createElement('canvas')
  canvas.width = ancho
  canvas.height = alto
  const ctx = canvas.getContext('2d')
  ctx.drawImage(bmp, 0, 0, ancho, alto)

  // JPEG para máxima compatibilidad con jsPDF y localStorage preview
  const tipo = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
  const dataUrl = canvas.toDataURL(tipo, calidad)
  try { bmp.close() } catch { /* ignore */ }
  return dataUrl
}
