/** Black-and-white UML / ERD primitives matching the FYP template notation. */

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function svgDoc(w, h, body) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="100%" height="100%" fill="#ffffff"/>
  ${body}
</svg>`;
}

function text(x, y, s, o = {}) {
  const size = o.size || 13;
  const anchor = o.anchor || "start";
  const weight = o.bold ? "700" : "400";
  const style = o.italic ? "italic" : "normal";
  const fill = o.fill || "#000000";
  return `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="${weight}" font-style="${style}" text-anchor="${anchor}" fill="${fill}">${esc(s)}</text>`;
}

function line(x1, y1, x2, y2, o = {}) {
  const dash = o.dash ? ` stroke-dasharray="${o.dash}"` : "";
  const sw = o.sw || 1.4;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width="${sw}" fill="none"${dash}/>`;
}

function rect(x, y, w, h, o = {}) {
  const fill = o.fill || "#ffffff";
  const rx = o.rx || 0;
  const sw = o.sw || 1.5;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" ry="${rx}" fill="${fill}" stroke="#000" stroke-width="${sw}"/>`;
}

function path(d, o = {}) {
  const fill = o.fill === undefined ? "none" : o.fill;
  const sw = o.sw || 1.4;
  const dash = o.dash ? ` stroke-dasharray="${o.dash}"` : "";
  return `<path d="${d}" fill="${fill}" stroke="#000" stroke-width="${sw}"${dash}/>`;
}

/** Open arrow head at (x2,y2) coming from (x1,y1). */
function arrow(x1, y1, x2, y2, o = {}) {
  const sw = o.sw || 1.4;
  const dash = o.dash ? ` stroke-dasharray="${o.dash}"` : "";
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const len = o.head || 9;
  const a = 0.42;
  const x3 = x2 - len * Math.cos(ang - a);
  const y3 = y2 - len * Math.sin(ang - a);
  const x4 = x2 - len * Math.cos(ang + a);
  const y4 = y2 - len * Math.sin(ang + a);
  const fill = o.filled ? "#000" : "none";
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width="${sw}"${dash}/>
    <polygon points="${x2},${y2} ${x3},${y3} ${x4},${y4}" fill="${fill}" stroke="#000" stroke-width="1"/>`;
}

function actor(cx, cy, name) {
  const r = 11;
  const body = [
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="#000" stroke-width="1.5"/>`,
    line(cx, cy + r, cx, cy + r + 24, { sw: 1.5 }),
    line(cx - 16, cy + r + 10, cx + 16, cy + r + 10, { sw: 1.5 }),
    line(cx, cy + r + 24, cx - 14, cy + r + 44, { sw: 1.5 }),
    line(cx, cy + r + 24, cx + 14, cy + r + 44, { sw: 1.5 }),
    text(cx, cy + r + 62, name, { anchor: "middle", size: 13, bold: true }),
  ];
  return body.join("\n");
}

function classBox(x, y, w, name, attrs = [], ops = [], o = {}) {
  const lh = o.lh || 16;
  const nameH = o.stereo ? 40 : 26;
  const attrH = Math.max(attrs.length, 1) * lh + 8;
  const opH = ops.length ? ops.length * lh + 8 : 0;
  const h = nameH + attrH + opH;
  const parts = [rect(x, y, w, h)];
  let ty = y + 18;
  if (o.stereo) {
    parts.push(text(x + w / 2, y + 14, o.stereo, { anchor: "middle", size: 11, italic: true }));
    ty = y + 32;
  }
  parts.push(text(x + w / 2, ty, name, { anchor: "middle", size: 13, bold: true, italic: !!o.abstract }));
  const y1 = y + nameH;
  parts.push(line(x, y1, x + w, y1));
  attrs.forEach((a, i) => {
    parts.push(text(x + 8, y1 + 16 + i * lh, a, { size: 12 }));
  });
  if (!attrs.length) {
    parts.push(text(x + 8, y1 + 16, " ", { size: 12 }));
  }
  if (ops.length) {
    const y2 = y1 + attrH;
    parts.push(line(x, y2, x + w, y2));
    ops.forEach((op, i) => {
      parts.push(text(x + 8, y2 + 16 + i * lh, op, { size: 12 }));
    });
  }
  return { svg: parts.join("\n"), h, w, x, y };
}

function underlineName(cx, y, label) {
  const w = label.length * 6.4;
  return [
    text(cx, y, label, { anchor: "middle", size: 12 }),
    line(cx - w / 2, y + 3, cx + w / 2, y + 3, { sw: 1 }),
  ].join("\n");
}

/** Crow's foot at the end of a horizontal or vertical segment, pointing toward (x2,y2). */
function crow(x1, y1, x2, y2, card) {
  // card: "1" | "01" | "1N" | "0N"
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const ux = Math.cos(ang);
  const uy = Math.sin(ang);
  const px = -uy;
  const py = ux;
  const parts = [];
  const tip = 0;
  const base = 14;
  const bx = x2 - ux * base;
  const by = y2 - uy * base;
  if (card === "1N" || card === "0N") {
    parts.push(line(x2, y2, bx + px * 7, by + py * 7, { sw: 1.3 }));
    parts.push(line(x2, y2, bx - px * 7, by - py * 7, { sw: 1.3 }));
    parts.push(line(x2, y2, bx, by, { sw: 1.3 }));
  }
  const markX = x2 - ux * (card.endsWith("N") ? 18 : 8);
  const markY = y2 - uy * (card.endsWith("N") ? 18 : 8);
  if (card === "1" || card === "1N") {
    parts.push(
      line(markX + px * 6, markY + py * 6, markX - px * 6, markY - py * 6, { sw: 1.4 })
    );
  }
  if (card === "01" || card === "0N") {
    const cx = x2 - ux * (card === "0N" ? 22 : 8);
    const cy = y2 - uy * (card === "0N" ? 22 : 8);
    parts.push(`<circle cx="${cx}" cy="${cy}" r="4" fill="#fff" stroke="#000" stroke-width="1.3"/>`);
    if (card === "01") {
      const bx2 = cx - ux * 8;
      const by2 = cy - uy * 8;
      parts.push(line(bx2 + px * 6, by2 + py * 6, bx2 - px * 6, by2 - py * 6, { sw: 1.3 }));
    }
  }
  return parts.join("\n");
}

function diamond(cx, cy, w, h, label) {
  const d = `M ${cx} ${cy - h / 2} L ${cx + w / 2} ${cy} L ${cx} ${cy + h / 2} L ${cx - w / 2} ${cy} Z`;
  const lines = String(label).split("\n");
  const svg = [
    `<polygon points="${cx},${cy - h / 2} ${cx + w / 2},${cy} ${cx},${cy + h / 2} ${cx - w / 2},${cy}" fill="#fff" stroke="#000" stroke-width="1.4"/>`,
    ...lines.map((ln, i) =>
      text(cx, cy - ((lines.length - 1) * 6) + i * 13 + 4, ln, { anchor: "middle", size: 11, bold: true })
    ),
  ];
  return svg.join("\n");
}

module.exports = {
  esc,
  svgDoc,
  text,
  line,
  rect,
  path,
  arrow,
  actor,
  classBox,
  underlineName,
  crow,
  diamond,
};
