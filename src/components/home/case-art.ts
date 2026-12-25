/** Flat artwork painted onto the 3D objects. Sizes are in canvas pixels. */
type C = CanvasRenderingContext2D;
export type Font = (size: number, weight?: number) => string;
export const INK = "#1f3352";
const RED = "#c2352b";
const BLUE = "#0066cc";
const GREEN = "#2f7d4b";

/** Shrinks the type until the words fit. */
export function fit(c: C, text: string, font: Font, size: number, max: number, weight = 700) {
  let s = size;
  do c.font = font(s, weight); while (c.measureText(text).width > max && (s -= 2) > 14);
}
/** Repeatable scatter, so a repaint gives the same marks. */
const scatter = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const bar = (c: C, x: number, y: number, w: number, h = 14) => { c.beginPath(); c.roundRect(x, y, w, h, h / 2); c.fill(); };
const lines = (c: C, x: number, y: number, widths: number[], gap = 34, h = 14) => widths.forEach((w, i) => bar(c, x, y + i * gap, w, h));

/** Fine interlaced waves, as printed on banknotes and passport pages. */
function security(c: C, w: number, h: number, colours: string[]) {
  c.save();
  c.lineWidth = 1.6;
  colours.forEach((colour, k) => {
    c.strokeStyle = colour;
    for (let y = -40; y < h + 40; y += 15) {
      c.beginPath();
      for (let x = 0; x <= w; x += 10) c.lineTo(x, y + Math.sin(x / 62 + k * 2.1 + y / 130) * 17 + Math.sin(x / 23 + k) * 4);
      c.stroke();
    }
  });
  c.translate(w / 2, h / 2);
  c.strokeStyle = colours[0];
  c.globalAlpha = 0.6;
  for (let a = 0; a < 40; a++) { c.rotate(Math.PI / 20); c.beginPath(); c.ellipse(0, 235, 60, 105, 0, 0, 7); c.stroke(); }
  c.restore();
}

function plane(c: C, x: number, y: number, s: number, turn = 0) {
  c.save(); c.translate(x, y); c.rotate(turn); c.scale(s, s);
  c.beginPath();
  c.moveTo(30, 0); c.quadraticCurveTo(26, -5, 14, -5); c.lineTo(4, -5); c.lineTo(-10, -26); c.lineTo(-17, -26); c.lineTo(-9, -5); c.lineTo(-22, -4); c.lineTo(-28, -12); c.lineTo(-33, -12);
  c.lineTo(-29, 0); c.lineTo(-33, 12); c.lineTo(-28, 12); c.lineTo(-22, 4); c.lineTo(-9, 5); c.lineTo(-17, 26); c.lineTo(-10, 26); c.lineTo(4, 5); c.lineTo(14, 5); c.quadraticCurveTo(26, 5, 30, 0);
  c.fill(); c.restore();
}

function portrait(c: C, x: number, y: number, w: number, h: number) {
  c.save();
  c.beginPath(); c.roundRect(x, y, w, h, 12); c.clip();
  c.fillStyle = "#cfdbe6"; c.fillRect(x, y, w, h);
  const cx = x + w / 2;
  c.fillStyle = "#29384f"; c.beginPath(); c.ellipse(cx, y + h * 0.4, w * 0.27, h * 0.27, 0, 0, 7); c.fill();
  c.fillStyle = "#c98f69"; c.fillRect(cx - w * 0.09, y + h * 0.55, w * 0.18, h * 0.2);
  c.beginPath(); c.ellipse(cx, y + h * 0.43, w * 0.2, h * 0.21, 0, 0, 7); c.fill();
  c.fillStyle = "#29384f"; c.beginPath(); c.ellipse(cx, y + h * 0.27, w * 0.23, h * 0.1, 0, 0, 7); c.fill();
  c.fillStyle = GREEN; c.beginPath(); c.ellipse(cx, y + h * 1.02, w * 0.44, h * 0.31, 0, 0, 7); c.fill();
  c.fillStyle = "#fff"; c.beginPath(); c.moveTo(cx - w * 0.12, y + h * 0.73); c.lineTo(cx, y + h * 0.86); c.lineTo(cx + w * 0.12, y + h * 0.73); c.closePath(); c.fill();
  c.restore();
}

function signature(c: C, x: number, y: number, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = "#23407a"; c.lineWidth = 5; c.lineCap = "round";
  c.beginPath(); c.moveTo(0, 10); c.bezierCurveTo(30, -60, 50, -40, 32, 14); c.bezierCurveTo(60, -30, 70, -10, 76, 8); c.bezierCurveTo(90, -26, 104, -16, 108, 6); c.bezierCurveTo(130, -40, 150, 30, 210, -14); c.stroke(); c.restore();
}

/** The page with the photograph. Invented layout: it does not copy any country's passport. */
export function identityPage(c: C, font: Font, traveller: string | null, places: string[]) {
  c.fillStyle = "#f3f6ee"; c.fillRect(0, 0, 820, 1130);
  security(c, 820, 1130, ["rgba(72,140,150,0.2)", "rgba(210,130,110,0.16)"]);
  c.fillStyle = INK; c.font = font(44, 760); c.fillText("Passport", 56, 88);
  c.textAlign = "right"; fit(c, traveller ?? "Your country", font, 36, 420, 640); c.fillText(traveller ?? "Your country", 764, 88); c.textAlign = "left";
  c.fillStyle = "rgba(31,51,82,0.5)"; c.fillRect(56, 112, 708, 3);
  portrait(c, 56, 156, 290, 372);
  const rows: [string, string][] = [["Name", "Future Student"], ["Nationality", traveller ?? "Your country"], ["Purpose", "Study abroad"], ["Going to", places.slice(0, 2).join(", ") || "Anywhere"]];
  rows.forEach(([label, value], i) => {
    c.fillStyle = "#5b6b80"; c.font = font(23, 520); c.fillText(label, 388, 184 + i * 96);
    c.fillStyle = INK; fit(c, value, font, 38, 380, 700); c.fillText(value, 388, 226 + i * 96);
  });
  // A second, faint portrait and a foil seal, as on real identity pages.
  c.save(); c.globalAlpha = 0.24; portrait(c, 606, 590, 158, 200); c.restore();
  c.fillStyle = "#5b6b80"; c.font = font(23, 520); c.fillText("Signature", 56, 612); signature(c, 66, 690, 1.35);
  c.fillStyle = "rgba(255,255,255,0.72)"; c.fillRect(0, 860, 820, 270);
  c.fillStyle = "#1d1d1f"; c.font = "500 35px ui-monospace, Menlo, monospace";
  const strip = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "<").padEnd(33, "<").slice(0, 33);
  c.fillText(strip("P<ABROAD<<FUTURE<STUDENT"), 48, 960);
  c.fillText(strip(`2027<<${traveller ?? "YOUR COUNTRY"}<<STUDY`), 48, 1030);
}

/** Letters set around a circle, for round stamps. */
function around(c: C, text: string, radius: number, middle: number, inside = false) {
  const total = c.measureText(text).width / radius;
  let a = middle - (inside ? -1 : 1) * (total / 2);
  for (const ch of text) {
    const step = c.measureText(ch).width / radius;
    a += ((inside ? -1 : 1) * step) / 2;
    c.save(); c.rotate(a); c.translate(0, inside ? radius : -radius); c.fillText(ch, 0, 0); c.restore();
    a += ((inside ? -1 : 1) * step) / 2;
  }
}

function stamp(c: C, font: Font, kind: number, place: string, word: string, x: number, y: number, turn: number, colour: string) {
  // Painted on its own sheet first, so worn patches do not cut through the page.
  const sheet = document.createElement("canvas"); sheet.width = sheet.height = 440;
  const s = sheet.getContext("2d")!;
  s.translate(220, 220); s.strokeStyle = s.fillStyle = colour; s.textAlign = "center"; s.textBaseline = "middle";
  if (kind === 0) {
    s.lineWidth = 9; s.beginPath(); s.arc(0, 0, 166, 0, 7); s.stroke(); s.lineWidth = 4; s.beginPath(); s.arc(0, 0, 112, 0, 7); s.stroke();
    fit(s, place, font, 42, 300, 780); around(s, place, 138, 0); s.font = font(30, 680); around(s, "Entry", 138, 0, true); plane(s, 0, -26, 1.9, -0.5); s.font = font(36, 760); s.fillText(word, 0, 48);
  } else if (kind === 1) {
    s.lineWidth = 9; s.beginPath(); s.roundRect(-196, -98, 392, 196, 26); s.stroke(); s.lineWidth = 3; s.beginPath(); s.roundRect(-180, -82, 360, 164, 16); s.stroke();
    fit(s, place, font, 60, 320, 800); s.fillText(place, 0, -26); s.fillRect(-150, 12, 300, 4); s.font = font(36, 640); s.fillText(word, 0, 48);
  } else {
    s.lineWidth = 9; s.beginPath();
    for (let i = 0; i < 6; i++) s.lineTo(Math.cos((i * Math.PI) / 3) * 192, Math.sin((i * Math.PI) / 3) * 176);
    s.closePath(); s.stroke();
    fit(s, place, font, 54, 270, 800); s.fillText(place, 0, -18); s.font = font(34, 640); s.fillText(word, 0, 42); plane(s, 0, 100, 1.1); plane(s, 0, -100, 1.1);
  }
  s.globalCompositeOperation = "destination-out";
  const next = scatter(kind * 97 + place.length * 13 + 5);
  for (let i = 0; i < 420; i++) { s.globalAlpha = 0.25 + next() * 0.7; s.beginPath(); s.arc(next() * 440 - 220, next() * 440 - 220, 0.8 + next() * 3.1, 0, 7); s.fill(); }
  c.save(); c.translate(x, y); c.rotate(turn); c.globalAlpha = 0.84; c.globalCompositeOperation = "multiply"; c.drawImage(sheet, -220, -220); c.restore();
}

export function visaPage(c: C, font: Font, places: string[], page: number) {
  c.fillStyle = "#f6f2e6"; c.fillRect(0, 0, 820, 1130);
  security(c, 820, 1130, page % 2 ? ["rgba(196,140,90,0.2)", "rgba(110,150,130,0.15)"] : ["rgba(98,130,180,0.2)", "rgba(196,120,120,0.14)"]);
  c.fillStyle = "#77715f"; c.font = font(27, 560); c.fillText("Visas", 48, 66);
  c.textAlign = "right"; c.fillText(String(page), 772, 1090); c.textAlign = "left";
  const first = page === 7;
  const at = (i: number, other: string) => places[first ? i : i + 3] ?? other;
  const spots = first
    ? [[270, 290, -0.16], [548, 560, 0.13], [272, 838, -0.07]]
    : [[540, 270, 0.12], [280, 560, -0.12], [530, 860, 0.08]];
  const words = first ? ["Student", "Student visa", "Residence"] : ["Arrival", "Conference", "Exchange"];
  const others = first ? ["Welcome", "University", "Campus"] : ["Airport", "Research", "Summer"];
  const inks = first ? [RED, BLUE, GREEN] : [GREEN, "#7a4aa8", BLUE];
  // The last page is still mostly empty: there is more travel to come.
  if (page === 9) return stamp(c, font, 0, "Next stop", "Soon", 400, 330, -0.14, "#7a4aa8");
  spots.forEach(([x, y, turn], i) => stamp(c, font, (i + (first ? 0 : 1)) % 3, at(i, others[i]), words[i], x, y, turn, inks[i]));
}

/** One sheet per document. Each has its own layout, so they can be told apart at a glance. */
export function documentSheet(c: C, font: Font, title: string, tint: string, k: number) {
  c.fillStyle = "#ffffff"; c.fillRect(0, 0, 840, 1000);
  c.fillStyle = tint; c.fillRect(0, 0, 840, 118);
  c.fillStyle = INK; c.textBaseline = "middle"; fit(c, title, font, 62, 740, 780); c.fillText(title, 48, 62); c.textBaseline = "alphabetic";
  const grey = "#d3dae3";
  c.fillStyle = grey;
  if (k === 0) {
    portrait(c, 56, 176, 230, 290); c.fillStyle = grey; lines(c, 330, 196, [180, 400, 140, 360, 200, 300], 46, 18); security(c, 840, 1000, ["rgba(72,140,150,0.10)"]); lines(c, 56, 860, [728, 728], 48, 22);
  } else if (k === 1) {
    lines(c, 56, 180, [700, 728, 690, 728, 420], 36); lines(c, 56, 400, [728, 700, 728, 650, 728, 300], 36); lines(c, 56, 660, [700, 728, 690, 500], 36); signature(c, 60, 890, 1.4);
  } else if (k === 2) {
    c.fillStyle = "#edf1f6"; c.fillRect(0, 118, 260, 882); portrait(c, 50, 160, 160, 190); c.fillStyle = grey; lines(c, 50, 390, [160, 120, 150, 110, 160, 130], 40);
    [170, 430, 700].forEach((y) => { c.fillStyle = tint; bar(c, 310, y, 220, 24); c.fillStyle = grey; lines(c, 310, y + 52, [470, 440, 470, 320], 36); });
  } else if (k === 3) {
    c.fillStyle = INK; c.beginPath(); c.moveTo(92, 222); c.lineTo(140, 184); c.lineTo(188, 222); c.fill(); [100, 128, 156].forEach((x) => c.fillRect(x, 228, 18, 46)); c.fillRect(90, 280, 100, 10);
    c.fillStyle = grey; lines(c, 230, 206, [320, 220], 40, 18); lines(c, 56, 350, [728, 700, 728, 690, 728, 700, 420], 38); signature(c, 60, 740, 1.6); lines(c, 56, 800, [260, 180], 34);
  } else if (k === 4) {
    ["A", "A−", "B+", "A", "A", "B", "A−", "A"].forEach((g, i) => { const y = 170 + i * 82; if (i % 2) { c.fillStyle = "#f3f6fa"; c.fillRect(40, y - 14, 760, 82); } c.fillStyle = grey; bar(c, 64, y + 18, 340 + ((i * 67) % 130), 18); c.fillStyle = GREEN; c.font = font(42, 760); c.fillText(g, 700, y + 42); });
    c.strokeStyle = RED; c.lineWidth = 7; c.beginPath(); c.arc(680, 890, 66, 0, 7); c.stroke(); c.beginPath(); c.arc(680, 890, 48, 0, 7); c.stroke();
  } else if (k === 5) {
    lines(c, 56, 180, Array(8).fill(340), 36); lines(c, 444, 180, Array(4).fill(340), 36);
    c.strokeStyle = BLUE; c.lineWidth = 7; c.beginPath(); [0, 40, 24, 90, 74, 150].forEach((v, i) => c.lineTo(470 + i * 58, 560 - v)); c.stroke();
    c.strokeStyle = "#8b97a8"; c.lineWidth = 4; c.beginPath(); c.moveTo(450, 360); c.lineTo(450, 580); c.lineTo(784, 580); c.stroke();
    c.fillStyle = grey; lines(c, 56, 640, Array(8).fill(340), 36); lines(c, 444, 640, Array(8).fill(340), 36);
  } else if (k === 6) {
    [["Listening", 0.86], ["Reading", 0.92], ["Writing", 0.72], ["Speaking", 0.8]].forEach(([name, v], i) => { const y = 200 + i * 130; c.fillStyle = INK; c.font = font(36, 620); c.fillText(name as string, 56, y + 30); c.fillStyle = "#edf1f6"; bar(c, 270, y, 510, 40); c.fillStyle = [GREEN, BLUE, "#d98a1f", "#7a4aa8"][i]; bar(c, 270, y, 510 * (v as number), 40); });
    c.fillStyle = grey; lines(c, 56, 780, [728, 700, 460], 38);
  } else {
    c.strokeStyle = tint; c.lineWidth = 10; c.strokeRect(36, 154, 768, 810); c.fillStyle = grey; lines(c, 160, 220, [520, 520, 520], 44, 18); lines(c, 110, 400, [620, 600, 620, 560], 40);
    c.fillStyle = BLUE; c.beginPath(); c.moveTo(376, 780); c.lineTo(352, 930); c.lineTo(420, 890); c.lineTo(488, 930); c.lineTo(464, 780); c.fill();
    c.fillStyle = "#e9ae2e"; c.beginPath(); for (let i = 0; i < 40; i++) { const r = i % 2 ? 92 : 80; c.lineTo(420 + Math.cos((i * Math.PI) / 20) * r, 740 + Math.sin((i * Math.PI) / 20) * r); } c.fill();
    c.strokeStyle = "#fff"; c.lineWidth = 11; c.beginPath(); c.moveTo(384, 742); c.lineTo(410, 768); c.lineTo(460, 712); c.stroke();
  }
}

/** The letter to a professor. It names the topic the visitor typed. */
export function letterFace(c: C, font: Font, topic: string) {
  c.fillStyle = "#ffffff"; c.fillRect(0, 0, 1000, 700);
  c.fillStyle = INK; c.font = font(66, 740); c.fillText("Dear Professor,", 64, 118);
  c.font = font(44, 520); c.fillText("I read your paper on", 64, 208);
  fit(c, topic, font, 62, 840, 760);
  c.fillStyle = "#f8d26a"; c.beginPath(); c.roundRect(50, 240, c.measureText(topic).width + 34, 92, 14); c.fill();
  c.fillStyle = INK; c.fillText(topic, 66, 306);
  c.font = font(44, 520); c.fillText("and would like to ask about one result.", 64, 398);
  c.fillStyle = "#d3dae3"; lines(c, 64, 450, [860, 700], 40); signature(c, 66, 610, 1.3);
}

/** Paper with the red and blue border of airmail. `inner` fills the middle. */
export function airmail(c: C, w: number, h: number, inner: string) {
  for (let x = -h; x < w + h; x += 96) [RED, "#ffffff", BLUE, "#ffffff"].forEach((colour, i) => {
    c.fillStyle = colour; c.beginPath(); const a = x + i * 24; c.moveTo(a, h); c.lineTo(a + 24, h); c.lineTo(a + 24 + h * 0.6, 0); c.lineTo(a + h * 0.6, 0); c.fill();
  });
  c.fillStyle = inner; c.fillRect(26, 0, w - 52, h - 26);
}

export type TicketText = { from: string; to: string; fromCode: string | null; toCode: string | null; name: string; closes: string; days: number | null };

export function ticketFace(c: C, font: Font, t: TicketText) {
  c.fillStyle = "#fffdf8"; c.fillRect(0, 0, 1240, 800);
  c.fillStyle = INK; c.fillRect(0, 0, 1240, 132);
  c.fillStyle = "#ffffff"; plane(c, 98, 66, 1.35); c.font = font(48, 640); c.fillText("Boarding pass", 164, 83);
  const end = (code: string | null, name: string, x: number, align: CanvasTextAlign) => {
    c.textAlign = align; c.fillStyle = INK;
    if (code) { c.font = font(190, 760); c.fillText(code, x, 340); fit(c, name, font, 44, 420, 540); c.fillStyle = "#5b6b80"; c.fillText(name, x, 402); }
    else { fit(c, name, font, 124, 420, 760); c.fillText(name, x, 330); }
  };
  end(t.fromCode, t.from, 62, "left"); end(t.toCode, t.to, 1178, "right"); c.textAlign = "left";
  c.strokeStyle = "#9aa8ba"; c.lineWidth = 6; c.lineCap = "round"; c.setLineDash([2, 17]); c.beginPath(); c.moveTo(505, 300); c.quadraticCurveTo(620, 170, 735, 300); c.stroke(); c.setLineDash([]);
  c.fillStyle = RED; plane(c, 620, 235, 1.35);
  c.fillStyle = "#e3e6ea"; c.fillRect(62, 462, 1116, 3);
  c.fillStyle = "#5b6b80"; c.font = font(34, 520); c.fillText("Scholarship", 62, 532); c.fillText("Closes", 62, 668);
  c.fillStyle = INK; fit(c, t.name, font, 52, 1110, 680); c.fillText(t.name, 62, 592);
  c.fillStyle = RED; fit(c, t.closes, font, 60, 1110, 760); c.fillText(t.closes, 62, 736);
}

export function ticketStub(c: C, font: Font, t: TicketText) {
  c.fillStyle = "#fffdf8"; c.fillRect(0, 0, 480, 800);
  c.fillStyle = RED; c.fillRect(0, 0, 480, 132);
  c.fillStyle = "#ffffff"; c.textAlign = "center"; c.font = font(48, 640); c.fillText(t.days === null ? "Plan ahead" : "Days left", 240, 83);
  c.fillStyle = INK;
  if (t.days === null) plane(c, 240, 280, 3.6, -0.5);
  else { fit(c, String(t.days), font, 240, 400, 780); c.fillText(String(t.days), 240, 350); }
  c.textAlign = "left";
  // Decorative bars. They hold no data.
  const next = scatter(41);
  for (let x = 60; x < 410;) { const w = 5 + Math.floor(next() * 4) * 4; c.fillRect(x, 440, w, 290); x += w + 6 + Math.floor(next() * 3) * 3; }
}
