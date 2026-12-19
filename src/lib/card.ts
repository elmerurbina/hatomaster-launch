import { COLORS, LOGO_PATH } from './brand';
import { dateParts, formatTime, type EventSettings } from './event';

/** Formato 4:5, el que WhatsApp e Instagram muestran sin recortar. */
const CARD_WIDTH = 1080;
const CARD_HEIGHT = 1350;

const DISPLAY = '"Inter Variable", sans-serif';
const BODY = '"DM Sans Variable", sans-serif';
const MARGIN = 88;
const CONTENT = CARD_WIDTH - MARGIN * 2;

type Context = CanvasRenderingContext2D;

interface TextBox {
  text: string;
  font: (size: number) => string;
  size: number;
  minSize: number;
  width: number;
  maxLines: number;
  leading: number;
}

function wrap(ctx: Context, text: string, maxWidth: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Reduce el tamaño hasta que el texto quepa en el ancho y número de líneas. */
function fit(ctx: Context, box: TextBox) {
  for (let size = box.size; ; size -= 2) {
    ctx.font = box.font(size);
    const lines = wrap(ctx, box.text, box.width);
    const fits =
      lines.length <= box.maxLines && lines.every((line) => ctx.measureText(line).width <= box.width);
    if (fits || size <= box.minSize) {
      return { lines, font: ctx.font, lineHeight: size * box.leading, width: box.width };
    }
  }
}

/** Devuelve la línea base del último renglón. */
function drawLines(ctx: Context, block: ReturnType<typeof fit>, x: number, baseline: number) {
  ctx.font = block.font;
  block.lines.forEach((line, index) =>
    ctx.fillText(line, x, baseline + index * block.lineHeight, block.width),
  );
  return baseline + (block.lines.length - 1) * block.lineHeight;
}

/** El isotipo es la «H»: el resto del nombre se apoya en su misma línea base. */
function drawLogo(ctx: Context, x: number, y: number, height: number) {
  const scale = height / 47;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = COLORS.green300;
  ctx.fill(new Path2D(LOGO_PATH));
  ctx.fillStyle = COLORS.paper;
  ctx.font = `700 38px ${DISPLAY}`;
  ctx.fillText('atoMaster', 38.5, 43.5);
  ctx.restore();
}

function drawSweep(ctx: Context, color: string, left: number, right: number) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(CARD_WIDTH, 0);
  ctx.lineTo(CARD_WIDTH, right);
  ctx.bezierCurveTo(820, right + 190, 420, left + 110, 0, left);
  ctx.closePath();
  ctx.fill();
}

function paint(canvas: HTMLCanvasElement, event: EventSettings, name: string) {
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Este navegador no puede generar la imagen.');

  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  drawSweep(ctx, COLORS.green100, 590, 440);
  drawSweep(ctx, COLORS.green500, 556, 388);
  drawSweep(ctx, COLORS.green900, 522, 330);
  drawLogo(ctx, MARGIN, 80, 132);

  const headline = fit(ctx, {
    text: event.headline,
    font: (size) => `700 ${size}px ${DISPLAY}`,
    size: 92,
    minSize: 40,
    width: CONTENT,
    maxLines: 1,
    leading: 1.1,
  });
  ctx.fillStyle = COLORS.paper;
  drawLines(ctx, headline, MARGIN, 398);

  const guest = fit(ctx, {
    text: name,
    font: (size) => `700 ${size}px ${DISPLAY}`,
    size: 84,
    minSize: 24,
    width: CONTENT,
    maxLines: 2,
    leading: 1.12,
  });
  ctx.fillStyle = COLORS.green900;
  const guestEnd = drawLines(ctx, guest, MARGIN, guest.lines.length > 1 ? 722 : 762);

  const message = fit(ctx, {
    text: event.message,
    font: (size) => `400 ${size}px ${BODY}`,
    size: 38,
    minSize: 24,
    width: CONTENT,
    maxLines: 3,
    leading: 1.35,
  });
  ctx.fillStyle = COLORS.inkMuted;
  drawLines(ctx, message, MARGIN, guestEnd + 70);

  const date = dateParts(event.event_date);
  const weekday = date.weekday.charAt(0).toUpperCase() + date.weekday.slice(1);
  const hours = `${formatTime(event.start_time)} a ${formatTime(event.end_time)}`;
  const top = 1010;

  ctx.fillStyle = COLORS.green900;
  ctx.font = `700 208px ${DISPLAY}`;
  const dayWidth = ctx.measureText(date.day).width;
  ctx.fillText(date.day, MARGIN - 10, top + 150);
  ctx.font = `600 38px ${BODY}`;
  const month = `${date.month} ${date.year}`;
  const monthWidth = ctx.measureText(month).width;
  ctx.fillText(month, MARGIN, top + 212);

  const detailsX = MARGIN + Math.max(dayWidth, monthWidth) + 76;
  const detailsWidth = CARD_WIDTH - MARGIN - detailsX;
  ctx.fillStyle = COLORS.green500;
  ctx.fillRect(detailsX - 38, top, 4, 216);

  ctx.fillStyle = COLORS.green900;
  ctx.font = `700 44px ${DISPLAY}`;
  ctx.fillText(weekday, detailsX, top + 34);
  ctx.font = `600 38px ${BODY}`;
  ctx.fillText(hours, detailsX, top + 88, detailsWidth);
  const venue = fit(ctx, {
    text: event.venue,
    font: (size) => `400 ${size}px ${BODY}`,
    size: 36,
    minSize: 20,
    width: detailsWidth,
    maxLines: 2,
    leading: 1.3,
  });
  ctx.fillStyle = COLORS.inkMuted;
  drawLines(ctx, venue, detailsX, top + 154);

  ctx.fillStyle = COLORS.green700;
  ctx.font = `600 28px ${BODY}`;
  ctx.fillText('Tu finca en el celular', MARGIN, 1292);
  ctx.textAlign = 'right';
  ctx.fillText('hatomaster.online', CARD_WIDTH - MARGIN, 1292);

  canvas.setAttribute(
    'aria-label',
    `${event.headline} para ${name}. ${weekday} ${date.day} de ${month}, ${hours}. ${event.venue}`,
  );
}

const latestDraw = new WeakMap<HTMLCanvasElement, symbol>();

export async function drawCard(canvas: HTMLCanvasElement, event: EventSettings, guestName: string) {
  const draw = Symbol();
  latestDraw.set(canvas, draw);
  const name = guestName.replace(/\s+/g, ' ').trim() || 'Nombre del invitado';

  // Canvas no espera a las fuentes web: hay que cargarlas antes de medir y pintar.
  const glyphs = `${name}${event.headline}${event.message}${event.venue} atoMaster0123456789`;
  await Promise.all([
    document.fonts.load(`700 80px ${DISPLAY}`, glyphs),
    document.fonts.load(`400 36px ${BODY}`, glyphs),
    document.fonts.load(`600 36px ${BODY}`, glyphs),
  ]);
  if (latestDraw.get(canvas) === draw) paint(canvas, event, name);
}

export async function downloadCard(event: EventSettings, guestName: string) {
  const canvas = document.createElement('canvas');
  await drawCard(canvas, event, guestName);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('No se pudo crear la imagen.');

  const slug = guestName
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), {
    href: url,
    download: `invitacion-${slug || 'hatomaster'}.png`,
  });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
