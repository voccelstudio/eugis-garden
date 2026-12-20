import { loadAjustes, loadContacto, loadLogo } from '../store.js'
import { loadPreciosOverrides } from './precios.js'
import { loadClientes } from './clientes.js'
import { loadDocumentos } from './documentos.js'

export const BACKUP_SCHEMA_VERSION = 1

const KEYS = {
  borrador: 'eugi_borrador_list',
  fotos: 'eugi_borrador_fotos',
  obs: 'eugi_borrador_obs',
  proyecto: 'eugi_proyecto_actual',
  dark: 'eugi_dark',
  syncUrl: 'eugi_sync_url',
  syncToken: 'eugi_sync_token',
}

function safeParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function buildBackupPayload() {
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    device: navigator.userAgent || 'unknown',
    data: {
      contacto: loadContacto(),
      logo: loadLogo(),
      ajustes: loadAjustes(),
      preciosOverrides: loadPreciosOverrides(),
      borrador: safeParse(localStorage.getItem(KEYS.borrador), {}),
      fotos: safeParse(localStorage.getItem(KEYS.fotos), {}),
      observaciones: safeParse(localStorage.getItem(KEYS.obs), {}),
      proyecto: safeParse(localStorage.getItem(KEYS.proyecto), {}),
      clientes: loadClientes({ incluirEliminados: true }),
      documentos: loadDocumentos({ incluirEliminados: true }),
      dark: localStorage.getItem(KEYS.dark),
    },
  }
}

export function validarBackup(payload) {
  if (!payload || typeof payload !== 'object') throw new Error('Archivo inválido')
  if (Number(payload.schemaVersion) > BACKUP_SCHEMA_VERSION) {
    throw new Error(`El backup es de una versión más nueva (v${payload.schemaVersion}). Actualizá la app.`)
  }
  if (!payload.data || typeof payload.data !== 'object') throw new Error('El archivo no tiene "data"')
  return payload
}

export function applyBackupPayload(payload) {
  validarBackup(payload)
  const data = payload.data
  const setJSON = (key, value) => localStorage.setItem(key, JSON.stringify(value))

  if (data.contacto) setJSON('eugi_contacto', data.contacto)
  if (data.logo !== undefined) {
    if (data.logo) localStorage.setItem('eugi_logo', data.logo)
    else localStorage.removeItem('eugi_logo')
  }
  if (data.ajustes) setJSON('eugi_ajustes', data.ajustes)
  if (data.preciosOverrides) setJSON('eugi_precios_overrides_v1', data.preciosOverrides)
  if (data.borrador) setJSON(KEYS.borrador, data.borrador)
  if (data.fotos) setJSON(KEYS.fotos, data.fotos)
  if (data.observaciones) setJSON(KEYS.obs, data.observaciones)
  if (data.proyecto) setJSON(KEYS.proyecto, data.proyecto)
  if (data.clientes) setJSON('eugi_clientes_v1', data.clientes)
  if (data.documentos) setJSON('eugi_documentos_v1', data.documentos)
  if (data.dark !== undefined && data.dark !== null) localStorage.setItem(KEYS.dark, data.dark)

  // Avisar a la app para que recargue su estado en memoria.
  window.dispatchEvent(new CustomEvent('eugi:restored'))
  return payload
}

export function downloadBackup(payload = buildBackupPayload()) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
  a.href = url
  a.download = `eugis-garden-backup-${ts}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export async function readBackupFile(file) {
  const text = await file.text()
  let json
  try {
    json = JSON.parse(text)
  } catch {
    throw new Error('El archivo no es JSON válido')
  }
  return validarBackup(json)
}
