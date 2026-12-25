# ADR 0001 — Local-first con sync opcional

- Fecha: 2026-12-25
- Estado: aceptado

## Contexto

La app la usa una sola persona (la dueña) en tablet y celular, a veces sin internet en obra. El repo es público y no debe contener datos de clientes ni precios reales.

## Decisión

- Mantener arquitectura **local-first**: catálogo base en código, datos operativos en el dispositivo.
- Precios reales como **overrides locales** (no en repo).
- **Backup JSON** manual como mecanismo principal de seguridad.
- **Backend de sync opcional** (`server/`) con token compartido para copiar datos entre dispositivos. No es multiusuario.
- Los documentos guardan snapshot de ítems/precios para no cambiar presupuestos históricos.

## Consecuencias

- Funciona offline y no depende de infraestructura para operar.
- Requiere disciplina de backup/sync (hay UI y recordatorio manual en runbook).
- Si en el futuro hay más usuarios/dispositivos concurrentes, migrar a Dexie + backend transaccional/Supabase (fase 5).
