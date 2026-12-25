# El Jardín de Eugenia (Eugi's Garden)

App web (PWA) para el catálogo de plantas, trabajos y accesorios de jardinería. Permite armar proyectos, generar **presupuestos PDF** (con precios, uso interno/cliente) y **órdenes de trabajo** (sin precios, para la cuadrilla).

- **Uso:** tablet/mobile-first, uso en obra o frente al cliente.
- **Stack:** React + Vite + Tailwind CSS + jsPDF + PWA (Workbox).
- **Hosting:** GitHub Pages (deploy automático desde `main`).
- **Datos:** local-first en el dispositivo + backup JSON + sync opcional por backend propio.

## Desarrollo

```bash
npm ci
npm run dev
```

## Calidad

```bash
npm run lint
npm run validar:catalogo
npm test
npm run build
```

## Flujo en la app

1. **Proyecto**: cargar cliente, ubicación (Google Maps) y datos de obra (o elegir un cliente guardado).
2. **Plantas / Trabajos / Accesorios**: armar la selección.
3. **Presupuesto / Orden**: agregar líneas adicionales, generar presupuesto PDF (con precios) u orden de trabajo (sin precios), compartir por WhatsApp/PDF.
4. **Historial**: reabrir, duplicar, cambiar estado, generar OT desde presupuesto aceptado.
5. **Configuración**: logo, datos del negocio, IVA/descuento/validez, plantilla WhatsApp, precios manuales por ítem, backup/sync.

## Backup y sincronización

- **Exportar/Importar JSON** desde Configuración (recomendado antes de cambiar de dispositivo o limpiar navegador).
- **Sync entre dispositivos**: levantar `server/` (ver `server/README.md`) y configurar URL + token en Configuración.

```bash
cd server
npm install
SYNC_TOKEN="clave-larga" npm start
```

## Offline / PWA

- Shell precacheado + imágenes de catálogo cacheadas al primer uso.
- La primera carga necesita internet; luego funciona offline (instalar la PWA en tablet/celular).
- Fotos de proyectos pueden ser link o imagen local comprimida (guardada en el dispositivo).

## Datos y privacidad

- Los precios manuales, clientes, borradores e historial se guardan en el dispositivo (localStorage). No se commitean al repo.
- El repo es público: no subir `server/data/`, backups ni `.env`.
- `docs/SPEC.md` es la guía de evolución por fases.
