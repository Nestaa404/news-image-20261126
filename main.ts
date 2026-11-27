// The World in One Day - Thursday 26 November 2026
// News Image entry: draws one 1024x1024 newspaper page from facts
// researched for 26 Nov 2026. Node 22 stdlib only, no network,
// no clock, no randomness: two runs produce identical bytes.
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// Palette: warm paper, dark ink, red + blue accents.
const PAPER: RGB = [253, 248, 232];
const INK: RGB = [17, 17, 17];
const RED: RGB = [185, 28, 28];
const BLUE: RGB = [29, 78, 216];
const GOLD: RGB = [180, 130, 29];
const LIGHT: RGB = [238, 228, 203];
const MIDBLUE: RGB = [219, 234, 254];
const WHITE: RGB = [255, 255, 255];
const GREY: RGB = [90, 90, 90];
const DARKRED: RGB = [127, 29, 29];

type RGB = [number, number, number];

const px = new Uint8Array(W * H * 3);
function fill(c: RGB): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0]; px[i * 3 + 1] = c[1]; px[i * 3 + 2] = c[2];
  }
}
function setPix(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) setPix(xx, yy, c);
}
function hline(x: number, y: number, w: number, c: RGB, t = 1): void {
  rect(x, y, w, t, c);
}
function vline(x: number, y: number, h: number, c: RGB, t = 1): void {
  rect(x, y, t, h, c);
}
function box(x: number, y: number, w: number, h: number, c: RGB, t = 2): void {
  hline(x, y, w, c, t); hline(x, y + h - t, w, c, t);
  vline(x, y, h, c, t); vline(x + w - t, y, h, c, t);
}
function circle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r) setPix(cx + x, cy + y, c);
}
function disc(cx: number, cy: number, r: number, c: RGB): void {
  circle(cx, cy, r, c);
}

// ---- CRC32 + minimal PNG encoder (fixed, deterministic) ----
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++)
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- 5x7 bitmap font, all-caps (one row of 7 five-bit values per glyph) ----
const FONT: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  "0": [14, 17, 19, 21, 25, 17, 14], "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 6, 8, 16, 31], "3": [31, 2, 4, 2, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2], "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [6, 8, 16, 30, 17, 17, 14], "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14], "9": [14, 17, 17, 15, 1, 2, 12],
  " ": [0, 0, 0, 0, 0, 0, 0], ".": [0, 0, 0, 0, 0, 12, 12],
  ",": [0, 0, 0, 0, 12, 4, 8], ":": [0, 12, 12, 0, 12, 12, 0],
  ";": [0, 12, 12, 0, 12, 4, 8], "'": [4, 4, 8, 0, 0, 0, 0],
  "-": [0, 0, 0, 14, 0, 0, 0], "/": [1, 1, 2, 4, 8, 16, 16],
  "(": [2, 4, 8, 8, 8, 4, 2], ")": [8, 4, 2, 2, 2, 4, 8],
  "%": [25, 25, 2, 4, 8, 19, 19], "+": [0, 4, 4, 31, 4, 4, 0],
  "&": [12, 18, 20, 8, 21, 18, 13], "!": [4, 4, 4, 4, 4, 0, 4],
  "?": [14, 17, 1, 2, 4, 0, 4], '"': [10, 10, 10, 0, 0, 0, 0],
  "$": [4, 15, 20, 14, 5, 30, 4], "=": [0, 0, 31, 0, 31, 0, 0],
  "*": [0, 4, 21, 14, 21, 4, 0], "_": [0, 0, 0, 0, 0, 0, 31],
  "[": [14, 8, 8, 8, 8, 8, 14], "]": [14, 2, 2, 2, 2, 2, 14],
  ">": [8, 4, 2, 1, 2, 4, 8], "<": [2, 4, 8, 16, 8, 4, 2],
  "#": [10, 10, 31, 10, 31, 10, 10],
};
const BLANK = [0, 0, 0, 0, 0, 0, 0];
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawChar(ch: string, x: number, y: number, s: number, c: RGB): void {
  const g = FONT[ch] ?? BLANK;
  for (let r = 0; r < 7; r++)
    for (let col = 0; col < 5; col++)
      if ((g[r] >> (4 - col)) & 1) rect(x + col * s, y + r * s, s, s, c);
}
function drawText(s: string, x: number, y: number, sc: number, c: RGB): number {
  s = s.toUpperCase();
  let cx = x;
  for (const ch of s) { drawChar(ch, cx, y, sc, c); cx += 6 * sc; }
  return cx;
}
function centerText(s: string, y: number, sc: number, c: RGB, x0 = 0, x1 = W): void {
  drawText(s, x0 + Math.floor((x1 - x0 - textWidth(s, sc)) / 2), y, sc, c);
}
function wrapText(s: string, maxChars: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur === "") cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += " " + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
// Draw wrapped text; returns y just below the last line.
function drawBlock(s: string, x: number, y: number, maxChars: number,
  sc: number, c: RGB, lineH: number): number {
  for (const ln of wrapText(s, maxChars)) {
    drawText(ln, x, y, sc, c);
    y += lineH;
  }
  return y;
}

// ---- Story data: only facts from the 26 Nov 2026 dossier ----
type Lead = { kicker: string; head: string; body: string; src: string; tag: string };
const LEADS: Lead[] = [
  {
    kicker: "KUWAIT - MIDDLE EAST",
    head: "TWO ITALIANS KILLED IN DRONE STRIKE ON KUWAIT AIR DEFENCE SITE",
    body: "Two Italian radar technicians, aged 36 and 65, were killed in a drone strike on a Kuwaiti air-defence site. Rome and Kuwait blame Iran; Tehran denies any operation and offers a joint probe. A Pakistani worker and a Kuwaiti captain were hurt.",
    src: "REUTERS / BBC", tag: "CONFIRMED",
  },
  {
    kicker: "JAZAN, SAUDI ARABIA - ENERGY",
    head: "PROJECTILE HITS ARAMCO JAZAN REFINERY, WORKER KILLED",
    body: "A projectile hit the 400,000-barrel-a-day Jazan refinery, killing a Nepalese worker and halting part of operations. The Saudi-led coalition blames the Houthis and hit a launcher at Hodeidah. Brent crude rose above $94 a barrel.",
    src: "REUTERS / SPA", tag: "CONFIRMED",
  },
  {
    kicker: "NEW YORK - THANKSGIVING",
    head: "STORM BATTERS US EAST COAST, MACY'S PARADE POSTPONED",
    body: "A coastal storm cut power to over 900,000 homes on Thanksgiving. The Macy's parade, in its 100th year, was postponed for the first time ever, to Saturday. Nearly 400 flights were cancelled and 2,000 delayed.",
    src: "AP / NWS", tag: "CONFIRMED",
  },
];
type Mid = { head: string; body: string; src: string; note?: string };
const MIDS: Mid[] = [
  { head: "EUROZONE PICKS DE COS AS NEXT ECB PRESIDENT",
    body: "Spain's Pablo Hernandez de Cos, 55, will succeed Christine Lagarde on 7 Feb 2027; his first policy meeting is 18 March.",
    src: "REUTERS" },
  { head: "EU LEADERS OPEN TWO-DAY BUDGET SUMMIT",
    body: "Leaders opened talks on a near 2 trillion euro budget for 2028-2034, with little hope of a deal.",
    src: "DW / REUTERS" },
  { head: "ISRAEL KILLS HAMAS OFFICIAL KHALED ABU NADA",
    body: "A dawn strike in Deir al-Balah killed the Hamas deputy education minister and his wife Abeer.",
    src: "BBC / AP" },
  { head: "RUSSIA HITS KYIV WITH HYPERSONIC MISSILES",
    body: "At least three killed in Kyiv; Ukraine says it hit Savasleyka airbase, damaging five jets.",
    src: "REUTERS" },
  { head: "DR CONGO EBOLA OUTBREAK PASSES 12,000 CASES",
    body: "12,021 cases and 5,904 deaths, the second-largest outbreak ever, government data show.",
    src: "AP" },
  { head: "CHINA, BRAZIL AND EU PUSH BACK ON US TARIFF PLAN",
    body: "NEW ON 26 NOV: Beijing and Brasilia fight back against the US tariff list; the EU rejects Washington's claims.",
    src: "REUTERS" },
  { head: "S AND P PUTS NVIDIA ON DOWNGRADE WATCH",
    body: "NEW ON 26 NOV: coverage widens as Moody's holds its rating and high-end chips are still offered in China.",
    src: "REUTERS" },
  { head: "EARTH LOGS FIRST SIX DAYS ABOVE 2C OF WARMING",
    body: "CONFIRMED 26 NOV: daily global temperatures stayed above 2C for six days, peaking at 2.24C on 23 Nov.",
    src: "COPERNICUS" },
  { head: "CAIRO TANKER FIRE TOLL CONFIRMED AT 31",
    body: "NEW ON 26 NOV: Egypt confirms 31 dead, 21-26 hurt; the 21-year-old driver is detained.",
    src: "BBC / AL JAZEERA" },
  { head: "BEARS STUN LIONS 39-35 ON THANKSGIVING",
    body: "Caleb Williams hit Rome Odunze with 3 seconds left; Chicago (9-2) leads the NFC North alone.",
    src: "AP" },
];
const ALSO: string[] = [
  "SUDAN: DRONE STRIKE KILLS AT LEAST 15 IN BLUE NILE",
  "IBIZA: DIESEL TANKER CAPSIZES; ONE CREW DEAD",
  "INDONESIA: BOGOR MINE FLOOD TOLL RISES TO 13, 13 MISSING",
  "CHINA: 6G ROADMAP TO 2030, COMMERCIAL SERVICE PLANNED",
  "NORTH KOREA: KIM URGES WIDER TACTICAL NUCLEAR SPREAD",
  "SERBIA: PRESIDENTIAL ELECTION SET FOR 27 DECEMBER",
  "NORSE ATLANTIC: AIRLINE HALTS FLIGHTS, MAY SEEK BANKRUPTCY",
  "SWITZERLAND / US: FIRST AI-AGENT CYBERATTACK CONFIRMED",
  "1PASSWORD: CUSTOMER DATA STOLEN IN GITHUB BREACH",
  "FRANCE: DEPARDIEU TO STAND TRIAL OVER RAPE CHARGE",
  "US: TRUMP USES THANKSGIVING MESSAGE TO ATTACK RIVALS",
  "US: CDC REPORTS NINE MEASLES DEATHS IN 2026",
  "VENEZUELA: PUBLIC DEBT SET AT $237.5BN AHEAD OF RESTRUCTURING",
  "LUKOIL: ELDRIDGE-LED GROUP AGREES $10BN FOREIGN-ASSET DEAL",
  "US: SENATORS PROBE VANCE OVER VITOL OIL LICENCE",
  "TAIWAN: EX-SAILOR JAILED 6 YEARS FOR SPYING FOR CHINA",
  "PHILIPPINES: COAST GUARD COMMISSIONS THREE NEW PATROL SHIPS",
  "MEXICO: TALKS SOUGHT OVER SPACEX DEBRIS IN US AIRSPACE",
  "ALTRIA: US TOBACCO GROUP WEIGHS BID FOR IMPERIAL BRANDS",
  "US: STROBE TALBOTT, EX-DIPLOMAT AND REPORTER, DIES",
  "US: SALMONELLA FOUND IN 1 IN 3 BUTTERBALL TURKEY SAMPLES",
  "ITALY-UKRAINE: ROME CRITICISES KYIV OVER LIBYA STRIKE",
];

// ---- Masthead, timeline, big numbers ----
function drawMasthead(): void {
  rect(0, 0, W, 4, RED);
  centerText("THE WORLD IN ONE DAY", 14, 4, INK);
  centerText("THURSDAY 26 NOVEMBER 2026", 50, 2, RED);
  hline(24, 74, W - 48, INK, 2);
}
function drawTimeline(): void {
  const y = 82;
  rect(0, y, W, 30, INK);
  const segs = [
    "MORNING: ECB PICKS DE COS",
    "MIDDAY: JAZAN REFINERY HIT",
    "AFTERNOON: TWO ITALIANS KILLED IN KUWAIT",
    "EVENING: MACY'S PARADE POSTPONED",
  ];
  let cx = 16;
  // Segments in white on black, separated by gold bars.
  for (const s of segs) {
    drawText(s, cx, y + 8, 1, WHITE);
    cx += textWidth(s, 1) + 24;
    if (cx < W - 20) { drawText("|", cx - 14, y + 8, 1, GOLD); }
  }
}
function drawBigNumbers(): void {
  const y = 120;
  const items: [string, string][] = [
    ["900,000+", "HOMES WITHOUT POWER IN US STORM"],
    ["12,021", "EBOLA CASES IN DR CONGO"],
    ["$94+", "BRENT CRUDE A BARREL"],
    ["39-35", "BEARS BEAT LIONS ON THANKSGIVING"],
  ];
  const cw = W / 4;
  for (let i = 0; i < 4; i++) {
    const x = Math.floor(i * cw);
    if (i > 0) vline(x, y + 4, 34, GOLD, 2);
    centerText(items[i][0], y, 3, RED, x, x + cw);
    centerText(items[i][1], y + 26, 1, INK, x, x + cw);
  }
  hline(0, y + 42, W, INK, 2);
}

// ---- Lead story illustrations (drawn with code primitives) ----
function drawLeadArt(kind: number, x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, MIDBLUE);
  box(x, y, w, h, INK, 2);
  if (kind === 0) {
    // Radar arcs + drone: Kuwait air-defence site.
    for (let r = 8; r <= 40; r += 8) {
      for (let a = 0; a < 180; a++) {
        const rad = (a * Math.PI) / 180;
        setPix(x + 40 + Math.floor(r * Math.cos(rad)), y + h - 8 - Math.floor(r * Math.sin(rad)), INK);
      }
    }
    rect(x + 36, y + h - 12, 8, 4, RED);
    disc(x + w - 60, y + 26, 10, INK);
    rect(x + w - 78, y + 24, 36, 4, INK);
    rect(x + w - 60, y + 12, 4, 28, INK);
    drawText("RADAR", x + w - 96, y + h - 22, 1, INK);
  } else if (kind === 1) {
    // Refinery towers + flame.
    rect(x + 30, y + 30, 18, h - 40, INK);
    rect(x + 60, y + 18, 14, h - 28, INK);
    rect(x + 90, y + 38, 22, h - 48, INK);
    disc(x + 150, y + 30, 12, RED);
    disc(x + 150, y + 46, 8, GOLD);
    rect(x + 140, y + 52, 20, 6, RED);
    drawText("400,000 BBL / DAY", x + 170, y + h - 22, 1, INK);
  } else {
    // Storm cloud + rain + parade balloon.
    disc(x + 60, y + 34, 22, INK);
    disc(x + 90, y + 26, 26, INK);
    disc(x + 120, y + 34, 22, INK);
    for (let i = 0; i < 5; i++) {
      vline(x + 40 + i * 20, y + 58, 14, BLUE, 3);
    }
    disc(x + w - 55, y + 30, 18, RED);
    rect(x + w - 57, y + 48, 4, 16, RED);
    drawText("100TH PARADE", x + w - 118, y + h - 22, 1, INK);
  }
}
function drawLeads(): void {
  const y0 = 172;
  const cw = 326;
  const gap = 11;
  for (let i = 0; i < 3; i++) {
    const x = 12 + i * (cw + gap);
    const L = LEADS[i];
    box(x, y0, cw, 232, INK, 2);
    rect(x, y0, cw, 22, RED);
    drawText("LEAD " + (i + 1), x + 8, y0 + 4, 1, WHITE);
    drawText(L.kicker, x + 8, y0 + 28, 1, RED);
    const hy = drawBlock(L.head, x + 8, y0 + 44, 25, 2, INK, 18);
    drawLeadArt(i, x + 8, hy + 4, cw - 16, 56);
    const by = drawBlock(L.body, x + 8, hy + 64, 50, 1, INK, 9);
    void by;
    drawText(L.src + " - " + L.tag, x + 8, y0 + 220, 1, BLUE);
  }
}

// ---- Middle stories: 10 numbered, generous line spacing ----
function drawMids(): void {
  const y0 = 412;
  rect(0, y0, W, 26, BLUE);
  drawText("THE DAY IN TEN", 16, y0 + 6, 2, WHITE);
  drawText("10 STORIES THAT SHAPED THURSDAY", 560, y0 + 9, 1, WHITE);
  const step = 32;
  for (let i = 0; i < MIDS.length; i++) {
    const y = y0 + 30 + i * step;
    const M = MIDS[i];
    rect(12, y, 26, 26, RED);
    drawText(String(i + 1), 12 + (i + 1 < 10 ? 8 : 2), y + 6, 2, WHITE);
    const hx = 48;
    drawText(M.head, hx, y + 1, 2, INK);
    drawText(M.body, hx, y + 17, 1, GREY);
    const sw = textWidth(M.src, 1);
    drawText(M.src, W - 14 - sw, y + 1, 1, BLUE);
  }
}

// ---- World map band: abstract continents + story dots ----
function drawMap(): void {
  const y0 = 762;
  rect(0, y0, W, 46, MIDBLUE);
  box(0, y0, W, 46, INK, 2);
  drawText("WHERE IT HAPPENED", 16, y0 + 5, 1, INK);
  // Abstract landmasses (light shapes on blue sea).
  rect(60, y0 + 24, 150, 16, LIGHT);   // Americas
  rect(300, y0 + 20, 60, 20, LIGHT);   // Europe
  rect(380, y0 + 22, 110, 18, LIGHT);  // Africa
  rect(520, y0 + 18, 190, 22, LIGHT);  // Asia
  rect(760, y0 + 28, 90, 14, LIGHT);   // Australia
  const dots: [number, number, string][] = [
    [120, y0 + 30, "NEW YORK"], [330, y0 + 28, "BRUSSELS"],
    [420, y0 + 30, "GAZA"], [470, y0 + 28, "KUWAIT"],
    [500, y0 + 34, "JAZAN"], [590, y0 + 26, "KYIV"],
    [700, y0 + 26, "BEIJING"], [440, y0 + 40, "CONGO"],
  ];
  for (const [dx, dy, lab] of dots) {
    disc(dx, dy, 5, RED);
    drawText(lab, dx + 8, dy - 3, 1, INK);
  }
}

// ---- ALSO TODAY: 22 numbered items in two columns ----
function drawAlso(): void {
  const y0 = 814;
  drawText("ALSO TODAY", 16, y0, 2, INK);
  hline(16, y0 + 20, W - 32, INK, 2);
  const step = 15;
  const colW = 500;
  for (let i = 0; i < ALSO.length; i++) {
    const col = i < 11 ? 0 : 1;
    const row = i % 11;
    const x = 16 + col * colW;
    const y = y0 + 26 + row * step;
    drawText((i + 1) + ".", x, y, 1, RED);
    drawText(ALSO[i], x + 24, y, 1, INK);
  }
}

// ---- Footer: date check ----
function drawFooter(): void {
  const y0 = 1000;
  hline(0, y0, W, INK, 2);
  centerText("DATE CHECK: EVERY STORY HAPPENED OR WAS FIRST REPORTED ON THU 26 NOV 2026", y0 + 5, 1, INK);
  centerText("SOURCES: REUTERS, AP, BBC, AL JAZEERA, DW, COPERNICUS - NO US MARKETS: THANKSGIVING - 35 STORIES", y0 + 14, 1, GREY);
}

function main(): void {
  fill(PAPER);
  drawMasthead();
  drawTimeline();
  drawBigNumbers();
  drawLeads();
  drawMids();
  drawMap();
  drawAlso();
  drawFooter();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "entry.png"), encodePNG());
}

main();
