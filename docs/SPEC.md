# 🌿 Eugi's Garden — Blueprint v2

> **De catálogo + orden de trabajo a mini-sistema de cotización y seguimiento**
> Uso particular · Hosteado en GitHub Pages · Negocio de landscaping en Paraguay 🇵🇾
> Repo: <https://github.com/voccelstudio/eugis-garden> · App: <https://voccelstudio.github.io/eugis-garden/>

---

## 📑 Índice

1. [Resumen ejecutivo](#1--resumen-ejecutivo)
2. [Diagnóstico de la v1 (lo que hay hoy)](#2--diagnóstico-de-la-v1-lo-que-hay-hoy)
3. [Visión y principios de la v2](#3--visión-y-principios-de-la-v2)
4. [Contexto Paraguay](#4--contexto-paraguay)
5. [Módulos: de v1 a v2](#5--módulos-de-v1-a-v2)
6. [Modelo de datos](#6--modelo-de-datos)
7. [Arquitectura técnica](#7--arquitectura-técnica)
8. [Lógica de negocio (con código)](#8--lógica-de-negocio-con-código)
9. [PWA real y offline](#9--pwa-real-y-offline)
10. [CI/CD y hosting](#10--cicd-y-hosting)
11. [Seguridad, privacidad y backups](#11--seguridad-privacidad-y-backups)
12. [Testing y calidad](#12--testing-y-calidad)
13. [Roadmap por fases](#13--roadmap-por-fases)
14. [Prompts para Claude Code](#14--prompts-para-claude-code)
15. [Riesgos y decisiones abiertas](#15--riesgos-y-decisiones-abiertas)

---

## 1. 🎯 Resumen ejecutivo

**Qué es hoy:** una SPA para tablet (React 19 + Vite + Tailwind 4 + jsPDF) con un **catálogo de 124 plantas paraguayas**, 12 trabajos de paisajismo y 19 accesorios. Se arma una selección, se agregan fotos y observaciones, y se genera un **PDF de "Orden de trabajo"**. Todo vive en el navegador, sin backend.

**Qué le falta para ser una herramienta de negocio:**

| # | Brecha | Impacto |
|---|---|---|
| 1 | Los **precios existen en los datos pero no se usan** (ni en pantalla ni en el PDF) | No se puede cotizar |
| 2 | El PDF **no tiene datos del cliente** | No sirve como documento para entregar |
| 3 | La selección **se pierde al recargar** y no hay historial | Se pierde trabajo y no hay registro |
| 4 | Se promete "100 % offline" pero **no hay service worker ni manifest** | No es instalable ni garantiza offline |
| 5 | Cambiar un precio exige **editar código y redeployar** | Fricción diaria |

**Estrategia v2:** **evolucionar, no reescribir.** Se conserva todo lo que funciona (UX táctil, catálogo, stack, deploy) y se agrega en capas: higiene técnica → cotización real → clientes e historial → catálogo editable y fotos locales → operación (agenda, cobros).

> ✅ Verificado con tests: los snippets de `dinero`, `telefono` y `calcularTotales` de la [sección 8](#8--lógica-de-negocio-con-código) y el script de validación del catálogo se ejecutaron contra tus datos reales. El resto del código son bocetos de referencia.

---

## 2. 🔍 Diagnóstico de la v1 (lo que hay hoy)

### 2.1 Qué revisé (y qué no)

| ✅ Revisado | ⚠️ No pude verificar |
|---|---|
| `package.json`, `vite.config.js`, `index.html`, `README.md`, `.gitignore` | Historial de git (secretos / datos personales viejos) |
| `.github/workflows/deploy.yml` | La UI renderizada (es una SPA; solo vi el HTML shell publicado) |
| `src/App.jsx`, `src/store.js`, `src/pdf/ordenPDF.js` | Si **todos** los archivos de `public/img/` existen (solo comprobé `lapacho.jpg`) |
| `OrderView`, `SettingsView` (parcial), `PlantCard`, `ItemList`, `ShoppingList`, `FiltersBar` (grep) | Comportamiento real en la tablet (rendimiento, offline) |
| Catálogos `plants.js`, `trabajos.js`, `accesorios.js` (analizados con script) | |

### 2.2 Stack actual

```
React 19 · Vite 8 · Tailwind CSS 4 (@tailwindcss/vite) · jsPDF 4 · oxlint
JavaScript (.jsx) · sin TypeScript · sin tests · sin router · sin backend
Deploy: GitHub Actions → GitHub Pages (Node 20, base path vía configure-pages)
```

### 2.3 Arquitectura actual

```mermaid
flowchart TB
    subgraph Datos["📦 Catálogo (hardcodeado en JS)"]
        P["plants.js<br/>124 plantas"]
        T["trabajos.js<br/>12 trabajos"]
        A["accesorios.js<br/>19 accesorios"]
    end

    APP["App.jsx<br/>(todo el estado en useState)"]
    P --> APP
    T --> APP
    A --> APP

    APP --> FB["FiltersBar"]
    APP --> PC["PlantCard / ItemList"]
    APP --> SL["ShoppingList<br/>(panel lateral)"]
    APP --> OV["OrderView<br/>(Orden de trabajo)"]
    APP --> SV["SettingsView"]

    OV --> PDF["pdf/ordenPDF.js<br/>(jsPDF)"]
    SV --> ST["store.js"]
    ST --> LS[("localStorage<br/>eugi_contacto · eugi_logo<br/>eugi_dark · eugi_orden_counter")]
    OV -. "foto por URL (Imgur)" .-> NET["🌐 Internet"]

    style LS fill:#fff3cd,stroke:#d4a017
    style NET fill:#f8d7da,stroke:#c0392b
```

> 💡 La selección actual (`list`, `fotos`, `observaciones` en `App.jsx`) **no pasa por `store.js`**: vive solo en memoria.

### 2.4 Fortalezas (conservar)

- ✅ **UX pensada para tablet:** botones táctiles grandes, `select-none`, filtros que se ocultan al scrollear, dark mode, stepper `+/−` para unidades y **input numérico para medidas** (`m²`, `m³`, `ml`) vía `isEditable()`.
- ✅ **Catálogo rico y local:** 124 plantas con luz, riego, tamaño, mantenimiento, `petFriendly`, `kidsFriendly`, nombre científico y descripción. Sin IDs duplicados (verificado).
- ✅ **Deploy automático** ya funcionando con GitHub Actions + Pages.
- ✅ **Stack moderno y liviano**, sin dependencias de más.
- ✅ **Configuración del negocio** (contacto + logo) con persistencia.

### 2.5 Hallazgos

| ID | Sev. | Hallazgo | Evidencia |
|---|---|---|---|
| **H1** | 🔴 Alta | **`precio` no se usa.** Las 124 plantas tienen precio (Gs. 7.000 – 480.000) pero ni la UI ni el PDF lo muestran. Los 31 trabajos/accesorios **ni siquiera tienen el campo**. | `plants.js`; `grep precio` en `components/` y `App.jsx` sin resultados |
| **H2** | 🔴 Alta | El PDF es solo una **orden de trabajo** (Artículo / Cant. / Observaciones): **sin precios, sin totales y sin datos del cliente**. Solo imprime el contacto del negocio. | `pdf/ordenPDF.js` |
| **H3** | 🔴 Alta | **Se pierde todo al recargar o cerrar la pestaña.** La selección vive en `useState`. No hay historial de órdenes ni de clientes. | `App.jsx` |
| **H4** | 🟠 Media | README dice **"100 % offline"**, pero **no encontré** service worker, `manifest` ni `vite-plugin-pwa`. Solo hay metas `apple-mobile-web-app-capable`. No es una PWA instalable. | `package.json`, `public/`, `index.html` |
| **H5** | 🟠 Media | **Fotos por link externo (Imgur).** Requiere internet, los links pueden morir, y en el PDF `urlToDataUrl()` **falla en silencio** (devuelve `null`) si hay CORS o red caída. | `OrderView.jsx`, `ordenPDF.js` |
| **H6** | 🟠 Media | **Numeración por dispositivo** (`eugi_orden_counter` en localStorage, formato `AAAAMMDD-NNN`): se repite entre tablets y se reinicia si se limpian datos. | `ordenPDF.js` |
| **H7** | 🟠 Media | **Catálogo hardcodeado**: cambiar un precio o desactivar una planta = editar código + deploy. | `src/data/*.js` |
| **H8** | 🟠 Media | **Logo guardado como dataURL en localStorage** (cuota ~5 MB). No vi redimensionado en `SettingsView`; un logo pesado puede romper el guardado. | `store.js`, `SettingsView.jsx` |
| **H9** | 🟡 Baja | **Calidad de datos:** 21 plantas con `imagen: ''`; un id y archivo con carácter no ASCII (`yvyra-pytã` → `img/yvyra-pytã.jpg`), riesgoso en URLs y sistemas de archivos. | `plants.js` |
| **H10** | 🟡 Baja | **Sin tests ni TypeScript**, solo `oxlint`. El workflow **no corre lint** antes de publicar. | `package.json`, `deploy.yml` |
| **H11** | 🟡 Baja | `maximum-scale=1.0, user-scalable=no` **bloquea el zoom** (accesibilidad). | `index.html` |
| **H12** | 🟡 Baja | **Node 20** en el workflow: llegó a fin de vida en abril de 2026. | `deploy.yml` |
| **H13** | 🟡 Baja | Nombres inconsistentes: `jardinera-app` (package), `eugis-garden` (repo), "Eugí's Garden" (README), "El Jardín de Eugenia" (UI). | varios |
| **H14** | 🟡 Baja | Helper `fmt()` **duplicado** en `medidas.js`, `ordenPDF.js` e `ItemList.jsx`. | varios |
| **H15** | 🔵 Info | **Los precios están en un repo/URL públicos.** Si el repo es público, cualquiera ve tus precios de venta en `plants.js`. | `plants.js` |

### 2.6 Mapa v1 → v2

| Concepto v1 | Qué pasa en v2 |
|---|---|
| `plants.js` / `trabajos.js` / `accesorios.js` | **Se mantienen como catálogo BASE**; precios y activación se editan en la app como *overrides* locales |
| `list` / `fotos` / `observaciones` en `useState` | Se unifican en un **Documento** (borrador) persistido |
| "Orden de trabajo" (PDF) | Se mantiene, **sin precios** (para la cuadrilla) |
| — | **Presupuesto** (PDF para el cliente, con precios y totales) |
| `store.js` (localStorage) | Pasa a **Dexie/IndexedDB**; se migra `eugi_contacto` y `eugi_logo` |
| Foto por URL de Imgur | Foto **local comprimida** (con URL como alternativa) |
| Contador `AAAAMMDD-NNN` | Numeración `P-2026-0001` / `OT-2026-0001` en transacción |

---

## 3. 🧭 Visión y principios de la v2

| Principio | En la práctica |
|---|---|
| **Evolución, no reescritura** | Cada fase deja la app usable y desplegada. Nunca "big bang". |
| **Tablet/mobile-first** | Se usa en obra o frente al cliente. Táctil, pocos pasos, textos legibles al sol. |
| **Offline-first de verdad** | Service worker + IndexedDB. Si no hay red, todo sigue andando. |
| **Dos documentos, dos audiencias** | *Presupuesto* → cliente (con precios). *Orden de trabajo* → cuadrilla (sin precios). |
| **Guaraníes enteros** | Sin decimales; formato `Gs. 1.250.000`. |
| **WhatsApp como canal** | La app prepara el PDF y el mensaje; no intenta reemplazar el chat. |
| **Datos propios y exportables** | Backup JSON en un toque. Sin lock-in. |
| **Simple antes que completo** | Si algo no se usa en 2 semanas, se saca. |

### Fuera de alcance (por ahora)

- ❌ Facturación legal electrónica.
- ❌ Multiempresa / SaaS.
- ❌ Portal con login para clientes.
- ❌ App nativa en stores.

---

## 4. 🇵🇾 Contexto Paraguay

### Moneda e impuestos

- **Guaraní (PYG): enteros, siempre.** Formato `Gs. 1.250.000`. En PDF usar el texto **"Gs."**, no el símbolo `₲` (las fuentes estándar de jsPDF no lo renderizan).
- **IVA general 10 %** (hay 5 % y exentos según el caso). En la app es **informativo y configurable** (precios con IVA incluido o discriminado).
- **La app NO emite facturas legales.** Emite *presupuestos* y *órdenes de trabajo* internos. La facturación legal (timbrado / esquema electrónico de la SET) se hace por fuera; la app solo guarda un campo opcional `nroFacturaExterna`.
- ✅ **Validá con tu contador** el tratamiento del IVA y cualquier régimen aplicable antes de automatizar algo fiscal.
- Insumos importados (riego, iluminación, fertilizantes) suelen cotizarse en USD → campo opcional `cotizacionUSD` por documento para congelar el cambio.

### Clientes

- Identificación: **C.I.** o **RUC** (ej. `80012345-6`), ambos opcionales.
- Teléfono `+595 9XX XXX XXX`; para WhatsApp se normaliza a `5959XXXXXXXX`.
- Dirección: guardar **link de Google Maps** + **referencia libre** ("portón negro, frente a la escuela"). Las direcciones formales son poco confiables.

### Zonas (catálogo editable)

Asunción · San Lorenzo · Luque · Lambaré · Fernando de la Mora · Ñemby · Villa Elisa · Mariano Roque Alonso · Limpio · Areguá · Capiatá

### Clima

- Subtropical húmedo: verano caluroso y lluvioso (oct–mar), invierno templado con frentes fríos (jun–ago).
- Lluvias = **reprogramaciones frecuentes** → la agenda (fase 4) necesita "mover por lluvia" en 2 toques.
- La época de plantación y los picos de trabajo siguen la estación → útil para ofertas estacionales.

### Idioma y nombres

- UI en español paraguayo/rioplatense (voseo OK).
- Nombres comunes + **nombre guaraní** cuando aplica (campo opcional `nombreGuarani`).
- ⚠️ **PDF y guaraní:** las fuentes estándar de jsPDF cubren Latin-1. Caracteres guaraníes como `ỹ`, `ĩ`, `g̃` **pueden no renderizar**. Si se agrega `nombreGuarani`, embeber una fuente TTF (p. ej. Noto Sans / Roboto) con `doc.addFileToVFS` + `doc.addFont`.

---

## 5. 🧩 Módulos: de v1 a v2

Leyenda: ✅ existe · 🔧 existe pero hay que corregir/ampliar · 🆕 nuevo

| # | Módulo | Estado | Descripción v2 |
|---|---|---|---|
| 5.1 | Catálogo (plantas, trabajos, accesorios) | ✅🔧 | Mantener filtros y tarjetas; agregar **precio visible**, activar/desactivar, ítems propios |
| 5.2 | Selección / carrito | ✅🔧 | Persistir como **borrador** y no perderlo al recargar |
| 5.3 | Orden de trabajo (PDF) | ✅🔧 | Mantener **sin precios**; agregar cliente, fecha de ejecución y dirección |
| 5.4 | **Presupuesto (PDF)** | 🆕 | Precios, subtotales, descuento, IVA informativo, validez, notas |
| 5.5 | **Clientes** | 🆕 | Alta en < 30 s, historial de documentos, botones 📞 💬 🗺️ |
| 5.6 | **Historial de documentos** | 🆕 | Lista, buscar, duplicar, estados (borrador → enviado → aceptado/rechazado) |
| 5.7 | Configuración del negocio | ✅🔧 | Agregar IVA, validez, plantillas de mensaje, numeración; logo **redimensionado** |
| 5.8 | **Compartir por WhatsApp** | 🆕 | Enviar el PDF con *Web Share API* y/o texto con `wa.me` |
| 5.9 | Fotos | ✅🔧 | De "link de Imgur" a **foto local comprimida** (el link queda como opción) |
| 5.10 | **Backup / restauración** | 🆕 | Export/import JSON validado |
| 5.11 | **Catálogo editable** | 🆕 | Editar precio/estado en la app sin redeploy |
| 5.12 | *Agenda y trabajos* | 🆕 fase 4 | Programar, reprogramar por lluvia, ruta por zona |
| 5.13 | *Cobros y gastos* | 🆕 fase 4 | Pagos parciales, saldo, gastos por trabajo, margen |
| 5.14 | *Mantenimiento recurrente* | 🆕 fase 4 | Contratos quincenales/mensuales con visitas automáticas |
| 5.15 | *Reportes* | 🆕 fase 4 | Ingresos, conversión de presupuestos, rentabilidad |

### Historias de usuario prioritarias

- **US-01** Armar un presupuesto con precios y total **mientras estoy con el cliente**, en la tablet.
- **US-02** Si se cierra la app o se recarga, **mi selección sigue ahí**.
- **US-03** Entregar un PDF con **logo, datos del cliente, precios y total**.
- **US-04** Mandar ese PDF por **WhatsApp** con un toque.
- **US-05** Entregar a la cuadrilla una **orden de trabajo sin precios**.
- **US-06** **Cambiar un precio** desde la app, sin tocar código.
- **US-07** Volver a ver **qué le coticé a un cliente** y duplicarlo.
- **US-08** Que funcione **sin internet** y se pueda **instalar** como app.
- **US-09** Hacer un **backup** y restaurarlo en otra tablet.

---

## 6. 🗃️ Modelo de datos

### 6.1 Ítem de catálogo (evolución de lo que ya tenés)

**Hoy (planta):**

```js
{ id, nombre, cientifico, categoria, luz, riego, tamano,
  petFriendly, kidsFriendly, mantenimiento, precio, imagen, descripcion }
```

**Hoy (trabajo / accesorio):** `{ id, nombre, unidad, icono, descripcion }` (accesorio suma `detalle`). **Sin `precio`.**

**v2 — campos nuevos (todos opcionales, retrocompatibles):**

| Campo | Aplica a | Para qué |
|---|---|---|
| `precio` (entero Gs. o `null`) | **todos** | Trabajos y accesorios nacen con `null` = "a definir" |
| `unidad` | plantas también (`u` por defecto) | Que todos los ítems cotizan igual |
| `costo` | todos (opcional) | Calcular margen (fase 4) |
| `activo` (bool, default `true`) | todos | Ocultar sin borrar |
| `nombreGuarani` | plantas | Nombre local |
| `tipo` | todos | `'planta' \| 'trabajo' \| 'accesorio'` (hoy se agrega en `App.jsx` al armar `catalogo`) |

> **Decisión abierta D1:** el `precio` de las plantas, ¿es **planta puesta/plantada** o **solo el ejemplar de vivero**? Define si el presupuesto suma "Plantación" aparte (ver [sección 15](#15--riesgos-y-decisiones-abiertas)).

### 6.2 Catálogo base + overrides (para editar precios sin redeploy)

```
Catálogo BASE (código, versionado en git)   ──┐
                                              ├──►  Catálogo EFECTIVO (lo que ve la app)
Overrides LOCALES (IndexedDB, por id)       ──┘
   · cambios de precio / activo
   · ítems propios (custom)
```

- Un deploy nuevo del catálogo base **no pisa** tus precios editados (los overrides van por `id`).
- Los overrides se incluyen en el backup JSON.
- Si el repo es público, **los precios reales viven en los overrides**, no en `plants.js` (ver H15).

### 6.3 Diagrama entidad-relación

```mermaid
erDiagram
    CLIENTE ||--o{ DOCUMENTO : "recibe"
    DOCUMENTO ||--|{ DOCUMENTO_ITEM : "contiene"
    DOCUMENTO_ITEM }o--o| FOTO : "tiene"
    DOCUMENTO |o--o| DOCUMENTO : "orden deriva de presupuesto"
    OVERRIDE_CATALOGO }o--|| ITEM_CATALOGO_BASE : "modifica por id"
    CONTADOR ||--o{ DOCUMENTO : "numera"

    CLIENTE {
        string id PK
        string nombre
        string telefono
        string ciRuc
        string zona
        string mapsUrl
        string referencia
        string notas
        datetime creadoEn
        datetime actualizadoEn
    }
    DOCUMENTO {
        string id PK
        string tipo "presupuesto | orden"
        string numero "P-2026-0001"
        string clienteId FK
        string origenId FK "presupuesto que originó la orden"
        string estado
        int descuentoPct
        boolean ivaIncluido
        int cotizacionUSD
        date validoHasta
        string notas
        datetime creadoEn
        datetime actualizadoEn
    }
    DOCUMENTO_ITEM {
        string id PK
        string documentoId FK
        string itemId "id del catálogo"
        string tipoItem
        string nombre "snapshot"
        string unidad "snapshot"
        number cantidad
        int precioUnit "snapshot"
        string observacion
        string fotoId FK
        boolean opcional
        boolean aceptado
    }
    FOTO {
        string id PK
        blob data
        string url "alternativa externa"
        datetime creadoEn
    }
    OVERRIDE_CATALOGO {
        string id PK "= id del ítem base"
        json cambios "precio, activo..."
        boolean custom
        json item "si es ítem propio"
    }
    ITEM_CATALOGO_BASE {
        string id PK
        string nombre
    }
    CONTADOR {
        string clave PK "P-2026"
        int valor
    }
```

### 6.4 Reglas de modelado

1. **Dinero = enteros** (Gs.). Nunca `float`.
2. **Snapshot en cada ítem del documento:** nombre, unidad y `precioUnit` se **copian** al agregarlos. Cambiar el catálogo **no altera** presupuestos ya emitidos.
3. **IDs de catálogo:** solo `[a-z0-9-]` (ASCII). Corregir `yvyra-pytã` → `yvyra-pyta`.
4. **IDs de documentos/clientes:** UUID/ULID generado en el cliente (sirve si más adelante hay sync).
5. **Soft delete** (`eliminadoEn`) para clientes y documentos.
6. **Fechas:** guardar ISO UTC, mostrar en `America/Asuncion`.
7. **Cantidades decimales** solo para unidades de medida (`m²`, `m³`, `ml`); resto, enteras.

### 6.5 Schema Dexie (IndexedDB)

```js
// src/data/db.js
import Dexie from 'dexie'

export const db = new Dexie('eugis-garden')

db.version(1).stores({
  clientes: 'id, nombre, telefono, actualizadoEn',
  documentos: 'id, numero, tipo, estado, clienteId, actualizadoEn',
  items: 'id, documentoId',            // DOCUMENTO_ITEM
  fotos: 'id',
  overrides: 'id',                     // catálogo
  contadores: 'clave',
  ajustes: 'clave',                    // negocio, logo, plantillas, dark…
})
```

> Migrar de localStorage: en el primer arranque, leer `eugi_contacto` y `eugi_logo`, guardarlos en `ajustes`, y **recién entonces** borrarlos. Mantener `eugi_dark` en localStorage (es una preferencia trivial).

---

## 7. 🏗️ Arquitectura técnica

### 7.1 Stack: qué se mantiene y qué se agrega

| Capa | Hoy | v2 | Nota |
|---|---|---|---|
| UI | React 19 + Tailwind 4 | **igual** | |
| Build | Vite 8 | **igual** | |
| PDF | jsPDF | **igual** + `import()` dinámico | Reduce el JS inicial |
| Lint | oxlint | **igual** + Prettier | |
| Lenguaje | JS (`.jsx`) | **TypeScript gradual** | Código nuevo en `.ts/.tsx` con `allowJs`; migrar al tocar |
| Persistencia | localStorage | **Dexie (IndexedDB)** | Borradores, clientes, documentos, fotos |
| Validación | — | **Zod** (en `domain/` y backup) | |
| PWA | — | **vite-plugin-pwa** | Verificar compatibilidad con Vite 8 (peerDependencies) al instalar |
| Tests | — | **Vitest** (+ Playwright opcional) | |
| Rutas | estado `tab` + modales | **igual** al inicio; React Router (`HashRouter`) si crece | No es urgente |
| Sync | — | **Opcional, fase 5** | Supabase u otro; solo si hay 2+ dispositivos |

### 7.2 Hosting: la realidad de "hosteado en GitHub"

GitHub Pages sirve **archivos estáticos**: código sí, base de datos no. Por eso:

| Opción | Datos viven en… | Cuándo |
|---|---|---|
| **A. Local-first (recomendada)** | IndexedDB de la tablet + backup JSON | Fases 0–4 |
| B. Local-first + sync (Supabase) | Tablet + Postgres | Fase 5, si usan 2+ dispositivos |
| C. JSON de datos en el repo | git | ❌ **Descartada** (expone datos de clientes) |

### 7.3 Arquitectura objetivo

```mermaid
flowchart TB
    subgraph PWA["📱 PWA en la tablet"]
        UI["UI React + Tailwind<br/>components/"]
        FEAT["features/<br/>hooks y casos de uso"]
        DOM["domain/ (puro)<br/>dinero · totales · teléfono · numeración"]
        CAT["Catálogo efectivo<br/>BASE + overrides"]
        DB[("IndexedDB · Dexie<br/>clientes · documentos · fotos<br/>overrides · ajustes")]
        SW["Service Worker<br/>precache + cache de imágenes"]
        PDF["lib/pdf/<br/>presupuestoPDF · ordenPDF"]
        UI --> FEAT --> DOM
        FEAT --> DB
        FEAT --> CAT
        CAT --> DB
        FEAT --> PDF
        SW -. cachea .-> UI
    end

    BASE["src/data/*.js<br/>catálogo base"] --> CAT
    PDF -->|Web Share API| WA["💬 WhatsApp / otras apps"]
    UI -->|deep link wa.me| WA
    UI -->|enlace| MAPS["🗺️ Google Maps"]

    subgraph GH["🐙 GitHub"]
        REPO["Repositorio"] --> ACT["Actions:<br/>lint · validar catálogo · tests · build"] --> PAGES["GitHub Pages"]
    end
    PAGES --> PWA
```

**Regla de dependencias:** `components → features → domain`. `domain/` **no importa** React ni Dexie (100 % testeable). La UI nunca llama a Dexie directo.

### 7.4 Estructura de carpetas objetivo

Lo existente se conserva; **🆕** marca lo nuevo.

```
eugis-garden/
├── .github/workflows/
│   ├── deploy.yml                 # 🔧 + lint, validar catálogo, tests, Node 22
│   └── ci.yml                     # 🆕 (opcional) checks en PRs
├── docs/                          # 🆕
│   ├── SPEC.md                    # este documento
│   ├── adr/                       # decisiones de arquitectura
│   └── runbook.md                 # backup / restauración / qué hacer si falla
├── public/
│   ├── img/                       # fotos del catálogo (ASCII, WebP ≤ 800 px)
│   ├── icons/                     # 🆕 192, 512, maskable
│   └── favicon.svg
├── scripts/
│   └── validar-catalogo.mjs       # 🆕 (sección 12.3)
├── src/
│   ├── App.jsx                    # 🔧 se reduce a layout + vistas
│   ├── components/                # ✅ existentes (FiltersBar, PlantCard, ItemList, …)
│   │   └── comunes/               # 🆕 MontoInput, TelefonoInput, FotoCapture
│   ├── data/
│   │   ├── plants.js trabajos.js accesorios.js   # ✅ catálogo BASE
│   │   ├── medidas.js             # ✅ isEditable, fmt
│   │   └── db.js                  # 🆕 Dexie
│   ├── domain/                    # 🆕 lógica pura (.ts)
│   │   ├── dinero.ts  telefono.ts  totales.ts  numeracion.ts  schemas.ts
│   ├── features/                  # 🆕
│   │   ├── catalogo/   (catalogoEfectivo, overrides)
│   │   ├── documentos/ (borrador, presupuestos, historial)
│   │   ├── clientes/
│   │   ├── ajustes/    (reemplaza store.js)
│   │   └── backup/
│   ├── pdf/
│   │   ├── ordenPDF.js            # ✅🔧 + cliente, sin precios
│   │   └── presupuestoPDF.js      # 🆕
│   ├── lib/                       # 🆕 whatsapp.js, fotos.js, share.js
│   └── store.js                   # ⚠️ se elimina al migrar a Dexie
├── tests/                         # 🆕 (o junto al código: *.test.ts)
├── index.html
├── vite.config.js                 # 🔧 + PWA
└── package.json
```

---

## 8. ⚙️ Lógica de negocio (con código)

> Los snippets de 8.1–8.3 están **probados** (ver tests en 12.2). 8.4–8.7 son bocetos de referencia.

### 8.1 Dinero (Guaraníes)

```ts
// src/domain/dinero.ts
/** 1250000 → "Gs. 1.250.000"  (determinista: no depende del ICU del navegador) */
export const formatGs = (n: number): string =>
  'Gs. ' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

/** "Gs. 1.250.000" | "1250000" → 1250000 */
export const parseGs = (s: string): number =>
  Number(String(s).replace(/[^\d]/g, '')) || 0
```

### 8.2 Teléfono y WhatsApp

```ts
// src/domain/telefono.ts
/** "0981 123 456" | "+595 981 123456" | "981123456" → "595981123456" | null */
export function aWaNumero(raw: string): string | null {
  const d = String(raw).replace(/\D/g, '')
  if (d.startsWith('595')) return d.length === 12 ? d : null
  if (d.startsWith('0') && d.length === 10) return '595' + d.slice(1)
  if (d.length === 9 && d.startsWith('9')) return '595' + d
  return null
}

// src/lib/whatsapp.js
import { aWaNumero } from '../domain/telefono'
export const waLink = (telefono, mensaje) => {
  const n = aWaNumero(telefono)
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(mensaje)}` : null
}
```

### 8.3 Totales del presupuesto

```ts
// src/domain/totales.ts
export interface ItemCalculable {
  cantidad: number
  precioUnit: number
  opcional?: boolean
  aceptado?: boolean
}

export function calcularTotales({
  items, descuentoPct = 0, ivaIncluido = true, ivaPct = 10,
}: { items: ItemCalculable[]; descuentoPct?: number; ivaIncluido?: boolean; ivaPct?: number }) {
  const subtotal = items
    .filter((i) => !i.opcional || i.aceptado)
    .reduce((acc, i) => acc + Math.round(i.cantidad * i.precioUnit), 0)
  const descuento = Math.round((subtotal * descuentoPct) / 100)
  const base = subtotal - descuento
  const iva = ivaIncluido
    ? Math.round(base - base / (1 + ivaPct / 100)) // se "extrae" del total
    : Math.round((base * ivaPct) / 100)            // se suma
  return { subtotal, descuento, iva, total: ivaIncluido ? base : base + iva }
}
```

### 8.4 Persistir el borrador (quick win de la Fase 0, sin Dexie)

Resuelve **H3** en minutos, antes de migrar a IndexedDB:

```js
// src/lib/usePersistentState.js
import { useEffect, useState } from 'react'

export function usePersistentState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? JSON.parse(raw) : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* cuota llena o modo privado: no romper la app */
    }
  }, [key, value])
  return [value, setValue]
}

// En App.jsx (reemplazo directo):
// const [list, setList] = usePersistentState('eugi_borrador_list', {})
// const [observaciones, setObservaciones] = usePersistentState('eugi_borrador_obs', {})
```

> ⚠️ No persistir `fotos` como dataURL en localStorage (cuota). Mientras sean **URLs** de texto, no hay problema.

### 8.5 Catálogo efectivo (base + overrides)

```js
// src/features/catalogo/catalogoEfectivo.js
export function catalogoEfectivo(base, overrides) {
  const porId = new Map(overrides.map((o) => [o.id, o]))
  const items = base.map((it) => {
    const o = porId.get(it.id)
    return o && !o.custom ? { ...it, ...o.cambios } : it
  })
  const propios = overrides.filter((o) => o.custom).map((o) => ({ ...o.item, id: o.id }))
  return [...items, ...propios].filter((it) => it.activo !== false)
}
```

### 8.6 Numeración correlativa

```js
// src/domain/numeracion.js  (usa Dexie, por eso vive en data/ o features/)
export async function siguienteNumero(db, prefijo /* 'P' | 'OT' */) {
  const anio = new Date().getFullYear()
  return db.transaction('rw', db.contadores, async () => {
    const clave = `${prefijo}-${anio}`
    const fila = (await db.contadores.get(clave)) ?? { clave, valor: 0 }
    fila.valor += 1
    await db.contadores.put(fila)
    return `${clave}-${String(fila.valor).padStart(4, '0')}` // P-2026-0001
  })
}
```

### 8.7 Compartir el PDF (Web Share API) con fallback

`wa.me` solo envía **texto**; para adjuntar el PDF se usa la hoja de compartir del sistema (HTTPS + gesto del usuario; Pages cumple).

```js
// src/lib/share.js
export async function compartirPDF(doc /* jsPDF */, nombre, texto) {
  const blob = doc.output('blob')
  const file = new File([blob], nombre, { type: 'application/pdf' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: nombre, text: texto })
      return 'compartido'
    } catch (e) {
      if (e.name === 'AbortError') return 'cancelado'
    }
  }
  doc.save(nombre) // fallback: descarga normal
  return 'descargado'
}
```

### 8.8 Compresión de fotos locales

```js
// src/lib/fotos.js
export async function comprimirFoto(file, maxPx = 1280, calidad = 0.8) {
  const bmp = await createImageBitmap(file)
  const k = Math.min(1, maxPx / Math.max(bmp.width, bmp.height))
  const canvas = new OffscreenCanvas(Math.round(bmp.width * k), Math.round(bmp.height * k))
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height)
  return canvas.convertToBlob({ type: 'image/webp', quality: calidad })
}
```

Usarlo también en **`SettingsView`** para el logo (`maxPx = 400`) → resuelve **H8**. En el PDF, jsPDF necesita JPEG/PNG: convertir el WebP a JPEG con el mismo canvas antes de `addImage` (o usar `image/jpeg` directo).

### 8.9 Presupuesto vs. Orden de trabajo

| | **Presupuesto** | **Orden de trabajo** |
|---|---|---|
| Audiencia | Cliente | Cuadrilla / uso interno |
| Precios y totales | ✅ | ❌ **nunca** |
| Datos del cliente | Nombre, teléfono, propiedad | Nombre, dirección, referencia, mapa |
| Columnas | `#` · Artículo · Cant. · P. unit. · Subtotal | `#` · Artículo · Cant. · Observaciones |
| Extras | Validez, descuento, IVA informativo, notas | Fecha de ejecución, fotos de referencia |
| Numeración | `P-2026-0001` | `OT-2026-0001` |

### 8.10 Plantillas de mensajes (editables en Configuración)

```text
📋 Presupuesto
Hola {{nombre}}! 🌿 Te paso el presupuesto {{numero}}:

{{resumen}}

💰 Total: {{total}}
📅 Válido hasta el {{validoHasta}}

Cualquier consulta me escribís. ¡Gracias!
— {{negocio}}
```

---

## 9. 📲 PWA real y offline

Hoy hay metas de iOS/Android pero **ningún service worker ni manifest** (H4). Plan:

### 9.1 Configuración

```js
// vite.config.js
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'El Jardín de Eugenia',
        short_name: "Eugi's Garden",
        lang: 'es-PY',
        start_url: './',
        scope: './',
        display: 'standalone',
        theme_color: '#047857',
        background_color: '#fdeef5',
        icons: [
          { src: 'icons/192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Código y estilos: precache. Imágenes del catálogo: cache al primer uso.
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/img/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'catalogo-img',
              expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
    }),
  ],
  base: './', // el workflow además pasa --base con configure-pages
})
```

### 9.2 Checklist

- [ ] Generar íconos **192 / 512 / maskable** desde `favicon.svg` (p. ej. `@vite-pwa/assets-generator`).
- [ ] **Imágenes del catálogo:** convertir a **WebP ≤ 800 px**, nombres ASCII. 124 JPG pesados en *precache* harían lenta la primera carga; por eso van en `CacheFirst` (se guardan a medida que se ven).
- [ ] **`jsPDF` con import dinámico** (`const { jsPDF } = await import('jspdf')` dentro de `generate…PDF`) para sacarlo del bundle inicial.
- [ ] Quitar `maximum-scale=1.0, user-scalable=no` del viewport (H11). El control táctil ya lo cubre `touch-action: manipulation` en `index.css`.
- [ ] Pedir almacenamiento persistente al arrancar: `navigator.storage?.persist?.()`. Evita que Android borre IndexedDB bajo presión de espacio.
- [ ] Aviso de **"hay una versión nueva"** con `registerType: 'prompt'` si `autoUpdate` resulta intrusivo en medio de un presupuesto.
- [ ] **Probar en la tablet real:** instalar, activar modo avión, abrir y generar un PDF.

---

## 10. 🚀 CI/CD y hosting

### 10.1 Lo que ya funciona (conservar)

`deploy.yml` hace *checkout → setup-node → configure-pages → npm ci → build con `--base` → upload artifact → deploy-pages*. Está bien armado.

### 10.2 Mejoras concretas

```yaml
# .github/workflows/deploy.yml — solo los pasos que cambian
      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 22                # antes: 20 (fin de vida)
          cache: npm
          cache-dependency-path: package-lock.json

      - name: Install dependencies
        run: npm ci

      - name: Lint                         # 🆕
        run: npm run lint

      - name: Validar catálogo             # 🆕
        run: npm run validar:catalogo

      - name: Tests                        # 🆕 (cuando existan)
        run: npm test -- --run

      - name: Build
        run: npm run build -- --base=${{ steps.pages.outputs.base_path }}
```

```jsonc
// package.json — scripts a agregar
{
  "scripts": {
    "validar:catalogo": "node scripts/validar-catalogo.mjs",
    "test": "vitest",
    "format": "prettier --write ."
  }
}
```

### 10.3 Flujo de trabajo

- `main` = producción (deploy automático). Trabajar en ramas `feat/*` y `fix/*` con PR; **el deploy no debería ocurrir si lint/tests fallan**.
- **Conventional Commits** (`feat:`, `fix:`, `chore:`).
- Tags de versión (`v2.0.0`) y un `CHANGELOG.md` corto.
- **Dependabot** semanal (`.github/dependabot.yml`).

### 10.4 ⚠️ Repo público vs. privado

| | Público | Privado |
|---|---|---|
| GitHub Pages | ✅ Gratis | ⚠️ Requiere plan de pago |
| Quién ve el código y **los precios de `plants.js`** | Cualquiera | Solo vos |
| Quién abre la **app publicada** | Cualquiera con el link | Cualquiera con el link (Pages es público igual) |

**Recomendación:** repo público está bien si **no hay datos de clientes ni secretos** (por diseño, los datos viven en la tablet). Para que los **precios de venta no queden en el código público**, que los valores reales vivan en los *overrides* locales. Si preferís código privado sin pagar, **Cloudflare Pages** o **Netlify** sirven repos privados en plan gratuito con el mismo build.

---

## 11. 🔐 Seguridad, privacidad y backups

### 11.1 Qué hay que proteger

Los datos de clientes (nombre, teléfono, dirección, fotos de sus casas) y los **precios y márgenes** del negocio.

### 11.2 Checklist

- [ ] **Cero datos reales en git.** `.gitignore`: `*.backup.json`, `/exports`, `.env*` (salvo `.env.example`). El `.gitignore` actual **no** los incluye todavía.
- [ ] Activar **secret scanning** y **push protection** en el repo.
- [ ] **Auditar el historial** de git (nunca lo revisé): `git log -p | grep -iE "api[_-]?key|secret|token|password|595|09[0-9]{8}"`.
- [ ] Renderizar texto de usuario **siempre como texto** (React ya escapa; evitar `dangerouslySetInnerHTML`).
- [ ] Validar con **Zod** todo lo que entra por importación de backup.
- [ ] Si algún día hay sync: **RLS activada en todas las tablas**, registro público deshabilitado, bucket de fotos privado.
- [ ] **Consentimiento** para usar fotos de clientes en redes: campo `publicable` por documento.
- [ ] *(Opcional)* PIN de bloqueo de la app si la tablet se comparte.

### 11.3 Backups — la parte que más importa

> En local-first, **sin backup, una tablet perdida = negocio perdido.**

| Nivel | Mecanismo | Frecuencia |
|---|---|---|
| 1 | **Exportar JSON** completo (clientes, documentos, overrides, ajustes) | Recordatorio semanal en la app |
| 2 | **Compartir** el archivo por la hoja de compartir (Drive / WhatsApp a uno mismo) | Al exportar |
| 3 | Export **CSV** de documentos para el contador | Mensual |
| 4 | Sync con servidor | Fase 5, opcional |

**Requisitos de `features/backup`:**

- Incluir `schemaVersion` para poder migrar backups viejos.
- **Importar con validación Zod**: si el archivo es inválido, **no tocar** la base actual.
- Modos **fusionar** y **reemplazar**.
- Fotos: backup aparte (ZIP) por tamaño.
- **Runbook** (`docs/runbook.md`): cómo restaurar en una tablet nueva, cómo reinstalar la PWA, qué hacer si falla un deploy (revertir al último commit verde).

---

## 12. ✅ Testing y calidad

### 12.1 Pirámide

| Nivel | Herramienta | Qué cubre | Meta |
|---|---|---|---|
| Datos | `scripts/validar-catalogo.mjs` | Ids únicos, enums, precios, imágenes existentes | **0 errores** para publicar |
| Unitario | **Vitest** | `domain/` completo | ≥ 90 % en `domain/` |
| Componentes | Testing Library | Selección, totales en pantalla | Flujos principales |
| E2E *(opcional)* | Playwright | Armar presupuesto → PDF → modo offline | 3–5 escenarios |
| PWA | Lighthouse | Instalable + offline | Score PWA OK |

### 12.2 Tests de dominio (los que ya corrí)

```js
// src/domain/dominio.test.js  (Vitest)
import { describe, it, expect } from 'vitest'
import { formatGs, parseGs } from './dinero'
import { aWaNumero } from './telefono'
import { calcularTotales } from './totales'

describe('dinero', () => {
  it('formatea guaraníes', () => {
    expect(formatGs(1250000)).toBe('Gs. 1.250.000')
    expect(formatGs(7000)).toBe('Gs. 7.000')
    expect(formatGs(0)).toBe('Gs. 0')
  })
  it('parsea', () => expect(parseGs('Gs. 1.250.000')).toBe(1250000))
})

describe('teléfono', () => {
  it.each(['0981 123 456', '+595 981 123456', '981123456', '(0981) 123-456'])(
    'normaliza %s', (t) => expect(aWaNumero(t)).toBe('595981123456'),
  )
  it('rechaza inválidos', () => expect(aWaNumero('123')).toBeNull())
})

describe('totales', () => {
  it('IVA incluido', () =>
    expect(calcularTotales({ items: [{ cantidad: 2, precioUnit: 55000 }] }))
      .toEqual({ subtotal: 110000, descuento: 0, iva: 10000, total: 110000 }))

  it('IVA discriminado', () =>
    expect(calcularTotales({ items: [{ cantidad: 2, precioUnit: 50000 }], ivaIncluido: false }))
      .toEqual({ subtotal: 100000, descuento: 0, iva: 10000, total: 110000 }))

  it('descuento y opcional rechazado', () =>
    expect(calcularTotales({
      items: [
        { cantidad: 1, precioUnit: 100000 },
        { cantidad: 1, precioUnit: 50000, opcional: true, aceptado: false },
      ],
      descuentoPct: 10,
    }).total).toBe(90000))

  it('cantidades decimales (m²)', () =>
    expect(calcularTotales({ items: [{ cantidad: 2.5, precioUnit: 33333 }] }).subtotal).toBe(83333))
})
```

**Casos a agregar al avanzar:** pagos parciales sin saldo negativo, numeración sin saltos ni duplicados, importar backup de versión anterior, migración `localStorage → Dexie` idempotente, generación de PDF sin precios en la orden de trabajo.

### 12.3 Validador de catálogo

Ejecutado contra tus datos reales: **124 plantas, 12 trabajos, 19 accesorios**; **0 errores** de enums, precios o ids; detectó los **21 sin imagen**, los **31 sin precio** y el id no ASCII. Los errores de "archivo no existe" que verás al correrlo en tu repo son los reales a corregir (en mi prueba solo simulé una imagen).

```js
// scripts/validar-catalogo.mjs
// Uso: node scripts/validar-catalogo.mjs [--verbose]   (exit 1 si hay errores)
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { plants, categories } from '../src/data/plants.js'
import { trabajos } from '../src/data/trabajos.js'
import { accesorios } from '../src/data/accesorios.js'

const ENUMS = {
  luz: ['sol', 'media', 'sombra'],
  riego: ['bajo', 'medio', 'alto'],
  tamano: ['chico', 'mediano', 'grande'],
  mantenimiento: ['bajo', 'medio', 'alto'],
}
const UNIDADES = ['m²', 'm³', 'ml', 'u', 'jornada', 'global']
const categoriasValidas = categories.map((c) => c.id).filter((id) => id !== 'todos')

const errores = []
const avisos = []
const vistos = new Set()

for (const it of [...plants, ...trabajos, ...accesorios]) {
  if (!it.id) errores.push(`Ítem sin id: ${it.nombre}`)
  else if (vistos.has(it.id)) errores.push(`id duplicado: ${it.id}`)
  else if (/[^a-z0-9-]/.test(it.id)) avisos.push(`${it.id}: id con caracteres no ASCII`)
  vistos.add(it.id)
  if (!it.nombre) errores.push(`${it.id}: sin nombre`)
}

for (const p of plants) {
  if (!categoriasValidas.includes(p.categoria)) errores.push(`${p.id}: categoría inválida "${p.categoria}"`)
  for (const [campo, validos] of Object.entries(ENUMS)) {
    if (!validos.includes(p[campo])) errores.push(`${p.id}: ${campo}="${p[campo]}" no es uno de ${validos.join('/')}`)
  }
  if (!Number.isInteger(p.precio) || p.precio < 0) errores.push(`${p.id}: precio inválido (${p.precio})`)
  if (!p.imagen) avisos.push(`${p.id}: sin imagen`)
  else if (!existsSync(join('public', p.imagen))) errores.push(`${p.id}: no existe public/${p.imagen}`)
}

for (const t of [...trabajos, ...accesorios]) {
  if (!UNIDADES.includes(t.unidad)) errores.push(`${t.id}: unidad inválida "${t.unidad}"`)
  if (t.precio != null && (!Number.isInteger(t.precio) || t.precio < 0)) errores.push(`${t.id}: precio inválido`)
  if (t.precio == null) avisos.push(`${t.id}: precio sin definir`)
}

console.log(`Plantas: ${plants.length} · Trabajos: ${trabajos.length} · Accesorios: ${accesorios.length}`)
console.log(`⚠️  ${avisos.length} avisos · ❌ ${errores.length} errores`)
errores.forEach((e) => console.log('  ❌', e))
if (process.argv.includes('--verbose')) avisos.forEach((a) => console.log('  ⚠️ ', a))
process.exit(errores.length ? 1 : 0)
```

> En el CI, los **avisos** no bloquean (hay plantas sin foto y trabajos sin precio a propósito); solo los **errores**.

### 12.4 Definition of Done (por funcionalidad)

- [ ] Probada en la **tablet real**, en horizontal y vertical.
- [ ] Funciona **sin internet**.
- [ ] Tests del dominio asociado en verde; lint sin errores; `validar:catalogo` sin errores.
- [ ] Textos en español; montos con `formatGs`.
- [ ] Si toca el PDF: probado con **nombre largo**, **muchos ítems (salto de página)** y **sin logo**.
- [ ] Decisión técnica relevante anotada en `docs/adr/`.

---

## 13. 🗺️ Roadmap por fases

```mermaid
gantt
    title Roadmap Eugi's Garden v2
    dateFormat  YYYY-MM-DD
    axisFormat  %b
    section Fase 0 · Higiene
    Quick wins técnicos y PWA          :f0, 2027-01-04, 7d
    section Fase 1 · Cotización
    Precios + Presupuesto PDF          :f1, after f0, 14d
    section Fase 2 · Clientes
    Dexie, clientes e historial        :f2, after f1, 14d
    section Fase 3 · Autonomía
    Catálogo editable, fotos, backup   :f3, after f2, 14d
    section Fase 4 · Operación
    Agenda, cobros, gastos             :f4, after f3, 28d
```

> Fechas orientativas. Lo importante es el **orden**: cada fase termina usable y desplegada.

### Fase 0 — Higiene y PWA *(~1 semana)*

Objetivo: arreglar lo que duele sin cambiar el producto.

- [ ] **H3:** persistir borrador (`usePersistentState`, [8.4](#84-persistir-el-borrador-quick-win-de-la-fase-0-sin-dexie)).
- [ ] **H4:** `vite-plugin-pwa`, manifest, íconos, cache de imágenes; probar offline en la tablet ([sección 9](#9--pwa-real-y-offline)).
- [ ] **H8:** redimensionar el logo al subirlo.
- [ ] **H9:** renombrar `yvyra-pytã` → `yvyra-pyta` (id + archivo); decidir qué hacer con las 21 plantas sin foto.
- [ ] **H10/H12:** Node 22, `npm run lint` y `validar:catalogo` en el workflow; Vitest con los tests de dominio.
- [ ] **H11:** permitir zoom en el viewport.
- [ ] **H13/H14:** unificar nombre ("El Jardín de Eugenia" / "Eugi's Garden") y mover `fmt` a un solo lugar.
- [ ] README honesto (qué es offline y qué no) + `docs/SPEC.md`.

🏁 **Listo cuando:** se instala en la tablet, abre en modo avión y la selección sobrevive a recargar.

### Fase 1 — Cotización real *(~2 semanas)*

- [ ] Agregar `precio` (`null` por defecto) y `unidad` a **trabajos y accesorios**; cargar los precios reales (en overrides, no en el repo público — [H15](#25-hallazgos)).
- [ ] **Mostrar el precio** en `PlantCard` / `ItemList` y el **subtotal** en `ShoppingList`.
- [ ] `domain/` en TypeScript: `dinero`, `telefono`, `totales` + tests.
- [ ] `presupuestoPDF.js`: logo, datos del cliente (campos simples en la vista, sin base aún), tabla con precios, descuento, IVA informativo, validez, notas.
- [ ] **Compartir por WhatsApp** (Web Share API + fallback de descarga; [8.7](#87-compartir-el-pdf-web-share-api-con-fallback)).
- [ ] Configuración: validez en días, IVA incluido/discriminado, plantilla de mensaje.

🏁 **Listo cuando:** se arma y se manda un presupuesto real desde la tablet en **menos de 3 minutos**.

### Fase 2 — Clientes e historial *(~2 semanas)*

- [ ] **Dexie** ([6.5](#65-schema-dexie-indexeddb)) + migración de `eugi_contacto` / `eugi_logo`.
- [ ] CRUD de **clientes** (alta en < 30 s) con 📞 💬 🗺️.
- [ ] **Historial de documentos:** guardar al generar el PDF, buscar, **duplicar**, estados (`borrador → enviado → aceptado | rechazado | vencido`).
- [ ] Numeración transaccional `P-2026-0001` / `OT-2026-0001` ([8.6](#86-numeración-correlativa)).
- [ ] **Presupuesto aceptado → genera orden de trabajo** (sin precios).
- [ ] Reemplazar `store.js` por `features/ajustes`.

🏁 **Listo cuando:** se puede reabrir lo cotizado a un cliente de hace un mes y duplicarlo.

### Fase 3 — Autonomía *(~2 semanas)*

- [ ] **Catálogo efectivo** ([8.5](#85-catálogo-efectivo-base--overrides)): pantalla para editar precio, activar/desactivar y crear ítems propios.
- [ ] **Fotos locales** con compresión ([8.8](#88-compresión-de-fotos-locales)); el link externo queda como alternativa.
- [ ] **Backup/restauración JSON** con Zod y `schemaVersion`; recordatorio semanal; `storage.persist()`.
- [ ] `docs/runbook.md` y primer ADR.

🏁 **Listo cuando:** se puede restaurar todo en una tablet nueva desde un archivo.

### Fase 4 — Operación *(a demanda, ~4 semanas)*

- [ ] **Agenda de trabajos** (día/semana, por zona, "reprogramar por lluvia" con mensaje al cliente).
- [ ] **Cobros** (anticipo, saldo, método, comprobante) y **cuentas por cobrar**.
- [ ] **Gastos** por trabajo y proveedores → **margen real**.
- [ ] **Mantenimiento recurrente** (contratos quincenales/mensuales).
- [ ] **Reportes:** ingresos, conversión de presupuestos, mejores clientes y zonas.

### Fase 5 — Opcional

- Sync multi-dispositivo (Supabase u otro) **solo si** hay 2+ dispositivos. Antes: backup + una sola tablet "maestra".
- Calendario agronómico y ofertas estacionales.
- Portfolio de fotos "antes/después" con consentimiento.

---

## 14. 🤖 Prompts para Claude Code

Pegalos **en orden**; cada uno asume que el anterior terminó con lint, tests y deploy en verde.

### Prompt 0 — Higiene (Fase 0)

```text
Leé docs/SPEC.md (secciones 2, 8.4, 9 y 10) y el código actual en src/.
Implementá la Fase 0 SIN cambiar el producto:
1) usePersistentState y usarlo para list y observaciones en App.jsx.
2) vite-plugin-pwa con manifest, íconos 192/512/maskable y CacheFirst para /img/.
   Verificá que sea compatible con Vite 8 antes de instalar; si no, proponé alternativa.
3) Redimensionar el logo en SettingsView con comprimirFoto (maxPx 400).
4) Mover fmt() a un único módulo.
5) Agregar scripts/validar-catalogo.mjs, Vitest y el workflow con Node 22, lint y validación.
6) Quitar user-scalable=no del viewport.
No toques el catálogo ni la lógica de selección. Mostrame el diff por commits chicos.
```

### Prompt 1 — Dominio y presupuesto (Fase 1)

```text
Creá src/domain/ en TypeScript (dinero, telefono, totales) con los tests de la
sección 12.2 de docs/SPEC.md. Luego:
- Agregá precio (null por defecto) y unidad a trabajos y accesorios.
- Mostrá precio en PlantCard/ItemList y subtotal en ShoppingList.
- Creá src/pdf/presupuestoPDF.js (jsPDF con import dinámico) según la tabla 8.9:
  con precios, descuento, IVA informativo y datos del cliente.
- Mantené ordenPDF.js SIN precios y agregale datos del cliente.
- Compartir con Web Share API y fallback de descarga (8.7).
Usá "Gs." en texto, nunca "₲". Probá con 1 ítem, 40 ítems (salto de página) y sin logo.
```

### Prompt 2 — Persistencia (Fase 2)

```text
Implementá src/data/db.js (Dexie, esquema de la sección 6.5), la migración idempotente
desde localStorage (eugi_contacto, eugi_logo) y la numeración transaccional (8.6).
Creá features/clientes y features/documentos (guardar, listar, buscar, duplicar,
estados). Un presupuesto aceptado debe poder generar una orden de trabajo sin precios.
Reemplazá store.js por features/ajustes y eliminá store.js cuando nada lo importe.
```

### Prompt de revisión (al cerrar cada fase)

```text
Actuá como revisor senior. Auditá el código contra docs/SPEC.md: seguridad (sección 11),
offline, accesibilidad táctil, cobertura de domain/, rendimiento del bundle (jsPDF) y
deuda técnica. Listá hallazgos por severidad con archivo y línea, y una propuesta de fix.
```

---

## 15. ⚖️ Riesgos y decisiones abiertas

### Riesgos

| # | Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|---|
| R1 | **Pérdida de datos** (tablet rota/robada, caché borrada) | Media | 🔴 Alto | Backup semanal con recordatorio, `storage.persist()`, sync opcional |
| R2 | **Sobre-ingeniería:** nunca se termina | 🔴 Alta | Alto | Fases con criterio de éxito de uso real; recortar sin culpa |
| R3 | La dueña **no adopta** la herramienta | Media | 🔴 Alto | Probar con presupuestos reales desde la Fase 1; co-diseñar |
| R4 | **Regresión** al tocar `App.jsx` (concentra casi todo el estado) | Media | Medio | Tests del dominio primero; refactor en commits chicos |
| R5 | **Precios expuestos** en repo público | Media | Medio | Overrides locales / repo privado (H15) |
| R6 | Error fiscal en cálculos | Baja | Medio | IVA solo informativo + validación con el contador |
| R7 | `vite-plugin-pwa` o `vitest` **sin soporte** para Vite 8 | Media | Bajo | Revisar peerDependencies antes; alternativa: `workbox-build` manual |
| R8 | Fotos llenan IndexedDB | Media | Medio | Compresión ≤ 1280 px WebP, límite por documento, purgar |
| R9 | `jsPDF` no renderiza caracteres guaraníes | Media | Bajo | Fuente TTF embebida si se agrega `nombreGuarani` |

### Decisiones abiertas (resolver antes de la Fase 1)

- [ ] **D1.** El `precio` de las plantas, ¿es **planta colocada** o **ejemplar de vivero**? (define si se suma "Plantación" aparte)
- [ ] **D2.** ¿Precios **con IVA incluido** o discriminado en los presupuestos?
- [ ] **D3.** ¿Cómo se cotiza la **mano de obra**? (por jornada, por m², global) → hoy solo hay 1 trabajo en "jornada".
- [ ] **D4.** ¿**Una sola tablet** o varios dispositivos? (adelanta o posterga el sync)
- [ ] **D5.** ¿Repo **público o privado**? (H15 y sección 10.4)
- [ ] **D6.** ¿Quién usa la **orden de trabajo**: cuadrilla propia, terceros? (define su contenido)
- [ ] **D7.** ¿Se emite factura desde otro sistema? ¿Cuál? (para el campo `nroFacturaExterna` y futuros exports)
- [ ] **D8.** Nombre y marca: ¿**"El Jardín de Eugenia"** o **"Eugi's Garden"**? ¿Se mantiene el fondo rosa (`#fdeef5`) + verde esmeralda?
- [ ] **D9.** Política de **fotos de clientes** en redes (consentimiento).

### ADRs sugeridos (`docs/adr/`)

1. `0001-evolucion-incremental-no-reescritura.md`
2. `0002-local-first-con-indexeddb.md`
3. `0003-dinero-como-enteros-pyg.md`
4. `0004-presupuesto-vs-orden-de-trabajo.md`
5. `0005-catalogo-base-mas-overrides.md`
6. `0006-presupuestos-no-son-facturas-legales.md`

---

## ✨ Resumen en una línea

> **Conservar la app táctil y el catálogo que ya funcionan; arreglar lo básico (persistencia, PWA real, calidad de datos); activar los precios que ya están cargados para emitir presupuestos en PDF con WhatsApp; recién después sumar clientes, historial, catálogo editable, backups y, a demanda, agenda y cobros. Todo local-first, en guaraníes enteros, desplegado en GitHub Pages, sin datos de clientes en git.**

---

*Documento vivo: actualizar al cerrar cada fase y registrar decisiones en `docs/adr/`.*
