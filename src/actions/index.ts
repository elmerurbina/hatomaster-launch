import { ActionError, defineAction, type ActionAPIContext } from 'astro:actions';
import { z } from 'astro/zod';
import { LIMITS } from '../lib/event';

function requireStaff({ locals }: ActionAPIContext) {
  if (!locals.staff) {
    throw new ActionError({ code: 'UNAUTHORIZED', message: 'Tu sesión terminó. Vuelve a iniciar sesión.' });
  }
  return locals.supabase;
}

function fail(message: string, cause: unknown): never {
  console.error(message, cause);
  throw new ActionError({ code: 'INTERNAL_SERVER_ERROR', message });
}

const text = (max: number) =>
  z
    .string()
    .transform((value) => value.replace(/\s+/g, ' ').trim())
    .pipe(z.string().min(1).max(max));
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const server = {
  createInvitation: defineAction({
    input: z.object({ guest_name: text(LIMITS.guest) }),
    handler: async (input, context) => {
      const { data, error } = await requireStaff(context)
        .from('invitations')
        .insert(input)
        .select('id, guest_name, created_at')
        .single();
      if (error) fail('No se pudo guardar la invitación. Inténtalo de nuevo.', error);
      return data;
    },
  }),

  deleteInvitation: defineAction({
    input: z.object({ id: z.uuid() }),
    handler: async ({ id }, context) => {
      const { error } = await requireStaff(context).from('invitations').delete().eq('id', id);
      if (error) fail('No se pudo eliminar la invitación. Inténtalo de nuevo.', error);
    },
  }),

  updateEvent: defineAction({
    input: z
      .object({
        headline: text(LIMITS.headline),
        message: text(LIMITS.message),
        event_date: z.iso.date(),
        start_time: time,
        end_time: time,
        venue: text(LIMITS.venue),
      })
      .refine((event) => event.end_time > event.start_time, { path: ['end_time'] }),
    handler: async (input, context) => {
      const { data, error } = await requireStaff(context)
        .from('event_settings')
        .update(input)
        .eq('id', 1)
        .select('id');
      if (error || data.length !== 1) fail('No se pudieron guardar los cambios. Inténtalo de nuevo.', error);
    },
  }),
};
