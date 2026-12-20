const CONTACTO_KEY = 'eugi_contacto'
const LOGO_KEY = 'eugi_logo'
const AJUSTES_KEY = 'eugi_ajustes'

const DEFAULT_CONTACTO = {
  nombre: '',
  email: '',
  telefono: '',
  direccion: '',
}

const DEFAULT_AJUSTES = {
  validezDias: 15,
  ivaIncluido: true,
  ivaPct: 10,
  descuentoPct: 0,
  notasPresupuesto: '',
  plantillaPresupuesto:
    'Hola {{nombre}}! 🌿 Te paso el presupuesto {{numero}}:\n\n{{resumen}}\n\n💰 Total: {{total}}\n📅 Válido hasta el {{validoHasta}}\n\nCualquier consulta me escribís. ¡Gracias!\n— {{negocio}}',
}

export function loadContacto() {
  try {
    const raw = localStorage.getItem(CONTACTO_KEY)
    if (!raw) return { ...DEFAULT_CONTACTO }
    return { ...DEFAULT_CONTACTO, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_CONTACTO }
  }
}

export function saveContacto(contacto) {
  localStorage.setItem(CONTACTO_KEY, JSON.stringify(contacto))
}

export function loadLogo() {
  try {
    return localStorage.getItem(LOGO_KEY) || ''
  } catch {
    return ''
  }
}

export function saveLogo(dataUrl) {
  if (dataUrl) {
    localStorage.setItem(LOGO_KEY, dataUrl)
  } else {
    localStorage.removeItem(LOGO_KEY)
  }
}

export function loadAjustes() {
  try {
    const raw = localStorage.getItem(AJUSTES_KEY)
    if (!raw) return { ...DEFAULT_AJUSTES }
    return { ...DEFAULT_AJUSTES, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_AJUSTES }
  }
}

export function saveAjustes(ajustes) {
  localStorage.setItem(AJUSTES_KEY, JSON.stringify(ajustes))
}
