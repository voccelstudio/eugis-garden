# Runbook — El Jardín de Eugenia

## Uso diario

1. Abrir la app instalada (PWA) o `https://voccelstudio.github.io/eugis-garden/`.
2. En **Proyecto** elegir/cargar cliente y ubicación.
3. Seleccionar plantas/trabajos/accesorios.
4. En **Presupuesto / Orden** revisar adicionales y generar PDF.
5. Guardar el PDF y compartir por WhatsApp (el mensaje se arma con la plantilla de Configuración).

## Backup (importante)

Los datos viven en el dispositivo. Hacer backup regularmente:

- **Manual:** Configuración → Backup → **Exportar JSON** (guardar en Drive/WhatsApp/carpeta segura).
- **Sync:** Configuración → URL + token → **Subir a la nube** (tablet) y **Descargar de la nube** (celular), o al revés.

Si aparece conflicto “hay un backup más reciente”: **descargar primero**, revisar, luego subir.

## Restaurar en un dispositivo nuevo

1. Instalar/abrir la app.
2. Configuración → **Importar JSON** (o “Descargar de la nube”).
3. Verificar clientes, historial y precios.

## Precios

- Los precios base del repo pueden ser públicos; los precios reales se cargan en **Configuración → Precios del catálogo**.
- Esos precios quedan guardados localmente y se incluyen en el backup JSON.

## Backend de sync

Ver `server/README.md`. Requisitos: Node 20+, `SYNC_TOKEN`, `CORS_ORIGIN`, disco persistente.

## Incidentes comunes

- **No abre WhatsApp con teléfono:** revisar formato (ej. `0981...` o `+595...`).
- **PDF sin foto:** la URL externa puede fallar por CORS/red; usar “Subir foto desde el dispositivo”.
- **Perdí datos del navegador:** restaurar desde el último backup JSON / sync.
- **Sync falla 401:** token incorrecto. **409:** hay backup más nuevo en servidor.
