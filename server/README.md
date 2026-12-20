# Backend de sincronización — El Jardín de Eugenia

Backend mínimo (Node + Express) para **backup y sincronización entre dispositivos** (tablet/celular). Los datos siguen siendo local-first: el servidor solo guarda el último backup JSON y un historial de versiones.

## Endpoints

- `GET /health` — estado del servicio.
- `GET /api/backup` — descarga el backup actual.
- `PUT /api/backup` — sube/actualiza el backup (`{ schemaVersion, updatedAt, data, device }`).

Si el backup que se quiere subir es **más viejo** que el guardado, responde `409` para no pisar datos nuevos (la app te va a pedir que descargues primero).

## Uso local

```bash
cd server
npm install
SYNC_TOKEN="clave-larga-y-secreta" npm start
```

Variables de entorno:

| Variable | Default | Uso |
|---|---|---|
| `PORT` | `8787` | Puerto HTTP |
| `SYNC_TOKEN` | vacío | TokenBearer. **Configurarlo siempre en producción.** |
| `CORS_ORIGIN` | `*` | Origen permitido, ej. `https://voccelstudio.github.io` |
| `DATA_DIR` | `./server/data` | Carpeta donde se guarda `backup.json` e `history/` |

## Deploy (opciones)

Cualquier host con Node 20+: Render, Railway, Fly.io, o una VM. En Render/Railway:

1. Crear servicio apuntando a esta carpeta (`server/`).
2. Build: `npm install`; Start: `npm start`.
3. Setear `SYNC_TOKEN`, `CORS_ORIGIN=https://voccelstudio.github.io` y un disco persistente en `DATA_DIR`.
4. En la app: **Configuración → Sincronización**, pegás la URL (`https://tu-servidor`) y el token, y usás **Subir backup** / **Descargar backup**.

> El repo es público: **no subir `server/data/` ni `.env`** (ya está en `.gitignore`).

## Seguridad

El token es una clave compartida entre tus dispositivos. No es un login de usuarios; alcanza para un uso familiar. Para algo multi-usuario real habría que pasar a Supabase/Auth (fase 5 del spec).
