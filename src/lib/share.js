export async function compartirPDF(doc, nombreArchivo, texto) {
  const blob = doc.output('blob')
  const file = new File([blob], nombreArchivo, { type: 'application/pdf' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: nombreArchivo, text: texto })
      return 'compartido'
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelado'
    }
  }
  doc.save(nombreArchivo)
  return 'descargado'
}
