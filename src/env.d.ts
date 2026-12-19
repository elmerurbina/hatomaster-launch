declare namespace App {
  interface Locals {
    supabase: ReturnType<typeof import('./lib/supabase').createSupabase>;
    /** Solo existe si la sesión pertenece a personal autorizado. */
    staff: { id: string; name: string } | null;
  }
}
