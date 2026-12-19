# HatoMaster Launch

Genera las invitaciones del lanzamiento de HatoMaster: se escribe el nombre de la persona y se descarga
una tarjeta PNG de 1080 × 1350. Astro, Supabase (login y base de datos) y Vercel.

## Puesta en marcha

1. Crea un proyecto en Supabase y ejecuta `supabase/migrations/20261219000000_init.sql` en el SQL Editor.
2. En **Authentication > Sign In / Providers**, desactiva el registro de usuarios nuevos.
3. Crea cada usuario en **Authentication > Users > Add user** y autorízalo con
   `supabase/autorizar-personal.sql`. Sin ese segundo paso la cuenta no puede entrar.
4. Copia `.env.example` como `.env` y completa la URL y la clave publicable (Project Settings > API Keys).
5. `npm install` y `npm run dev`.

## Despliegue en Vercel

Importa el repositorio, con esta carpeta como **Root Directory** si está dentro de otro, y define
`SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` en las variables de entorno.

## Dónde está cada cosa

| Archivo | Qué hace |
| --- | --- |
| `src/lib/card.ts` | Diseño de la tarjeta. La vista previa y el PNG usan el mismo dibujo. |
| `src/middleware.ts` | Exige sesión de personal autorizado en todas las páginas. |
| `src/actions/index.ts` | Crear y eliminar invitaciones, editar el evento. |
| `supabase/migrations/` | Tablas y políticas RLS. |

## Supabase local (opcional, requiere Docker)

`npx supabase start` levanta una copia local con la migración aplicada; `npx supabase stop` la detiene.
