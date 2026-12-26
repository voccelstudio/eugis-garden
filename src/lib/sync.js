import { buildBackupPayload, applyBackupPayload, validarBackup, marcarBackupHecho } from './backup.js'

const URL_KEY = 'eugi_sync_url'
const TOKEN_KEY = 'eugi_sync_token'

export function loadSyncConfig() {
  return {
    url: localStorage.getItem(URL_KEY) || '',
    token: localStorage.getItem(TOKEN_KEY) || '',
  }
}

export function saveSyncConfig({ url, token }) {
  localStorage.setItem(URL_KEY, (url || '').trim().replace(/\/$/, ''))
  localStorage.setItem(TOKEN_KEY, (token || '').trim())
}

function headers(token) {
  const h = { 'Content-Type': 'application/json' }
  if (token) h.Authorization = `Bearer ${token}`
  return h
}

async function parseRes(res, action) {
  let body = null
  try {
    body = await res.json()
  } catch {
    /* ignore */
  }
  if (!res.ok) {
    if (res.status === 409 && body?.error) throw new Error(body.error)
    throw new Error(`Error al ${action} backup (${res.status})${body?.error ? ': ' + body.error : ''}`)
  }
  return body
}

export async function pushBackup(config = loadSyncConfig()) {
  const base = (config.url || '').replace(/\/$/, '')
  if (!base) throw new Error('Falta la URL del servidor')
  const payload = buildBackupPayload()
  const res = await fetch(`${base}/api/backup`, {
    method: 'PUT',
    headers: headers(config.token),
    body: JSON.stringify(payload),
  })
  const out = await parseRes(res, 'subir')
  marcarBackupHecho()
  return out
}

export async function pullBackup(config = loadSyncConfig()) {
  const base = (config.url || '').replace(/\/$/, '')
  if (!base) throw new Error('Falta la URL del servidor')
  const res = await fetch(`${base}/api/backup`, { headers: headers(config.token) })
  const payload = await parseRes(res, 'descargar')
  if (payload?.data) {
    validarBackup(payload)
    applyBackupPayload(payload)
  }
  return payload
}

export async function checkServer(config = loadSyncConfig()) {
  const base = (config.url || '').replace(/\/$/, '')
  if (!base) throw new Error('Falta la URL del servidor')
  const res = await fetch(`${base}/health`)
  return parseRes(res, 'conectar con')
}
