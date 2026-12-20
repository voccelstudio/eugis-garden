# El Jardín de Eugenia (Eugi's Garden)

App web (PWA) para el catálogo de plantas, trabajos y accesorios de jardinería, y generación de órdenes de trabajo en PDF.

- **Uso:** tablet/mobile-first, pensada para uso en obra o frente al cliente.
- **Stack:** React + Vite + Tailwind CSS + jsPDF.
- **Hosting:** GitHub Pages (deploy automático desde `main`).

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

## Offline / PWA

La app incluye manifest y service worker (Workbox vía `vite-plugin-pwa`):
- El shell de la app se precachea.
- Las imágenes del catálogo (`/img/`) se cachean al primer uso (Cache First).

> Nota: la primera carga necesita internet para descargar la app y las imágenes que todavía no fueron vistas. Luego funciona offline (probado instalando la PWA).

## Datos

- Los datos de contacto/logo y el borrador de selección se guardan localmente en el navegador (localStorage/IndexedDB según la fase).
- No se guardan datos de clientes en el repositorio.

## Roadmap

La guía de evolución está en `../eugis-garden-spec.md` (carpeta padre de trabajo). El proyecto evoluciona por fases (higiene/PWA → cotización → clientes/historial → autonomía).

