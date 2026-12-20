import express from 'express'
import cors from 'cors'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import crypto from 'node:crypto'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data')
const DATA_FILE = path.join(DATA_DIR, 'backup.json')
const HISTORY_DIR = path.join(DATA_DIR, 'history')
const PORT = Number(process.env.PORT || 8787)
const TOKEN = process.env.SYNC_TOKEN || ''
const ALLOWED_ORIGIN = process.env.CORS_ORIGIN || '*'

const app = express()
app.disable('x-powered-by')
app.use(
  cors({
    origin: ALLOWED_ORIGIN,
    methods: ['GET', 'PUT', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
)
app.use(express.json({ limit: '10mb' }))

function requireAuth(req, res, next) {
  if (!TOKEN) return next() // modo local/dev; en producción setear SYNC_TOKEN
  const auth = req.headers.authorization || ''
  const ok = auth === `Bearer ${TOKEN}`
  if (!ok) return res.status(401).json({ error: 'No autorizado' })
  next()
}

async function ensureDataDirs() {
  await fs.mkdir(DATA_DIR, { recursive: true })
  await fs.mkdir(HISTORY_DIR, { recursive: true })
}

async function readBackup() {
  await ensureDataDirs()
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8')
    return JSON.parse(raw)
  } catch (err) {
    if (err?.code === 'ENOENT') {
      const initial = { schemaVersion: 1, updatedAt: null, data: null }
      await fs.writeFile(DATA_FILE, JSON.stringify(initial, null, 2))
      return initial
    }
    throw err
  }
}

function validPayload(body) {
  return (
    body &&
    typeof body === 'object' &&
    !Array.isArray(body) &&
    Number(body.schemaVersion) >= 1 &&
    body.data &&
    typeof body.data === 'object' &&
    !Array.isArray(body.data)
  )
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'eugis-garden-server', time: new Date().toISOString() })
})

app.get('/api/backup', requireAuth, async (_req, res) => {
  try {
    res.type('application/json').send(JSON.stringify(await readBackup(), null, 2))
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'No se pudo leer el backup' })
  }
})

app.put('/api/backup', requireAuth, async (req, res) => {
  if (!validPayload(req.body)) {
    return res.status(400).json({ error: 'Formato inválido. Se espera { schemaVersion, updatedAt, data }' })
  }
  try {
    await ensureDataDirs()
    const actual = await readBackup()
    const payload = {
      schemaVersion: Number(req.body.schemaVersion),
      updatedAt: new Date().toISOString(),
      device: req.body.device || null,
      data: req.body.data,
    }

    // Evitar perder datos si otro dispositivo subió algo más reciente.
    const actualTs = actual?.updatedAt ? Date.parse(actual.updatedAt) : 0
    const nuevoTs = req.body.updatedAt ? Date.parse(req.body.updatedAt) : 0
    const esCopiaVieja = actualTs > nuevoTs && JSON.stringify(actual.data) !== JSON.stringify(payload.data)
    if (esCopiaVieja) {
      return res.status(409).json({
        error: 'Ya hay un backup más reciente en el servidor. Descargalo antes de subir.',
        servidor: { updatedAt: actual.updatedAt, device: actual.device },
      })
    }

    if (actual?.data) {
      const histName = `${new Date().toISOString().replace(/[:.]/g, '-')}-${crypto.randomBytes(3).toString('hex')}.json`
      await fs.writeFile(path.join(HISTORY_DIR, histName), JSON.stringify(actual, null, 2))
    }
    await fs.writeFile(DATA_FILE, JSON.stringify(payload, null, 2))
    res.json({ ok: true, updatedAt: payload.updatedAt, huboConflicto: false })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'No se pudo guardar el backup' })
  }
})

app.listen(PORT, () => {
  console.log(`eugis-garden-server escuchando en http://localhost:${PORT}`)
  if (!TOKEN) console.log('ADVERTENCIA: SYNC_TOKEN no configurado (modo abierto). Configuralo en producción.')
})
