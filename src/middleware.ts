import { defineMiddleware } from 'astro:middleware';
import { createSupabase } from './lib/supabase';

export const onRequest = defineMiddleware(async ({ request, cookies, locals, url, redirect }, next) => {
  locals.supabase = createSupabase(request, cookies);
  locals.staff = null;

  const { data } = await locals.supabase.auth.getUser();
  if (data.user) {
    const { data: row } = await locals.supabase
      .from('staff')
      .select('full_name')
      .eq('user_id', data.user.id)
      .maybeSingle();
    if (row) locals.staff = { id: data.user.id, name: row.full_name };
  }

  // Las acciones responden su propio error 401 en lugar de redirigir.
  const isPublic = url.pathname === '/login' || url.pathname.startsWith('/_actions/');
  if (!locals.staff && !isPublic) return redirect('/login');
  if (locals.staff && url.pathname === '/login') return redirect('/');

  const response = await next();
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
});
