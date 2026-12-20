/** 1250000 -> "Gs. 1.250.000"  (determinista: no depende del ICU del navegador) */
export const formatGs = (n) => {
  const num = Math.round(Number(n) || 0)
  return 'Gs. ' + String(num).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/** "Gs. 1.250.000" | "1250000" -> 1250000 */
export const parseGs = (s) => Number(String(s).replace(/[^\d]/g, '')) || 0
