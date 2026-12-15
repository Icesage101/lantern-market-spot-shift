// Lantern Market: Spot the Shift
// Every scene is drawn once, in code, from the functions below. Picture B is the
// same drawing with exactly seven declared changes applied. Each change is a row
// in the scene's diffs table (centre + radius in the 800x600 scene space), and the
// drawing code reads the same table's ids, so what the player sees, what a click
// can hit, what a hint pulses and what a screenshot stages can never drift apart.

"use strict";

const W = 800, H = 600;

// Small deterministic scatter so stars, sparkles and leaves sit in the same
// place on both pictures and on every load.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function starPoints(cx, cy, r, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = rot + (i * Math.PI) / 5;
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(" ");
}

function lantern(x, y, color, s = 1) {
  const w = 30 * s, h = 40 * s;
  return `<g>
    <line x1="${x}" y1="${y - h - 26 * s}" x2="${x}" y2="${y - h / 2}" stroke="#2a1a4a" stroke-width="3"/>
    <ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="${h / 2}" fill="${color}"/>
    <ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="${h / 2}" fill="url(#glow)"/>
    <path d="M ${x - w / 2} ${y} Q ${x} ${y + 9 * s} ${x + w / 2} ${y}" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="2.4"/>
    <path d="M ${x - w / 2} ${y - h / 4} Q ${x} ${y - h / 4 + 8 * s} ${x + w / 2} ${y - h / 4}" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="2"/>
    <path d="M ${x - w / 2} ${y + h / 4} Q ${x} ${y + h / 4 + 8 * s} ${x + w / 2} ${y + h / 4}" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="2"/>
    <rect x="${x - 8 * s}" y="${y - h / 2 - 6 * s}" width="${16 * s}" height="${7 * s}" rx="2" fill="#7a4a1e"/>
    <rect x="${x - 8 * s}" y="${y + h / 2 - 1 * s}" width="${16 * s}" height="${7 * s}" rx="2" fill="#7a4a1e"/>
    <line x1="${x}" y1="${y + h / 2 + 6 * s}" x2="${x}" y2="${y + h / 2 + 20 * s}" stroke="#e8b64c" stroke-width="3"/>
    <circle cx="${x}" cy="${y + h / 2 + 24 * s}" r="${4 * s}" fill="#e8b64c"/>
  </g>`;
}

function bunting(x0, y0, x1, y1, sag, colors, skipIndex = -1) {
  const n = 9;
  let out = `<path d="M ${x0} ${y0} Q ${(x0 + x1) / 2} ${Math.max(y0, y1) + sag} ${x1} ${y1}" fill="none" stroke="#1d1238" stroke-width="3"/>`;
  for (let i = 0; i < n; i++) {
    if (i === skipIndex) continue;
    const t = (i + 0.5) / n;
    const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1;
    const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (Math.max(y0, y1) + sag) + t * t * y1;
    const c = colors[i % colors.length];
    out += `<polygon points="${x - 15},${y} ${x + 15},${y} ${x},${y + 34}" fill="${c}" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/>`;
  }
  return out;
}

function crate(x, y, w, h, tone) {
  return `<g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${tone}"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="none" stroke="#5d3a17" stroke-width="4"/>
    <line x1="${x}" y1="${y + h / 3}" x2="${x + w}" y2="${y + h / 3}" stroke="#5d3a17" stroke-width="3"/>
    <line x1="${x}" y1="${y + (2 * h) / 3}" x2="${x + w}" y2="${y + (2 * h) / 3}" stroke="#5d3a17" stroke-width="3"/>
  </g>`;
}

function fish(x, y, color, s = 1, flip = 1) {
  return `<g transform="translate(${x} ${y}) scale(${flip * s} ${s})">
    <path d="M -34 0 Q -8 -17 22 -6 L 38 -18 L 34 0 L 38 18 L 22 6 Q -8 17 -34 0 Z" fill="${color}"/>
    <path d="M -20 -8 Q -6 0 -20 8" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3"/>
    <path d="M -4 -11 Q 10 0 -4 11" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="3"/>
    <circle cx="-24" cy="-3" r="3.6" fill="#14213d"/>
  </g>`;
}

function cat(x, y, tailSide, body = "#6b4fa1", belly = "#9678c9") {
  // tailSide: -1 curls to the cat's left, +1 to its right. One of the shifts.
  const t = tailSide;
  return `<g>
    <path d="M ${x + 26 * t} ${y + 34} Q ${x + 82 * t} ${y + 32} ${x + 76 * t} ${y - 18}
             Q ${x + 72 * t} ${y - 44} ${x + 48 * t} ${y - 42}" fill="none"
          stroke="${body}" stroke-width="17" stroke-linecap="round"/>
    <circle cx="${x + 50 * t}" cy="${y - 42}" r="10" fill="#ffd94d"/>
    <ellipse cx="${x}" cy="${y + 22}" rx="40" ry="34" fill="${body}"/>
    <ellipse cx="${x}" cy="${y + 34}" rx="23" ry="21" fill="${belly}"/>
    <circle cx="${x}" cy="${y - 22}" r="27" fill="${body}"/>
    <polygon points="${x - 24},${y - 38} ${x - 30},${y - 64} ${x - 4},${y - 46}" fill="${body}"/>
    <polygon points="${x + 24},${y - 38} ${x + 30},${y - 64} ${x + 4},${y - 46}" fill="${body}"/>
    <polygon points="${x - 21},${y - 42} ${x - 25},${y - 58} ${x - 9},${y - 46}" fill="#ff9db0"/>
    <polygon points="${x + 21},${y - 42} ${x + 25},${y - 58} ${x + 9},${y - 46}" fill="#ff9db0"/>
    <circle cx="${x - 10}" cy="${y - 24}" r="4" fill="#ffd94d"/>
    <circle cx="${x + 10}" cy="${y - 24}" r="4" fill="#ffd94d"/>
    <polygon points="${x - 4},${y - 13} ${x + 4},${y - 13} ${x},${y - 8}" fill="#ff9db0"/>
    <path d="M ${x - 30} ${y - 12} L ${x - 14} ${y - 11} M ${x + 14} ${y - 11} L ${x + 30} ${y - 12}" stroke="#cdbfe8" stroke-width="2"/>
    <ellipse cx="${x - 24}" cy="${y + 52}" rx="13" ry="7" fill="${body}"/>
    <ellipse cx="${x + 24}" cy="${y + 52}" rx="13" ry="7" fill="${body}"/>
  </g>`;
}

function awning(x, y, w, c1, c2) {
  const n = 8, sw = w / n;
  let out = "";
  for (let i = 0; i < n; i++) {
    out += `<path d="M ${x + i * sw} ${y} L ${x + (i + 1) * sw} ${y} L ${x + (i + 1) * sw - 6} ${y + 44}
             Q ${x + i * sw + sw / 2} ${y + 58} ${x + i * sw + 6} ${y + 44} Z" fill="${i % 2 ? c2 : c1}"/>`;
  }
  return out + `<rect x="${x - 6}" y="${y - 10}" width="${w + 12}" height="13" rx="6" fill="#4a2c14"/>`;
}

function jars(x, y, colors) {
  return colors.map((c, i) => `<g>
    <rect x="${x + i * 44}" y="${y}" width="34" height="46" rx="8" fill="${c}"/>
    <rect x="${x + i * 44 + 5}" y="${y + 7}" width="9" height="30" rx="4" fill="rgba(255,255,255,.4)"/>
    <rect x="${x + i * 44 - 2}" y="${y - 9}" width="38" height="11" rx="4" fill="#7a4a1e"/>
  </g>`).join("");
}

function fruitPile(x, y, color, leaf) {
  const spots = [[0, 0], [34, 2], [68, 0], [17, -26], [51, -26], [34, -50]];
  return spots.map(([dx, dy]) => `<g>
    <circle cx="${x + dx}" cy="${y + dy}" r="19" fill="${color}"/>
    <circle cx="${x + dx - 6}" cy="${y + dy - 7}" r="6" fill="rgba(255,255,255,.45)"/>
    <ellipse cx="${x + dx + 8}" cy="${y + dy - 19}" rx="9" ry="5" fill="${leaf}" transform="rotate(-28 ${x + dx + 8} ${y + dy - 19})"/>
  </g>`).join("");
}

// ---------------------------------------------------------------- scene 1
function drawMarket(v, uid) {
  const B = v === "b";
  const rnd = seeded(20261215);
  let stars = "";
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W, y = rnd() * 240, r = 0.9 + rnd() * 1.9;
    stars += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="#fff3c9" opacity="${(0.35 + rnd() * 0.65).toFixed(2)}"/>`;
  }
  // Rooftop silhouettes with lit windows, behind the stalls.
  let houses = "";
  const roofs = [[-20, 205, 150], [120, 165, 130], [240, 215, 120], [350, 150, 140], [480, 200, 120], [590, 160, 140], [715, 210, 120]];
  for (const [x, top, w] of roofs) {
    houses += `<rect x="${x}" y="${top}" width="${w}" height="${345 - top}" fill="#241647"/>
      <polygon points="${x - 8},${top} ${x + w / 2},${top - 42} ${x + w + 8},${top}" fill="#1a0f38"/>`;
    for (let wy = top + 26; wy < 320; wy += 42) {
      for (let wx = x + 16; wx < x + w - 18; wx += 36) {
        const lit = rnd() > 0.45;
        houses += `<rect x="${wx}" y="${wy}" width="17" height="23" rx="3" fill="${lit ? "#ffcf6e" : "#31205e"}"/>`;
      }
    }
  }
  const flagColors = ["#ff6b6b", "#ffc94d", "#2ee6c8", "#7c5cff", "#ff9f43"];
  return `
  <defs>
    <linearGradient id="sky${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1b1040"/><stop offset=".55" stop-color="#33206e"/>
      <stop offset="1" stop-color="#5a2d82"/>
    </linearGradient>
    <radialGradient id="glow" cx=".38" cy=".34" r=".85">
      <stop offset="0" stop-color="rgba(255,255,255,.5)"/><stop offset=".55" stop-color="rgba(255,255,255,.08)"/>
      <stop offset="1" stop-color="rgba(0,0,0,.16)"/>
    </radialGradient>
    <linearGradient id="ground${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3c2566"/><stop offset="1" stop-color="#221344"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sky${uid})"/>
  ${stars}
  <g>
    <circle cx="688" cy="84" r="52" fill="rgba(255,233,168,.16)"/>
    <circle cx="688" cy="84" r="34" fill="#ffe9a8"/>
    <circle cx="676" cy="74" r="6" fill="#f2d384"/><circle cx="700" cy="96" r="4.5" fill="#f2d384"/>
    <circle cx="${B ? 662 : 714}" cy="72" r="30" fill="#241659"/>
  </g>
  ${houses}
  ${bunting(-10, 108, 400, 84, 96, flagColors, B ? 4 : -1)}
  ${bunting(400, 84, 812, 116, 92, [...flagColors].reverse())}
  <rect y="470" width="${W}" height="130" fill="url(#ground${uid})"/>
  <ellipse cx="400" cy="486" rx="430" ry="26" fill="rgba(255,190,90,.13)"/>
  ${[60, 210, 360, 520, 680].map(x => `<ellipse cx="${x}" cy="${548 + (x % 3) * 12}" rx="52" ry="9" fill="rgba(0,0,0,.22)"/>`).join("")}

  <!-- left stall: preserves and fruit -->
  <rect x="52" y="330" width="14" height="190" fill="#4a2c14"/>
  <rect x="282" y="330" width="14" height="190" fill="#4a2c14"/>
  ${awning(38, 292, 272, "#e8455a", "#fff1d6")}
  <rect x="44" y="452" width="262" height="20" rx="5" fill="#7a4a1e"/>
  <rect x="54" y="472" width="242" height="66" fill="#5d3a17"/>
  ${jars(66, 398, ["#ff9f43", "#e8455a", "#7ac74f", "#b565d8"])}
  ${fruitPile(228, 440, "#ff7847", "#4caf50")}

  <!-- centre noodle stand and its sign -->
  <rect x="330" y="372" width="140" height="150" rx="8" fill="#6b3410"/>
  <rect x="322" y="356" width="156" height="22" rx="8" fill="#8a4d1c"/>
  <g>
    <rect x="306" y="272" width="188" height="62" rx="12" fill="#fff1d6" stroke="#8a4d1c" stroke-width="6"/>
    <circle cx="330" cy="303" r="14" fill="#e8455a"/>
    <path d="M 321 303 Q 330 293 339 303 Q 330 311 321 303" fill="#fff1d6"/>
    <text x="420" y="315" text-anchor="middle" font-family="Trebuchet MS, Verdana, sans-serif"
      font-size="27" font-weight="900" letter-spacing="0.5" fill="#6b3410">${B ? "NOODLEZ" : "NOODLES"}</text>
  </g>
  <g>
    <ellipse cx="372" cy="404" rx="30" ry="13" fill="#f4f6fb"/>
    <path d="M 346 402 Q 372 384 398 402 Q 372 414 346 402" fill="#ffd94d"/>
    <path d="M 358 388 Q 352 372 360 360 M 376 388 Q 370 372 378 360" fill="none" stroke="#cdbfe8" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="438" cy="404" rx="26" ry="11" fill="#f4f6fb"/>
    <path d="M 416 402 Q 438 387 460 402 Q 438 412 416 402" fill="#ff9f43"/>
  </g>
  <rect x="344" y="438" width="112" height="12" rx="5" fill="#4a2c14"/>
  ${[356, 392, 428].map(x => `<rect x="${x}" y="450" width="10" height="52" fill="#4a2c14"/><rect x="${x - 9}" y="444" width="28" height="10" rx="4" fill="#8a4d1c"/>`).join("")}

  <!-- right stall: the fishmonger -->
  <rect x="516" y="330" width="14" height="190" fill="#4a2c14"/>
  <rect x="756" y="330" width="14" height="190" fill="#4a2c14"/>
  ${awning(502, 292, 282, "#159a8c", "#fff1d6")}
  <rect x="508" y="452" width="272" height="20" rx="5" fill="#7a4a1e"/>
  <rect x="518" y="472" width="252" height="66" fill="#5d3a17"/>
  <path d="M 524 448 L 762 448 L 746 414 L 540 414 Z" fill="#bfe9ff"/>
  <path d="M 524 448 L 762 448 L 758 436 L 528 436 Z" fill="#e6f6ff"/>
  ${fish(580, 428, "#5aa9e6", 0.92)}
  ${fish(716, 428, "#f28bb4", 0.92, -1)}
  ${B ? fish(648, 424, "#ffc94d", 0.98) : ""}
  ${jars(540, 356, ["#2ee6c8", "#5aa9e6"])}
  <g transform="translate(712 372)">
    <path d="M -26 34 L 26 34 L 18 74 L -18 74 Z" fill="#8a4d1c"/>
    <circle cx="-12" cy="26" r="14" fill="#ff7847"/><circle cx="12" cy="26" r="14" fill="#ffb03a"/>
    <circle cx="0" cy="12" r="14" fill="#ff6b6b"/>
  </g>

  <!-- hanging lanterns: one of them changes colour -->
  ${lantern(96, 238, "#ffc94d")}
  ${lantern(176, 262, B ? "#2ee6c8" : "#ff5252", 1.12)}
  ${lantern(262, 232, "#b565d8")}
  ${lantern(548, 236, "#ff9f43")}
  ${lantern(632, 264, "#ff6b9d", 1.12)}
  ${lantern(724, 234, "#5aa9e6")}

  <!-- crates, one painted with a star -->
  ${crate(58, 508, 92, 72, "#9a6528")}
  ${crate(150, 522, 84, 58, "#85531f")}
  ${crate(96, 452, 78, 58, "#a87434")}
  ${B ? "" : `<polygon points="${starPoints(135, 481, 19)}" fill="#ffd94d" stroke="#8a4d1c" stroke-width="2"/>`}
  <circle cx="192" cy="550" r="13" fill="#ff7847"/><circle cx="216" cy="556" r="11" fill="#ffb03a"/>

  ${cat(400, 512, B ? 1 : -1)}
  <g>
    <path d="M 596 512 q 10 -34 34 -38 q -4 30 -24 40 Z" fill="#2f9e63"/>
    <path d="M 622 512 q -2 -38 18 -50 q 8 30 -6 50 Z" fill="#37b873"/>
    <path d="M 584 512 L 646 512 L 636 566 L 594 566 Z" fill="#c65b39"/>
    <rect x="580" y="500" width="70" height="15" rx="5" fill="#a84a2d"/>
  </g>
  <g opacity=".92">
    <circle cx="300" cy="478" r="13" fill="#2a1a4a"/>
    <path d="M 286 492 Q 300 484 314 492 L 318 540 L 282 540 Z" fill="#2a1a4a"/>
    <circle cx="502" cy="484" r="12" fill="#2a1a4a"/>
    <path d="M 489 497 Q 502 490 515 497 L 519 542 L 485 542 Z" fill="#2a1a4a"/>
  </g>`;
}

// ---------------------------------------------------------------- scene 2
function gull(x, y, s = 1) {
  return `<path d="M ${x - 22 * s} ${y} Q ${x - 8 * s} ${y - 13 * s} ${x} ${y}
    Q ${x + 8 * s} ${y - 13 * s} ${x + 22 * s} ${y}" fill="none" stroke="#3a2b57"
    stroke-width="${4 * s}" stroke-linecap="round"/>`;
}

function boat(x, y, hull, sail, patch) {
  return `<g>
    <line x1="${x}" y1="${y - 148}" x2="${x}" y2="${y + 6}" stroke="#5d3a17" stroke-width="7"/>
    <path d="M ${x + 6} ${y - 142} L ${x + 6} ${y - 18} L ${x + 86} ${y - 18} Z" fill="${sail}"/>
    <path d="M ${x - 6} ${y - 128} L ${x - 6} ${y - 18} L ${x - 66} ${y - 18} Z" fill="#fff7e8"/>
    ${patch ? `<rect x="${x + 26}" y="${y - 78}" width="30" height="30" rx="4" fill="#e8455a" transform="rotate(8 ${x + 41} ${y - 63})"/>` : ""}
    <path d="M ${x - 92} ${y} L ${x + 98} ${y} L ${x + 70} ${y + 42} L ${x - 62} ${y + 42} Z" fill="${hull}"/>
    <rect x="${x - 92}" y="${y - 8}" width="190" height="12" rx="5" fill="#7a4a1e"/>
    <circle cx="${x - 38}" cy="${y + 20}" r="9" fill="#fff7e8"/>
    <circle cx="${x + 2}" cy="${y + 20}" r="9" fill="#fff7e8"/>
    <circle cx="${x + 42}" cy="${y + 20}" r="9" fill="#fff7e8"/>
  </g>`;
}

function barrel(x, y, tone) {
  return `<g>
    <path d="M ${x - 24} ${y} Q ${x - 30} ${y + 34} ${x - 22} ${y + 68} L ${x + 22} ${y + 68}
             Q ${x + 30} ${y + 34} ${x + 24} ${y} Z" fill="${tone}"/>
    <ellipse cx="${x}" cy="${y}" rx="24" ry="8" fill="#c98d4b"/>
    <path d="M ${x - 27} ${y + 18} Q ${x} ${y + 26} ${x + 27} ${y + 18}" fill="none" stroke="#4a2c14" stroke-width="5"/>
    <path d="M ${x - 27} ${y + 50} Q ${x} ${y + 58} ${x + 27} ${y + 50}" fill="none" stroke="#4a2c14" stroke-width="5"/>
  </g>`;
}

function drawHarbour(v, uid) {
  const B = v === "b";
  const rnd = seeded(777);
  let sparkle = "";
  for (let i = 0; i < 70; i++) {
    const x = rnd() * W, y = 372 + rnd() * 190, w = 14 + rnd() * 42;
    sparkle += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="4" rx="2" fill="#ffe3b3" opacity="${(0.14 + rnd() * 0.4).toFixed(2)}"/>`;
  }
  let houses = "";
  const row = [[8, 268, 92, "#e86a5e"], [104, 244, 84, "#f2a65a"], [192, 276, 96, "#7fb5b5"], [292, 252, 80, "#e8c872"]];
  for (const [x, top, w, c] of row) {
    houses += `<rect x="${x}" y="${top}" width="${w}" height="${368 - top}" fill="${c}"/>
      <polygon points="${x - 7},${top} ${x + w / 2},${top - 40} ${x + w + 7},${top}" fill="#5d3a4a"/>`;
    for (let wy = top + 24; wy < 348; wy += 40) {
      for (let wx = x + 14; wx < x + w - 16; wx += 34) {
        houses += `<rect x="${wx}" y="${wy}" width="17" height="22" rx="3" fill="#fff3d6"/>`;
      }
    }
  }
  return `
  <defs>
    <linearGradient id="sky${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#7c5cff"/><stop offset=".45" stop-color="#e86a92"/>
      <stop offset=".78" stop-color="#ffb03a"/><stop offset="1" stop-color="#ffd97a"/>
    </linearGradient>
    <linearGradient id="sea${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2a7fa8"/><stop offset="1" stop-color="#14456e"/>
    </linearGradient>
    <radialGradient id="glow" cx=".38" cy=".34" r=".85">
      <stop offset="0" stop-color="rgba(255,255,255,.5)"/><stop offset="1" stop-color="rgba(0,0,0,.14)"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="372" fill="url(#sky${uid})"/>
  <circle cx="430" cy="330" r="86" fill="rgba(255,214,120,.35)"/>
  <circle cx="430" cy="330" r="54" fill="#ffe9a8"/>
  ${[[130, 84, 1], [330, 58, 0.8], [590, 96, 1.15]].map(([x, y, s]) => `<g fill="rgba(255,240,230,.85)">
    <ellipse cx="${x}" cy="${y}" rx="${58 * s}" ry="${19 * s}"/>
    <ellipse cx="${x - 34 * s}" cy="${y + 8 * s}" rx="${38 * s}" ry="${14 * s}"/>
    <ellipse cx="${x + 38 * s}" cy="${y + 8 * s}" rx="${42 * s}" ry="${15 * s}"/></g>`).join("")}
  ${gull(150, 150, 1)}${gull(238, 118, 0.8)}${B ? "" : gull(318, 162, 0.92)}
  ${gull(520, 132, 0.85)}${gull(640, 84, 0.7)}
  <path d="M 0 372 L 0 318 Q 180 288 380 330 L 800 356 L 800 372 Z" fill="#4a3566" opacity=".55"/>
  ${houses}
  <!-- one harbour window goes dark -->
  <rect x="118" y="292" width="17" height="22" rx="3" fill="${B ? "#4a3566" : "#fff3d6"}"/>

  <!-- lighthouse: its middle band changes colour -->
  <g>
    <path d="M 636 368 L 652 168 L 700 168 L 716 368 Z" fill="#fff7e8"/>
    <path d="M 649 214 L 703 214 L 707 262 L 645 262 Z" fill="#e8455a"/>
    <path d="M 643 300 L 709 300 L 713 344 L 639 344 Z" fill="${B ? "#7c5cff" : "#e8455a"}"/>
    <rect x="646" y="138" width="60" height="34" rx="6" fill="#2a2a4a"/>
    <rect x="660" y="144" width="32" height="22" rx="4" fill="#ffd94d"/>
    <polygon points="640,140 676,104 712,140" fill="#e8455a"/>
    <rect x="664" y="322" width="24" height="46" rx="10" fill="#2a2a4a"/>
    <path d="M 612 368 Q 676 338 742 368 L 758 396 L 596 396 Z" fill="#3a2b57"/>
  </g>

  <rect y="368" width="${W}" height="232" fill="url(#sea${uid})"/>
  <path d="M 396 372 L 464 372 L 492 600 L 368 600 Z" fill="rgba(255,214,120,.22)"/>
  ${sparkle}
  ${boat(238, 452, "#c6453c", "#ffd97a", B)}
  ${boat(548, 420, "#2a7f8c", "#fff1d6", false)}
  <polygon points="542,272 586,284 542,298" fill="${B ? "#2ee6c8" : "#e8455a"}"/>
  <ellipse cx="238" cy="512" rx="104" ry="13" fill="rgba(255,255,255,.2)"/>
  <ellipse cx="548" cy="478" rx="104" ry="13" fill="rgba(255,255,255,.2)"/>

  <!-- buoy, dock and barrels -->
  <g>
    <path d="M 96 512 L 140 512 L 128 556 L 108 556 Z" fill="${B ? "#ffc94d" : "#e8455a"}"/>
    <rect x="104" y="494" width="28" height="20" rx="5" fill="#fff7e8"/>
    <circle cx="118" cy="486" r="8" fill="#ffd94d"/>
    <ellipse cx="118" cy="564" rx="44" ry="8" fill="rgba(255,255,255,.25)"/>
  </g>
  <g>
    <rect x="430" y="536" width="370" height="20" fill="#7a4a1e"/>
    ${[452, 540, 628, 716].map(x => `<rect x="${x}" y="556" width="16" height="44" fill="#5d3a17"/>`).join("")}
    ${[440, 520, 600, 680, 756].map(x => `<line x1="${x}" y1="536" x2="${x}" y2="556" stroke="#5d3a17" stroke-width="4"/>`).join("")}
  </g>
  ${barrel(486, 462, "#9a6528")}
  ${B ? barrel(566, 462, "#85531f") : ""}
  ${crate(648, 468, 86, 68, "#a87434")}
  ${fish(690, 458, "#5aa9e6", 0.8)}
  ${lantern(764, 452, "#ffc94d", 0.9)}
  <line x1="764" y1="392" x2="764" y2="404" stroke="#2a1a4a" stroke-width="5"/>`;
}

// ---------------------------------------------------------------- scene 3
function leaf(x, y, len, angle, color) {
  return `<path d="M 0 0 Q ${len * 0.42} ${-len * 0.34} ${len} 0 Q ${len * 0.42} ${len * 0.3} 0 0 Z"
    fill="${color}" transform="translate(${x} ${y}) rotate(${angle})"/>`;
}

function potted(x, y, s, pot, flower) {
  let blooms = "";
  const spots = [[-30, -66], [0, -88], [30, -64], [-16, -44], [18, -42]];
  for (const [dx, dy] of spots) {
    blooms += `<line x1="0" y1="-6" x2="${dx}" y2="${dy + 12}" stroke="#2f7a45" stroke-width="4"/>
      <circle cx="${dx}" cy="${dy}" r="14" fill="${flower}"/>
      <circle cx="${dx}" cy="${dy}" r="6" fill="#fff3c9"/>`;
  }
  return `<g transform="translate(${x} ${y}) scale(${s})">
    ${leaf(-6, -16, 52, 168, "#37b873")}${leaf(6, -14, 54, 12, "#2f9e63")}
    ${leaf(0, -26, 48, -78, "#45c47e")}
    ${blooms}
    <path d="M -36 0 L 36 0 L 27 52 L -27 52 Z" fill="${pot}"/>
    <rect x="-40" y="-11" width="80" height="15" rx="5" fill="${pot}"/>
    <rect x="-40" y="-11" width="80" height="15" rx="5" fill="rgba(0,0,0,.14)"/>
  </g>`;
}

function butterfly(x, y, wing) {
  return `<g transform="translate(${x} ${y}) rotate(-14)">
    <ellipse cx="-24" cy="-14" rx="26" ry="16" fill="${wing}" transform="rotate(-32 -24 -14)"/>
    <ellipse cx="24" cy="-14" rx="26" ry="16" fill="${wing}" transform="rotate(32 24 -14)"/>
    <ellipse cx="-19" cy="13" rx="20" ry="13" fill="${wing}" opacity=".78" transform="rotate(26 -19 13)"/>
    <ellipse cx="19" cy="13" rx="20" ry="13" fill="${wing}" opacity=".78" transform="rotate(-26 19 13)"/>
    <circle cx="-26" cy="-16" r="5" fill="#fff7e8"/><circle cx="26" cy="-16" r="5" fill="#fff7e8"/>
    <ellipse cx="0" cy="0" rx="6" ry="24" fill="#3a2b57"/>
    <path d="M -3 -22 Q -16 -38 -24 -40 M 3 -22 Q 16 -38 24 -40" fill="none" stroke="#3a2b57" stroke-width="3" stroke-linecap="round"/>
  </g>`;
}

function mushroom(x, y, s) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M -9 0 L -6 -30 L 6 -30 L 9 0 Z" fill="#fff1d6"/>
    <path d="M -30 -28 Q 0 -66 30 -28 Q 0 -18 -30 -28 Z" fill="#e8455a"/>
    <circle cx="-13" cy="-38" r="5" fill="#fff7e8"/><circle cx="9" cy="-46" r="4" fill="#fff7e8"/>
    <circle cx="17" cy="-33" r="3.4" fill="#fff7e8"/>
  </g>`;
}

function hangingPot(x, y, pot, trailing) {
  return `<g>
    <line x1="${x - 30}" y1="${y - 92}" x2="${x}" y2="${y}" stroke="#5d7a52" stroke-width="3"/>
    <line x1="${x + 30}" y1="${y - 92}" x2="${x}" y2="${y}" stroke="#5d7a52" stroke-width="3"/>
    <line x1="${x}" y1="${y - 104}" x2="${x}" y2="${y}" stroke="#5d7a52" stroke-width="3"/>
    ${leaf(x - 4, y - 6, 56, 196, "#37b873")}${leaf(x + 4, y - 8, 58, -24, "#2f9e63")}
    ${leaf(x, y - 14, 50, -92, "#45c47e")}
    ${trailing ? `
      <path d="M ${x - 30} ${y + 6} Q ${x - 44} ${y + 52} ${x - 34} ${y + 84}" fill="none" stroke="#37b873" stroke-width="5" stroke-linecap="round"/>
      <path d="M ${x + 30} ${y + 6} Q ${x + 46} ${y + 46} ${x + 36} ${y + 72}" fill="none" stroke="#2f9e63" stroke-width="5" stroke-linecap="round"/>
      <circle cx="${x - 36}" cy="${y + 58}" r="8" fill="#45c47e"/>
      <circle cx="${x + 40}" cy="${y + 48}" r="8" fill="#37b873"/>` : ""}
    <path d="M ${x - 38} ${y} L ${x + 38} ${y} L ${x + 28} ${y + 46} L ${x - 28} ${y + 46} Z" fill="${pot}"/>
    <rect x="${x - 42}" y="${y - 10}" width="84" height="14" rx="5" fill="${pot}"/>
    <rect x="${x - 42}" y="${y - 10}" width="84" height="14" rx="5" fill="rgba(0,0,0,.14)"/>
  </g>`;
}

function drawGreenhouse(v, uid) {
  const B = v === "b";
  const rnd = seeded(4242);
  let panes = "";
  for (let i = 0; i <= 6; i++) {
    panes += `<line x1="${i * 133}" y1="0" x2="${i * 133 - 60}" y2="300" stroke="rgba(70,110,90,.5)" stroke-width="7"/>`;
  }
  for (const y of [74, 148, 222, 300]) {
    panes += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="rgba(70,110,90,.45)" stroke-width="6"/>`;
  }
  let grass = "";
  for (let i = 0; i < 60; i++) {
    const x = rnd() * W, y = 520 + rnd() * 74;
    grass += `<path d="M ${x.toFixed(0)} ${y.toFixed(0)} q 3 -16 8 -20" fill="none" stroke="#3f9e5f" stroke-width="3" stroke-linecap="round"/>`;
  }
  return `
  <defs>
    <linearGradient id="sky${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#aee7ff"/><stop offset=".6" stop-color="#d9f6e3"/>
      <stop offset="1" stop-color="#f4ffd9"/>
    </linearGradient>
    <linearGradient id="floor${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#7cc47f"/><stop offset="1" stop-color="#3f7a4d"/>
    </linearGradient>
    <radialGradient id="glow" cx=".38" cy=".34" r=".85">
      <stop offset="0" stop-color="rgba(255,255,255,.5)"/><stop offset="1" stop-color="rgba(0,0,0,.14)"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sky${uid})"/>
  <circle cx="112" cy="86" r="64" fill="rgba(255,224,130,.45)"/>
  <circle cx="112" cy="86" r="42" fill="#ffe082"/>
  ${[[330, 70], [610, 52]].map(([x, y]) => `<g fill="rgba(255,255,255,.9)">
    <ellipse cx="${x}" cy="${y}" rx="62" ry="19"/><ellipse cx="${x + 40}" cy="${y + 9}" rx="44" ry="15"/></g>`).join("")}
  <path d="M 0 300 Q 200 238 420 282 T 800 268 L 800 372 L 0 372 Z" fill="#9ed69a" opacity=".75"/>
  ${panes}
  <rect y="492" width="${W}" height="108" fill="url(#floor${uid})"/>
  <path d="M 300 600 L 372 492 L 452 492 L 540 600 Z" fill="#e8d8ae"/>
  ${[516, 548, 580].map(y => `<line x1="${330 - (y - 492) * 0.28}" y1="${y}" x2="${492 + (y - 492) * 0.42}" y2="${y}" stroke="#cbb887" stroke-width="5"/>`).join("")}
  ${grass}

  <!-- shelves of pots along the back -->
  <rect x="36" y="392" width="330" height="14" rx="5" fill="#8a5a33"/>
  <rect x="52" y="406" width="13" height="88" fill="#6e4525"/>
  <rect x="338" y="406" width="13" height="88" fill="#6e4525"/>
  ${potted(104, 340, 0.92, "#c65b39", B ? "#ffd94d" : "#ff6b9d")}
  ${potted(212, 344, 0.86, "#2a7f8c", "#b565d8")}
  ${potted(314, 340, 0.92, "#e8a13a", "#ff7847")}
  <rect x="470" y="392" width="300" height="14" rx="5" fill="#8a5a33"/>
  <rect x="486" y="406" width="13" height="88" fill="#6e4525"/>
  <rect x="742" y="406" width="13" height="88" fill="#6e4525"/>
  ${potted(540, 344, 0.86, "#7c5cff", "#ff9f43")}
  ${potted(646, 340, 0.92, "#3f9e5f", "#5aa9e6")}
  ${potted(736, 348, 0.78, "#c65b39", "#ff6b9d")}

  <!-- the big plant in the corner grows one more leaf -->
  <g>
    <path d="M 92 560 L 196 560 L 182 492 L 106 492 Z" fill="#a84a2d"/>
    <rect x="86" y="478" width="116" height="20" rx="7" fill="#c65b39"/>
    ${leaf(144, 486, 118, -128, "#2f9e63")}
    ${leaf(144, 486, 128, -88, "#37b873")}
    ${leaf(144, 486, 112, -48, "#2f9e63")}
    ${leaf(144, 486, 96, -162, "#45c47e")}
    ${B ? leaf(144, 486, 104, -18, "#45c47e") : ""}
  </g>

  ${hangingPot(300, 176, "#e8a13a", true)}
  ${hangingPot(472, 150, "#2a7f8c", !B)}
  ${hangingPot(640, 182, "#c65b39", true)}
  ${butterfly(596, 232, B ? "#ff9f43" : "#7c5cff")}

  <!-- striped pot, watering can, mushrooms -->
  <g>
    <path d="M 238 492 L 330 492 L 316 566 L 252 566 Z" fill="#2a7f8c"/>
    ${B ? "" : `<path d="M 244 520 L 324 520 L 320 540 L 248 540 Z" fill="#fff1d6"/>`}
    <rect x="232" y="478" width="104" height="18" rx="7" fill="#1f6572"/>
    ${leaf(284, 482, 74, -140, "#37b873")}${leaf(284, 482, 80, -92, "#45c47e")}
    ${leaf(284, 482, 72, -40, "#2f9e63")}
    <circle cx="252" cy="428" r="13" fill="#ff6b9d"/><circle cx="316" cy="420" r="13" fill="#ffd94d"/>
  </g>
  <g transform="translate(612 516)">
    <path d="M -40 8 L 34 8 L 28 56 L -32 56 Z" fill="${B ? "#ff6b6b" : "#159a8c"}"/>
    <path d="M 34 16 L 78 -16 L 88 -4 L 40 34 Z" fill="${B ? "#e05252" : "#0f7a6d"}"/>
    <circle cx="86" cy="-12" r="11" fill="#8a5a33"/>
    <path d="M -40 12 Q -72 22 -62 48" fill="none" stroke="${B ? "#e05252" : "#0f7a6d"}" stroke-width="9" stroke-linecap="round"/>
    <path d="M -26 8 Q 0 -22 24 8" fill="none" stroke="#5d3a17" stroke-width="7"/>
    <circle cx="-4" cy="32" r="10" fill="rgba(255,255,255,.5)"/>
  </g>
  ${mushroom(712, 574, 1)}
  ${mushroom(748, 580, 0.72)}
  ${B ? mushroom(668, 580, 0.85) : ""}
  ${cat(452, 528, -1, "#8a5a33", "#c98d4b")}`;
}

// ---------------------------------------------------------------- the book
const SCENES = [
  {
    id: "market",
    name: "Lantern Market",
    draw: drawMarket,
    diffs: [
      { id: "moon", label: "The moon turned in the sky", x: 688, y: 84, r: 50 },
      { id: "bunting", label: "A bunting flag is missing", x: 195, y: 166, r: 42 },
      { id: "lantern", label: "One lantern changed colour", x: 176, y: 262, r: 46 },
      { id: "sign", label: "The noodle sign lost its spelling", x: 400, y: 303, r: 60 },
      { id: "fish", label: "An extra fish joined the stall", x: 648, y: 424, r: 46 },
      { id: "crate-star", label: "The painted crate star vanished", x: 135, y: 481, r: 44 },
      { id: "cat-tail", label: "The cat curled its tail the other way", x: 400, y: 512, r: 62 },
    ],
  },
  {
    id: "harbour",
    name: "Harbour Dawn",
    draw: drawHarbour,
    diffs: [
      { id: "gull", label: "A gull flew away", x: 318, y: 162, r: 44 },
      { id: "flag", label: "The mast flag changed colour", x: 564, y: 285, r: 44 },
      { id: "window", label: "A harbour window went dark", x: 126, y: 303, r: 42 },
      { id: "lighthouse", label: "A lighthouse band changed colour", x: 676, y: 322, r: 48 },
      { id: "patch", label: "A patch appeared on the sail", x: 279, y: 389, r: 46 },
      { id: "buoy", label: "The buoy changed colour", x: 118, y: 525, r: 46 },
      { id: "barrel", label: "An extra barrel rolled onto the dock", x: 566, y: 496, r: 48 },
    ],
  },
  {
    id: "greenhouse",
    name: "The Glasshouse",
    draw: drawGreenhouse,
    diffs: [
      { id: "hanging", label: "A hanging plant lost its trailing vines", x: 472, y: 196, r: 56 },
      { id: "butterfly", label: "The butterfly changed its wings", x: 596, y: 232, r: 48 },
      { id: "flowers", label: "One pot of flowers changed colour", x: 104, y: 292, r: 56 },
      { id: "leaf", label: "The big plant grew another leaf", x: 226, y: 452, r: 52 },
      { id: "stripe", label: "The striped pot lost its stripe", x: 284, y: 530, r: 48 },
      { id: "can", label: "The watering can changed colour", x: 612, y: 540, r: 54 },
      { id: "mushroom", label: "An extra mushroom popped up", x: 668, y: 552, r: 44 },
    ],
  },
];
