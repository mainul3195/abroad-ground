import { TINTS, type MapFile } from "@/components/map-types";
import { outlinePath } from "./outline";
import { flag, placeName } from "./places";

/** 4:5, the tallest shape that Instagram and Facebook show without cropping. */
export const CARD = { width: 1080, height: 1350 };
export type CardInput = { name: string; country: string | null; photo: HTMLImageElement | null; map: MapFile | null; logo: HTMLImageElement | null; font: string; date: string };

const INK = "#1d1d1f", MUTED = "#5f6066", LINE = "#d9d9de";
const LEFT = 130, RIGHT = 950, TEAR = 1042;

export function drawCard(ctx: CanvasRenderingContext2D, { name, country, photo, map, logo, font, date }: CardInput) {
  // Some disputed areas on the map have no code, so an empty choice must not match them.
  const shape = country ? map?.shapes.find((s) => s.properties.code === country) : undefined;
  const tint = shape ? TINTS[shape.properties.tint] : TINTS[1];

  function text(value: string, x: number, y: number, size: number, { weight = 500, color = INK, align = "left" as CanvasTextAlign, max = RIGHT - LEFT, wide = false } = {}) {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fontStretch = wide ? "expanded" : "normal";
    const set = (px: number) => { ctx.font = `${weight} ${px}px ${font}`; };
    set(size);
    const width = ctx.measureText(value).width;
    if (width > max) set(Math.max(size * 0.45, (size * max) / width));
    ctx.fillText(value, x, y, max);
  }

  ctx.clearRect(0, 0, CARD.width, CARD.height);
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, CARD.width, CARD.height);

  // The ticket, with a notch on each side where the stub tears off.
  const ticket = new Path2D();
  ticket.moveTo(114, 70);
  ticket.arcTo(1010, 70, 1010, TEAR, 44);
  ticket.lineTo(1010, TEAR - 30);
  ticket.arc(1010, TEAR, 30, -Math.PI / 2, Math.PI / 2, true);
  ticket.arcTo(1010, 1280, 70, 1280, 44);
  ticket.arcTo(70, 1280, 70, TEAR, 44);
  ticket.lineTo(70, TEAR + 30);
  ticket.arc(70, TEAR, 30, Math.PI / 2, -Math.PI / 2, true);
  ticket.arcTo(70, 70, 114, 70, 44);
  ticket.closePath();
  ctx.save();
  ctx.shadowColor = "rgb(29 29 31 / 0.22)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = "#fff";
  ctx.fill(ticket);
  ctx.restore();

  if (logo) ctx.drawImage(logo, LEFT - 8, 104, 84, 84);
  text("Abroad Ground", LEFT + 92, 159, 36, { weight: 720, wide: true, max: 440 });
  text("Boarding pass", RIGHT, 159, 30, { color: MUTED, align: "right", max: 260 });

  // Picture area: the country alone, or beside the photo.
  const box = photo ? { x: 560, y: 240, w: 390, h: 400 } : { x: LEFT, y: 230, w: RIGHT - LEFT, h: 420 };
  if (photo) {
    const side = 400, scale = Math.max(side / photo.naturalWidth, side / photo.naturalHeight);
    const w = photo.naturalWidth * scale, h = photo.naturalHeight * scale;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(LEFT, 240, side, side, 32);
    ctx.clip();
    // Faces sit above the middle of most portraits.
    ctx.drawImage(photo, LEFT + (side - w) / 2, 240 + (side - h) * 0.35, w, h);
    ctx.restore();
  }
  const d = shape && outlinePath(shape, [[box.x, box.y], [box.x + box.w, box.y + box.h]]);
  if (d) {
    const land = new Path2D(d);
    ctx.save();
    ctx.translate(0, 10);
    ctx.fillStyle = "rgb(29 29 31 / 0.16)";
    ctx.fill(land);
    ctx.restore();
    ctx.fillStyle = tint;
    ctx.fill(land);
  } else if (country) {
    text(flag(country), box.x + box.w / 2, box.y + box.h / 2 + 80, 240, { align: "center", max: box.w });
  } else if (logo) {
    ctx.drawImage(logo, box.x + box.w / 2 - 130, box.y + box.h / 2 - 130, 260, 260);
  }

  text("Passenger", LEFT, 738, 28, { color: MUTED });
  text(name.trim() || "Your name", LEFT, 806, 66, { weight: 720, wide: true });
  text("Destination", LEFT, 886, 28, { color: MUTED });
  text(country ? `${flag(country)} ${placeName(country)}` : "Anywhere", LEFT, 958, 66, { weight: 720, wide: true });

  ctx.strokeStyle = LINE;
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 14]);
  ctx.beginPath();
  ctx.moveTo(120, TEAR);
  ctx.lineTo(960, TEAR);
  ctx.stroke();
  ctx.setLineDash([]);

  text("Supporter of Abroad Ground", LEFT, 1124, 42, { weight: 720, wide: true });
  text("Helps keep study abroad information free for everyone", LEFT, 1174, 29, { color: MUTED });
  text("abroadground.com", LEFT, 1236, 30, { weight: 650, color: "#0066cc", max: 400 });
  text(date, RIGHT, 1236, 30, { color: MUTED, align: "right", max: 380 });
}
