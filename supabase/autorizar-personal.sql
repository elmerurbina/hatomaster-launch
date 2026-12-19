-- 1. Crea el usuario en Supabase: Authentication > Users > Add user.
-- 2. Cambia el correo y el nombre, y ejecuta esto en el SQL Editor.
insert into public.staff (user_id, full_name)
select id, 'Nombre Apellido'
from auth.users
where email = 'correo@ejemplo.com'
on conflict (user_id) do update set full_name = excluded.full_name;

-- Para quitar el acceso:
-- delete from public.staff where user_id = (select id from auth.users where email = 'correo@ejemplo.com');
