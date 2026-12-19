export interface EventSettings {
  headline: string;
  message: string;
  /** AAAA-MM-DD */
  event_date: string;
  /** HH:MM o HH:MM:SS, 24 horas */
  start_time: string;
  end_time: string;
  venue: string;
}

export interface Invitation {
  id: string;
  guest_name: string;
  created_at: string;
}

/** Mismos límites que los CHECK de la base de datos. */
export const LIMITS = { guest: 80, headline: 40, message: 180, venue: 120 } as const;

export const EVENT_COLUMNS = 'headline, message, event_date, start_time, end_time, venue';

/** Se calcula en UTC para que el día no cambie según la zona horaria del dispositivo. */
export function dateParts(isoDate: string) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return { day: '', weekday: '', month: '', year: '' };
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('es-NI', { ...options, timeZone: 'UTC' }).format(date);
  return {
    day: String(date.getUTCDate()),
    weekday: part({ weekday: 'long' }),
    month: part({ month: 'long' }),
    year: String(date.getUTCFullYear()),
  };
}

export function formatTime(time: string) {
  const [hours, minutes] = time.split(':').map(Number);
  if (hours === undefined || minutes === undefined || Number.isNaN(hours + minutes)) return '';
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'am' : 'pm'}`;
}
