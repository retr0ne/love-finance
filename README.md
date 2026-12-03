# Love & Finance — Presupuesto del Hogar en Pareja

Aplicación web progresiva (**PWA**) minimalista con estética **Liquid Glass** diseñada para gestionar las finanzas compartidas del hogar entre **Dylan** y **Anny**: presupuesto conjunto, saldo libre real, bolsillos de ahorro, lista de compras con recomendaciones inteligentes, pagos mensuales recurrentes, bóveda de recibos/garantías, reparto proporcional por ingresos, cuadre de cuentas y cierre mensual exportable.

---

## Funcionalidades principales

- **Presupuesto y Saldo Libre Real:**
  - Calcula automáticamente el dinero realmente disponible: `Saldo libre real = En caja - Pagos conjuntos pendientes del mes - Dinero protegido en bolsillos`.
  - Historial de movimientos (`ingreso` / `egreso`) atribuido a cada miembro.
- **Bolsillos de Ahorro (Pockets):**
  - Apartados con meta opcional para proteger dinero del presupuesto general (ej. emergencias, viajes, hogar) con depósitos y retiros rápidos.
- **Lista de Compras y Recomendaciones:**
  - Gestión de objetos del hogar con categoría, criticidad (`Urgente`, `Necesario`, `Deseable`, `Lujo`), precio estimado, link, cuotas/abonos y bóveda de factura/garantía.
  - Motor de recomendaciones (`useRecommendations`) que sugiere la mejor combinación comprable según el **Saldo Libre Real** y muestra cuánto falta para el siguiente objetivo.
- **Pagos Mensuales y Tendencias:**
  - Calendario/lista de compromisos fijos y mercado con seguimiento por periodo (`YYYY-MM`), monto estimado vs. monto real y gráficas de tendencia de los últimos 6 meses.
- **Reparto Proporcional por Ingresos:**
  - Regla compartida configurable (`50/50`, `Proporcional por ingresos` o `Personalizado`) almacenada en `household_settings` que aplica automáticamente a gastos en **Conjunto**.
- **Cuadre de Cuentas ("Quién le debe a quién"):**
  - Libro mayor (`shared_expenses_ledger`) inspirado en Splitwise para gastos conjuntos pagados desde el bolsillo personal de Dylan o Anny, con balance neto en tiempo real y registro de pagos para saldar deuda.
- **Cierre Mensual y Hogar Wrapped:**
  - Selector de mes en la pestaña **Estadísticas** con resumen de ingresos, pagos, compras, bolsillos y balance neto.
  - Experiencia interactiva **Hogar Wrapped** (mensual y anual) en carrusel 9:16 de 7 diapositivas coloridas con estética Liquid Glass, exportable como **PDF multipágina a color** (`html2canvas-pro` + `jsPDF`) o tarjetas individuales en **PNG** para WhatsApp, manteniendo además la exportación tabular en **CSV** (UTF-8 con BOM para Excel).
- **Sincronización en Tiempo Real + PWA:**
  - Suscripción a **Supabase Realtime** (`useRealtimeSync`) para reflejar cambios al instante entre dispositivos sin recargar.
  - Instalable en iOS y Android con soporte de *Safe Area* (*notch* / Dynamic Island), banner de instalación y vista previa Open Graph (`public/og-image.png`).
- **Diseño Liquid Glass y Temas Dinámicos:**
  - Interfaz translúcida con modo claro/oscuro y acentos personalizados según el perfil autenticado (**Dylan** / **Anny**).

---

## Stack tecnológico

| Capa | Tecnología |
| --- | --- |
| Frontend | React 19 + Vite 8 |
| Estilos | Tailwind CSS 3 + CSS Variables (Liquid Glass) |
| Iconografía | `lucide-react` |
| Backend / BaaS | Supabase (Auth, PostgreSQL + RLS, Storage, Realtime) |
| PWA | `vite-plugin-pwa` (Workbox) |
| Reportes | `html2canvas-pro` + `jspdf` |
| Despliegue | Vercel |

---

## Estructura del proyecto

```text
presupuesto-en-pareja/
├── public/                     # Íconos PWA, favicon y og-image.png (1200x630)
├── supabase/                   # Esquema SQL y migraciones incrementales
│   ├── schema.sql
│   ├── migration_payments.sql
│   ├── migration_purchase_details.sql
│   ├── migration_financial_control.sql
│   ├── migration_vault_and_trends.sql
│   ├── migration_realtime.sql
│   ├── migration_split_settings.sql
│   └── migration_settlements.sql
├── src/
│   ├── components/             # UI modular (Layout, BudgetHeader, modales, secciones)
│   ├── context/                # AuthContext.jsx y ThemeContext.jsx
│   ├── hooks/                  # Lógica de datos, realtime, reparto, cuadre y reportes
│   ├── lib/supabase.js         # Cliente configurado de Supabase
│   ├── utils/                  # Formateadores, Storage de recibos y exportador CSV/PDF
│   ├── App.jsx                 # Orquestación principal de vistas y flujos
│   ├── index.css               # Sistema de diseño Liquid Glass y variables de tema
│   └── main.jsx                # Punto de entrada React
├── index.html                  # Meta tags PWA, iOS y Open Graph
├── vite.config.js              # Configuración Vite, chunks y VitePWA
└── vercel.json                 # Configuración de SPA routing en Vercel
```

---

## Configuración local

### 1. Instalar dependencias

```bash
npm install
```

### 2. Variables de entorno

Copia `.env.example` a `.env` y completa tus credenciales de Supabase:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key
```

> Nunca subas el archivo `.env` al repositorio (ya está ignorado en `.gitignore`).

### 3. Base de datos en Supabase

Ejecuta los scripts en el **SQL Editor** de Supabase en el siguiente orden:

1. `supabase/schema.sql`
2. `supabase/migration_payments.sql`
3. `supabase/migration_purchase_details.sql`
4. `supabase/migration_financial_control.sql`
5. `supabase/migration_vault_and_trends.sql`
6. `supabase/migration_realtime.sql`
7. `supabase/migration_split_settings.sql`
8. `supabase/migration_settlements.sql`

### 4. Ejecutar en desarrollo

```bash
npm run dev
```

---

## Scripts disponibles

- `npm run dev` — Inicia el servidor de desarrollo de Vite.
- `npm run build` — Genera el bundle de producción y el Service Worker PWA en `dist/`.
- `npm run preview` — Previsualiza localmente el build de producción.

---

## Despliegue en Vercel

1. Importa el repositorio en [Vercel](https://vercel.com/).
2. Configura las variables de entorno en el proyecto de Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Vercel detectará Vite automáticamente (`npm run build` / directorio `dist`) y aplicará las reglas de [vercel.json](./vercel.json).
