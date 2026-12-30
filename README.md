# Guarnieri Propiedades

Sitio web y panel de administración de Guarnieri Propiedades, Balcarce 2080, Marcos Paz, Buenos Aires.

Next.js 16 con Supabase (base de datos, cuentas y fotos). Pensado para desplegarse en Vercel.

## Qué incluye

**Sitio público**

- Portada con buscador, propiedades destacadas, tasaciones y contacto con mapa.
- Catálogo `/propiedades` con filtros por operación, tipo, dormitorios y texto.
- Ficha de cada propiedad con galería, características, comodidades, mapa y botón de WhatsApp con el mensaje armado.
- Formulario de consultas, botón flotante de WhatsApp, sitemap, robots y datos estructurados para Google.

**Panel `/panel`**

- **Resumen**: visitas, visitantes, clics en WhatsApp y consultas de los últimos 7, 30 o 90 días, comparados con el período anterior. Gráfico por día, propiedades más vistas y de dónde llega la gente (Instagram, Google, directo).
- **Propiedades**: alta, edición, varias fotos por propiedad, portada, destacadas, estado (disponible, reservada, vendida, alquilada), publicar u ocultar, eliminar.
- **Consultas**: bandeja con respuesta por WhatsApp en un toque.
- **Datos del sitio**: nombre, WhatsApp, teléfono, correo, Instagram, dirección y horario.

### Fotos en WebP

Las fotos JPG, PNG o WebP se achican a 1800 px en el navegador y se guardan en WebP, directo en Supabase Storage (sin pasar por el límite de 4,5 MB de Vercel). Si un navegador viejo no puede codificar WebP, la foto sube como JPEG y al guardar la propiedad el servidor la convierte a WebP con `sharp`. Next/Image además entrega cada foto al tamaño justo de la pantalla.

### Supabase siempre activo

El plan gratuito de Supabase pausa el proyecto después de 7 días sin actividad. `vercel.json` programa un cron diario (9 UTC) que llama a `/api/keep-alive`; esa ruta escribe en `gp_heartbeat` y lee las propiedades, así la base registra actividad todos los días. La ruta exige `CRON_SECRET`, que Vercel envía automáticamente en el encabezado `Authorization`.

Para comprobarlo: en Vercel, **Settings > Cron Jobs > Run**, o mirá `select * from gp_heartbeat;` en Supabase.

### Fotos

Cada foto se guarda en Supabase en 4 tamaños y el sitio las pide directo ahí, sin usar el optimizador de Vercel. Si alguna quedó sin sus copias, `node scripts/generar-tamanos.ts --aplicar` las completa.

Los lunes (9 UTC) un cron llama a `/api/limpiar-fotos`, que borra las fotos subidas hace más de 2 días que no quedaron guardadas en ninguna propiedad. Con `?simular=1` solo muestra cuáles borraría.

### Cómo se miden las visitas

Cada página vista y cada clic en un botón de WhatsApp se registra en la tabla `gp_events`. No se guardan IP ni cookies: el visitante se identifica con un hash diario de IP + navegador, así que no se puede seguir a nadie de un día a otro. Se descartan robots, recargas de la misma página dentro de 30 minutos y las visitas del equipo con sesión iniciada.

## Puesta en marcha

1. Creá un proyecto en [Supabase](https://supabase.com) y ejecutá `supabase/schema.sql` en el editor SQL.
2. En **Authentication > Users** creá la cuenta de cada persona del equipo. Copiá su UUID y dale acceso:

   ```sql
   insert into public.gp_staff (user_id) values ('UUID_DEL_USUARIO');
   ```

3. Importá el repositorio en Vercel y configurá las variables:

   | Variable | Valor |
   | --- | --- |
   | `NEXT_PUBLIC_SITE_URL` | Dominio oficial del sitio, `https://www.guarnieriprop.com` |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL de Supabase |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública (anon / publishable) |
   | `SUPABASE_SECRET_KEY` | Clave secreta (service_role). Solo servidor |
   | `CRON_SECRET` | Texto largo al azar. Protege el cron que mantiene activo Supabase |
   | `ANALYTICS_SALT` | Opcional: un texto al azar para las métricas |

4. Entrá a `/login`, cargá la primera propiedad desde el panel y revisá los datos de contacto en **Datos del sitio**.

Para habilitar la capacidad de cochera en un proyecto ya instalado, ejecutá [supabase/garage-capacity.sql](supabase/garage-capacity.sql) en el editor SQL. El panel permite cargar la cantidad al editar una propiedad.

En proyectos ya instalados, aplicá [supabase/catalog-performance.sql](supabase/catalog-performance.sql) para indexar los listados por fecha y las métricas por propiedad. Ejecutá cada `CREATE INDEX CONCURRENTLY` por separado, fuera de una transacción.

## Desarrollo local

```bash
npm ci
npm run dev
```

Sin `.env.local` el sitio arranca en **modo demostración**: muestra propiedades y métricas de ejemplo, el panel se abre sin contraseña y no se guarda nada. Este modo solo existe en desarrollo; en producción faltar una variable es un error.

Para trabajar con datos reales copiá `.env.example` como `.env.local` y completalo.

`npm run typecheck` verifica los tipos y `npm run build` el build de producción (necesita las variables de Supabase porque la portada se genera en el build).

## Estructura

- `app/` rutas: sitio público, `/panel`, `/login`, `/api/track`.
- `features/catalog/` propiedades: datos, acciones, formulario, fotos, galería y tarjetas.
- `features/analytics/` registro de visitas y consultas de métricas.
- `features/contact/` consultas y datos del sitio.
- `lib/` sesión, Supabase y configuración del sitio.
- `supabase/schema.sql` esquema completo con permisos y funciones de métricas.
