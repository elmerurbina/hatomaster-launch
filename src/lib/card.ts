import background from '../assets/tarjeta-fondo.webp';
import { COLORS, LOGO_PATH } from './brand';
import { dateParts, formatTime, type EventSettings } from './event';

/** Formato 4:5, el que WhatsApp e Instagram muestran sin recortar. */
const CARD_WIDTH = 1080;
const CARD_HEIGHT = 1350;

const DISPLAY = '"Inter Variable", sans-serif';
const BODY = '"DM Sans Variable", sans-serif';
const MARGIN = 80;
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
  /** Distancia máxima entre la primera y la última línea base. */
  maxDrop?: number;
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
      lines.length <= box.maxLines &&
      (lines.length - 1) * size * box.leading <= (box.maxDrop ?? Infinity) &&
      lines.every((line) => ctx.measureText(line).width <= box.width);
    if (fits || size <= box.minSize) {
      return { lines, size, font: ctx.font, lineHeight: size * box.leading, width: box.width };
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
  ctx.fillText('atoMaster', 39.5, 43.5);
  ctx.restore();
}

/** La foto ya viene encuadrada a 1080 × 920 y con el color igualado. Se funde arriba con el verde de la marca para que el título se lea sobre cualquier imagen. */
function drawPhoto(ctx: Context, photo: HTMLImageElement) {
  ctx.drawImage(photo, 0, 0);

  const veil = ctx.createLinearGradient(0, 0, 0, 410);
  veil.addColorStop(0, COLORS.green900);
  veil.addColorStop(0.5, `${COLORS.green900}E6`);
  veil.addColorStop(0.75, `${COLORS.green900}80`);
  veil.addColorStop(1, `${COLORS.green900}00`);
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, CARD_WIDTH, 410);
}

function drawPanel(ctx: Context) {
  const top = 800;
  ctx.fillStyle = COLORS.green900;
  ctx.beginPath();
  ctx.moveTo(0, top);
  ctx.bezierCurveTo(300, top - 40, 720, top + 40, CARD_WIDTH, top + 90);
  ctx.lineTo(CARD_WIDTH, CARD_HEIGHT);
  ctx.lineTo(0, CARD_HEIGHT);
  ctx.closePath();
  ctx.fill();
}

function paint(canvas: HTMLCanvasElement, event: EventSettings, name: string, photo: HTMLImageElement) {
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Este navegador no puede generar la imagen.');

  drawPhoto(ctx, photo);
  drawPanel(ctx);
  drawLogo(ctx, MARGIN, 60, 84);

  const headline = fit(ctx, {
    text: event.headline,
    font: (size) => `700 ${size}px ${DISPLAY}`,
    size: 96,
    minSize: 40,
    width: CONTENT,
    maxLines: 1,
    leading: 1,
  });
  ctx.fillStyle = COLORS.paper;
  drawLines(ctx, headline, MARGIN, 270);

  const nameFont = (size: number) => `700 ${size}px ${DISPLAY}`;
  ctx.font = nameFont(60);
  const oneLine = ctx.measureText(name).width <= CONTENT;
  const guest = fit(ctx, {
    text: name,
    font: nameFont,
    size: oneLine ? 88 : 56,
    minSize: 28,
    width: CONTENT,
    maxLines: oneLine ? 1 : 2,
    leading: 1.12,
  });
  ctx.fillStyle = COLORS.paper;
  const guestEnd = drawLines(ctx, guest, MARGIN, oneLine ? 958 : 926);

  const messageTop = guestEnd + 62;
  const message = fit(ctx, {
    text: event.message,
    font: (size) => `400 ${size}px ${BODY}`,
    size: 35,
    minSize: 20,
    width: CONTENT,
    maxLines: 3,
    maxDrop: 1080 - messageTop,
    leading: 1.35,
  });
  ctx.fillStyle = COLORS.green100;
  drawLines(ctx, message, MARGIN, messageTop);

  const date = dateParts(event.event_date);
  const weekday = date.weekday.charAt(0).toUpperCase() + date.weekday.slice(1);
  const hours = `${formatTime(event.start_time)} a ${formatTime(event.end_time)}`;
  const top = 1128;

  ctx.fillStyle = COLORS.green300;
  ctx.font = `700 150px ${DISPLAY}`;
  const dayWidth = ctx.measureText(date.day).width;
  ctx.fillText(date.day, MARGIN - 8, top + 109);
  ctx.font = `600 36px ${BODY}`;
  const month = `${date.month} ${date.year}`;
  const monthWidth = ctx.measureText(month).width;
  ctx.fillText(month, MARGIN, top + 164);

  const detailsX = MARGIN + Math.max(dayWidth, monthWidth) + 76;
  const detailsWidth = CARD_WIDTH - MARGIN - detailsX;
  ctx.fillStyle = COLORS.green500;
  ctx.fillRect(detailsX - 38, top, 4, 168);

  ctx.fillStyle = COLORS.paper;
  ctx.font = `700 42px ${DISPLAY}`;
  ctx.fillText(`${weekday}, ${hours}`, detailsX, top + 32, detailsWidth);
  const venue = fit(ctx, {
    text: event.venue,
    font: (size) => `400 ${size}px ${BODY}`,
    size: 36,
    minSize: 20,
    width: detailsWidth,
    maxLines: 3,
    maxDrop: 70,
    leading: 1.3,
  });
  ctx.fillStyle = COLORS.green100;
  drawLines(ctx, venue, detailsX, top + 88);

  canvas.setAttribute(
    'aria-label',
    `${event.headline} para ${name}. ${event.message} ${weekday} ${date.day} de ${month}, ${hours}. ${event.venue}`,
  );
}

let photoRequest: Promise<HTMLImageElement> | undefined;

function loadPhoto() {
  if (photoRequest) return photoRequest;
  const photo = new Image();
  photo.src = background.src;
  photoRequest = photo.decode().then(() => photo);
  photoRequest.catch(() => (photoRequest = undefined));
  return photoRequest;
}

const latestDraw = new WeakMap<HTMLCanvasElement, symbol>();

export async function drawCard(canvas: HTMLCanvasElement, event: EventSettings, guestName: string) {
  const draw = Symbol();
  latestDraw.set(canvas, draw);
  const name = guestName.replace(/\s+/g, ' ').trim() || 'Nombre del invitado';

  // Canvas no espera a las fuentes web: hay que cargarlas antes de medir y pintar.
  const glyphs = `${name}${event.headline}${event.message}${event.venue} atoMaster0123456789`;
  const [photo] = await Promise.all([
    loadPhoto(),
    document.fonts.load(`700 80px ${DISPLAY}`, glyphs),
    document.fonts.load(`400 36px ${BODY}`, glyphs),
    document.fonts.load(`600 36px ${BODY}`, glyphs),
  ]);
  if (latestDraw.get(canvas) === draw) paint(canvas, event, name, photo);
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
