# MarketData - Sistema de Gestión de Datos de Marketing Digital

## Stack Tecnológico

- **Frontend**: React + TypeScript + Tailwind CSS + shadcn/ui
- **Backend**: Lovable Cloud (PostgreSQL + Auth + Edge Functions)
- **Excel**: xlsx (generación real de archivos .xlsx)
- **Importación**: papaparse (CSV) + xlsx (Excel)
- **Scheduler**: pg_cron + pg_net (job diario)

## Cuentas Seeded

| Rol       | Email                      | Contraseña | Permisos                            |
|-----------|---------------------------|------------|-------------------------------------|
| **Admin** | admin@marketdata.local    | Admin123!  | Control total del sistema           |
| **User**  | user@marketdata.local     | User123!   | Solo dashboard, ventas y productos  |

## Job Diario Programado

El sistema ejecuta automáticamente un sync diario a las **23:55 UTC** usando `pg_cron`:

```
Cron: 55 23 * * *
Timezone: UTC
```

### Flujo:
1. `pg_cron` dispara `daily-sync` edge function
2. La función ejecuta el pipeline: **Normalize → Validate → Deduplicate → Persist**
3. Fetches datos de los endpoints de test (JSON + XML)
4. Persiste resultados en `sync_runs` (inserted, duplicates, errors)
5. Publica evento `DATA_SYNC_COMPLETED`
6. Se genera automáticamente un registro en `reportes`

### API Endpoints

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/functions/v1/daily-sync` | Ejecutar sync manual (body: `{"trigger_type": "manual"}`) |
| GET | `/functions/v1/sources-sales-json?date=YYYY-MM-DD` | Datos de prueba JSON |
| GET | `/functions/v1/sources-sales-xml?date=YYYY-MM-DD` | Datos de prueba XML |

## Demo: Flujo Completo

1. **Login como Admin** → `admin@marketdata.local` / `Admin123!`
2. **Dashboard** → Ver KPIs + info de última sincronización programada
3. **Reportes** → Click "Ejecutar Sync Manual" para simular el job diario
4. **Logs** → Tab "Sync Runs" muestra historial con tipo (Programado/Manual)
5. **Importar Datos** → Subir CSV/Excel o usar endpoints de test
6. **Esperar 23:55 UTC** → El job se ejecuta automáticamente

## Arquitectura Event-Driven

```
pg_cron (23:55 UTC) → daily-sync Edge Function
    ├── Fetch sources (JSON + XML)
    ├── Pipeline: Normalize → Validate → Deduplicate → Persist
    ├── Save SyncRun (metrics)
    ├── EVENT: DATA_SYNC_COMPLETED
    └── Auto-generate Report record

Manual Import → Validate → Persist → Auto-Generate Excel Report (Observer)
```

## Tablas Principales

- `ventas` — Transacciones de venta
- `productos` — Catálogo de productos
- `inventario` — Stock por sucursal
- `sync_runs` — Historial de sincronizaciones (status, inserted, duplicates, errors, trigger_type)
- `reportes` — Reportes generados (con sync_run_id)
- `audit_logs` — Auditoría de acciones
- `user_roles` — Roles de usuario (admin/marketing)

## Seguridad

- Autenticación JWT via Auth
- Row Level Security (RLS) en todas las tablas
- Roles almacenados en tabla separada `user_roles`
- Función `has_role()` SECURITY DEFINER para evitar recursión RLS
