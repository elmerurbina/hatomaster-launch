-- Personal autorizado. Tener cuenta en Supabase Auth no basta: hay que estar en esta tabla.
create table public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 80),
  created_at timestamptz not null default now()
);

create schema if not exists private;
grant usage on schema private to authenticated;

create function private.is_staff() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()));
$$;
revoke all on function private.is_staff() from public;
grant execute on function private.is_staff() to authenticated;

-- Datos del evento: siempre una única fila.
create table public.event_settings (
  id smallint primary key default 1 check (id = 1),
  headline text not null check (char_length(btrim(headline)) between 1 and 40),
  message text not null check (char_length(btrim(message)) between 1 and 180),
  event_date date not null,
  start_time time not null,
  end_time time not null,
  venue text not null check (char_length(btrim(venue)) between 1 and 120),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  check (end_time > start_time)
);

create function private.stamp_event_settings() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  return new;
end;
$$;

create trigger event_settings_stamp before update on public.event_settings
for each row execute function private.stamp_event_settings();

insert into public.event_settings (headline, message, event_date, start_time, end_time, venue)
values (
  'Invitación especial',
  'Lanzamiento y conferencias sobre la plataforma',
  '2027-01-19', '14:00', '16:00',
  'Ministerio de la Familia, ½ al sur, Juigalpa'
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  guest_name text not null check (char_length(btrim(guest_name)) between 1 and 80),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id) on delete set null
);
create index invitations_created_at_idx on public.invitations (created_at desc);
create index invitations_created_by_idx on public.invitations (created_by);

alter table public.staff enable row level security;
alter table public.event_settings enable row level security;
alter table public.invitations enable row level security;

revoke all on public.staff, public.event_settings, public.invitations from anon, authenticated;
grant select on public.staff to authenticated;
-- Lo usa scripts/crear-personal.mjs con la clave secreta.
grant select, insert, update on public.staff to service_role;
grant select on public.event_settings to authenticated;
grant update (headline, message, event_date, start_time, end_time, venue) on public.event_settings to authenticated;
grant select, delete on public.invitations to authenticated;
grant insert (guest_name) on public.invitations to authenticated;

create policy "cada quien ve su registro" on public.staff
  for select to authenticated using (user_id = (select auth.uid()));

create policy "personal ve el evento" on public.event_settings
  for select to authenticated using ((select private.is_staff()));
create policy "personal edita el evento" on public.event_settings
  for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));

create policy "personal ve invitaciones" on public.invitations
  for select to authenticated using ((select private.is_staff()));
create policy "personal crea invitaciones" on public.invitations
  for insert to authenticated with check ((select private.is_staff()));
create policy "personal elimina invitaciones" on public.invitations
  for delete to authenticated using ((select private.is_staff()));
