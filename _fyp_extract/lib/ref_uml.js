/** Diagram engine that reproduces the AcademyBridge reference look (PlantUML-style sequence,
 *  UML class, flow-box collaboration / state charts, crow's-foot ERD). */

const FONT = "Arial, Helvetica, sans-serif";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const measure = (s, size, bold) => String(s).length * size * (bold ? 0.6 : 0.54);

function T(x, y, s, o = {}) {
  const { size = 12, bold = false, anchor = "start", fill = "#000", italic = false } = o;
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${bold ? 700 : 400}" font-style="${italic ? "italic" : "normal"}" text-anchor="${anchor}" fill="${fill}">${esc(s)}</text>`;
}
function L(x1, y1, x2, y2, o = {}) {
  const { w = 1, dash = null, color = "#000" } = o;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
}
function R(x, y, w, h, o = {}) {
  const { fill = "#fff", stroke = "#000", sw = 1, rx = 0 } = o;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" ry="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
}
function PL(points, o = {}) {
  const { w = 1, dash = null, color = "#000" } = o;
  return `<polyline points="${points.map((p) => p.join(",")).join(" ")}" fill="none" stroke="${color}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
}
function wrap(w, h, body) {
  return {
    svg: `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#ffffff"/>${body}</svg>`,
    width: w,
    height: h,
  };
}

/** filled arrow head at tip (x,y) pointing along (ux,uy) */
function head(x, y, ux, uy, size = 8, filled = true) {
  const px = -uy;
  const py = ux;
  const bx = x - ux * size;
  const by = y - uy * size;
  const pts = `${x},${y} ${bx + px * size * 0.45},${by + py * size * 0.45} ${bx - px * size * 0.45},${by - py * size * 0.45}`;
  return `<polygon points="${pts}" fill="${filled ? "#000" : "#fff"}" stroke="#000" stroke-width="1"/>`;
}

/* ------------------------------------------------------------------ */
/* Sequence diagram (PlantUML look)                                    */
/* ------------------------------------------------------------------ */
const LAV = "#E2E2F0";

function actorFigure(x, y, label, font) {
  return [
    `<circle cx="${x}" cy="${y + 9}" r="9" fill="${LAV}" stroke="#555" stroke-width="1.3"/>`,
    L(x, y + 18, x, y + 40, { w: 1.3, color: "#555" }),
    L(x - 13, y + 26, x + 13, y + 26, { w: 1.3, color: "#555" }),
    L(x, y + 40, x - 12, y + 56, { w: 1.3, color: "#555" }),
    L(x, y + 40, x + 12, y + 56, { w: 1.3, color: "#555" }),
    T(x, y + 74, label, { size: font, anchor: "middle" }),
  ].join("");
}

function seqDiagram({ participants, messages, numbered = false, footer = false, font = 13, rowH = 34, sepH = 20, minGap = 190 }) {
  const idx = Object.fromEntries(participants.map((p, i) => [p.id, i]));
  const n = participants.length;
  const boxW = participants.map((p) =>
    p.kind === "actor" ? Math.max(70, measure(p.label, font) + 12) : Math.max(74, measure(p.label, font) + 24)
  );
  const gaps = Array(Math.max(n - 1, 0)).fill(minGap);
  const lab = (m) => (numbered ? `${m.n} ` : "") + m.label;
  messages.forEach((m) => {
    if (m.frag) return;
    const a = idx[m.from];
    const b = idx[m.to];
    const need = measure(lab(m), font, numbered) + 44;
    if (a === b) {
      if (a < n - 1) gaps[a] = Math.max(gaps[a], need + 40);
    } else {
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      for (let i = lo; i < hi; i++) gaps[i] = Math.max(gaps[i], need / (hi - lo));
    }
  });
  for (let i = 0; i < n - 1; i++) gaps[i] = Math.max(gaps[i], (boxW[i] + boxW[i + 1]) / 2 + 24);
  const margin = 24;
  const xs = [];
  let cx = margin + boxW[0] / 2;
  xs.push(cx);
  for (let i = 1; i < n; i++) {
    cx += gaps[i - 1];
    xs.push(cx);
  }
  const width = Math.ceil(xs[n - 1] + boxW[n - 1] / 2 + margin);
  const top = 8;
  const headerBottom = top + 90;
  // layout rows
  let y = headerBottom + 34;
  const frames = [];
  const openFrames = [];
  const ys = messages.map((m, i) => {
    if (m.frag === "start") {
      const f = { kind: m.kind, guard: m.guard, y0: y - 22, divs: [], depth: openFrames.length };
      openFrames.push(f);
      frames.push(f);
      y += 30;
      return null;
    }
    if (m.frag === "else") {
      openFrames[openFrames.length - 1].divs.push({ y: y - 20, guard: m.guard });
      y += 24;
      return null;
    }
    if (m.frag === "end") {
      openFrames.pop().y1 = y - 16;
      y += 10;
      return null;
    }
    if (i > 0 && m.sep) y += sepH;
    const cur = y;
    y += m.from === m.to ? rowH + 14 : rowH;
    return cur;
  });
  const yEnd = y + 8;

  const lifelines = [];
  const bars = [];
  const arrows = [];
  const labels = [];
  const actorSpan = participants.map(() => null);
  const openBar = participants.map(() => null);
  const barList = [];
  let group = 0;
  let j = -1;

  messages.forEach((m, i) => {
    if (m.frag) return;
    j += 1;
    if (m.sep) group += 1;
    const a = idx[m.from];
    const b = idx[m.to];
    const yy = ys[i];
    const self = a === b;
    [...new Set([a, b])].forEach((k) => {
      if (participants[k].kind === "actor") {
        if (!actorSpan[k]) actorSpan[k] = [yy - 8, yy + 8];
        actorSpan[k][1] = yy + 8;
        return;
      }
      const end = yy + (self ? 24 : 6);
      const o = openBar[k];
      if (o && o.last === j - 1 && o.group === group) {
        o.y1 = Math.max(o.y1, end);
        o.last = j;
      } else {
        if (o) barList.push(o);
        openBar[k] = { k, y0: yy - 8, y1: end, last: j, group };
      }
    });
    const text = lab(m);
    if (self) {
      const x = xs[a] + 6;
      arrows.push(PL([[x, yy], [x + 36, yy], [x + 36, yy + 16], [x, yy + 16]], { w: 1 }));
      arrows.push(head(x, yy + 16, -1, 0, 8));
      labels.push(T(x + 44, yy + 5, text, { size: font }));
      return;
    }
    const dir = xs[b] > xs[a] ? 1 : -1;
    const sx = xs[a] + dir * 6;
    const tx = xs[b] - dir * 6;
    const ret = m.type === "ret";
    arrows.push(L(sx, yy, tx - dir * 7, yy, { w: 1, dash: ret ? "3 3" : null }));
    arrows.push(head(tx, yy, dir, 0, 8));
    const lx = Math.min(sx, tx) + 12;
    labels.push(T(lx, yy - 6, text, { size: font }));
  });
  openBar.forEach((o) => o && barList.push(o));
  barList.forEach((o) => bars.push(R(xs[o.k] - 6, o.y0, 12, o.y1 - o.y0, { stroke: "#181818", sw: 1 })));
  const frameSvg = [];
  frames.forEach((f) => {
    const x0 = 6 + f.depth * 8;
    const x1 = width - 6 - f.depth * 8;
    frameSvg.push(R(x0, f.y0, x1 - x0, f.y1 - f.y0, { fill: "none", stroke: "#444", sw: 1.1 }));
    const tw = measure(f.kind, font - 1, true) + 16;
    frameSvg.push(`<polygon points="${x0},${f.y0} ${x0 + tw},${f.y0} ${x0 + tw},${f.y0 + 12} ${x0 + tw - 6},${f.y0 + 19} ${x0},${f.y0 + 19}" fill="#EEEEEE" stroke="#444" stroke-width="1"/>`);
    frameSvg.push(T(x0 + 6, f.y0 + 14, f.kind, { size: font - 1, bold: true }));
    frameSvg.push(R(x0 + tw + 4, f.y0 + 2, measure(`[${f.guard}]`, font - 1, true) + 8, 16, { stroke: "none" }), T(x0 + tw + 8, f.y0 + 14, `[${f.guard}]`, { size: font - 1, bold: true }));
    f.divs.forEach((d) => {
      frameSvg.push(L(x0, d.y, x1, d.y, { dash: "6 4", color: "#444" }));
      frameSvg.push(R(x0 + 4, d.y + 2, measure(`[${d.guard}]`, font - 1, true) + 8, 16, { stroke: "none" }), T(x0 + 8, d.y + 14, `[${d.guard}]`, { size: font - 1, bold: true }));
    });
  });
  actorSpan.forEach((sp, k) => {
    if (sp) bars.push(R(xs[k] - 6, sp[0], 12, sp[1] - sp[0], { stroke: "#181818", sw: 1 }));
  });
  participants.forEach((p, k) => {
    lifelines.push(L(xs[k], headerBottom - 2, xs[k], yEnd + (footer ? 8 : 0), { w: 1, dash: "5 5", color: "#6b6b6b" }));
  });

  const heads = [];
  participants.forEach((p, k) => {
    if (p.kind === "actor") heads.push(actorFigure(xs[k], top, p.label, font));
    else {
      const bw = boxW[k];
      heads.push(R(xs[k] - bw / 2, top + 54, bw, 32, { fill: LAV, stroke: "#181818", rx: 5 }));
      heads.push(T(xs[k], top + 74, p.label, { size: font, anchor: "middle" }));
    }
  });
  let height = yEnd + 14;
  if (footer) {
    const fy = yEnd + 12;
    participants.forEach((p, k) => {
      if (p.kind === "actor") heads.push(actorFigure(xs[k], fy, p.label, font));
      else {
        const bw = boxW[k];
        heads.push(R(xs[k] - bw / 2, fy + 2, bw, 32, { fill: LAV, stroke: "#181818", rx: 5 }));
        heads.push(T(xs[k], fy + 22, p.label, { size: font, anchor: "middle" }));
      }
    });
    height = fy + 92;
  }
  return wrap(width, height, lifelines.join("") + bars.join("") + arrows.join("") + labels.join("") + heads.join("") + frameSvg.join(""));
}

/* ------------------------------------------------------------------ */
/* Class diagram                                                       */
/* ------------------------------------------------------------------ */
function classBox(x, y, w, name, attrs = [], methods = []) {
  const lh = 15;
  const head = 24;
  const aH = Math.max(attrs.length, 1) * lh + 8;
  const mH = methods.length ? methods.length * lh + 8 : 0;
  const h = head + aH + mH;
  const p = [R(x, y, w, h, { stroke: "#222", sw: 1 }), T(x + w / 2, y + 16, name, { size: 12, anchor: "middle" })];
  p.push(L(x, y + head, x + w, y + head, { color: "#222" }));
  attrs.forEach((a, i) => p.push(T(x + 6, y + head + 14 + i * lh - 2, a, { size: 11 })));
  if (methods.length) {
    const my = y + head + aH;
    p.push(L(x, my, x + w, my, { color: "#222" }));
    methods.forEach((m, i) => p.push(T(x + 6, my + 14 + i * lh - 2, m, { size: 11 })));
  }
  return { x, y, w, h, cx: x + w / 2, bottom: y + h, right: x + w, svg: p.join("") };
}

function triangle(tipX, tipY, ux, uy) {
  // hollow triangle with tip at (tipX,tipY), pointing along (ux,uy); base behind it
  const len = 14;
  const wd = 8;
  const bx = tipX - ux * len;
  const by = tipY - uy * len;
  const px = -uy;
  const py = ux;
  return `<polygon points="${tipX},${tipY} ${bx + px * wd},${by + py * wd} ${bx - px * wd},${by - py * wd}" fill="#fff" stroke="#222" stroke-width="1"/>`;
}
function diamond(tipX, tipY, ux, uy, filled) {
  // diamond whose outer vertex is at tip, extending back along (ux,uy)
  const len = 18;
  const wd = 6;
  const mx = tipX - ux * (len / 2);
  const my = tipY - uy * (len / 2);
  const bx = tipX - ux * len;
  const by = tipY - uy * len;
  const px = -uy;
  const py = ux;
  return `<polygon points="${tipX},${tipY} ${mx + px * wd},${my + py * wd} ${bx},${by} ${mx - px * wd},${my - py * wd}" fill="${filled ? "#222" : "#fff"}" stroke="#222" stroke-width="1"/>`;
}

function mult(s, x, y, anchor = "start") {
  return T(x, y, s, { size: 11, anchor });
}

/** axis-aligned association; kind: null | 'comp' | 'agg' ; whole at p1 */
function assoc(p1, p2, m1, m2, kind) {
  const vertical = Math.abs(p1[0] - p2[0]) < 0.5;
  const out = [];
  if (vertical) {
    const dir = p2[1] > p1[1] ? 1 : -1;
    const off = kind ? 18 : 0;
    out.push(L(p1[0], p1[1] + dir * off, p2[0], p2[1], { color: "#222" }));
    if (kind) out.push(diamond(p1[0], p1[1], 0, -dir, kind === "comp"));
    out.push(mult(m1, p1[0] + 6, p1[1] + dir * (off + (dir > 0 ? 12 : -4))));
    out.push(mult(m2, p2[0] + 6, p2[1] - dir * (dir > 0 ? 6 : -12)));
  } else {
    const dir = p2[0] > p1[0] ? 1 : -1;
    const off = kind ? 18 : 0;
    out.push(L(p1[0] + dir * off, p1[1], p2[0], p2[1], { color: "#222" }));
    if (kind) out.push(diamond(p1[0], p1[1], -dir, 0, kind === "comp"));
    out.push(mult(m1, p1[0] + dir * (off + 4) - (dir < 0 ? 18 : 0), p1[1] - 5));
    out.push(mult(m2, p2[0] - dir * 4 - (dir > 0 ? 22 : 0), p2[1] + (kind ? 15 : -5)));
  }
  return out.join("");
}

function buildClassDiagram(design) {
  const W = design ? 250 : 184;
  const TW = design ? 300 : 270;
  const gap = 46;
  const m = (arr) => (design ? arr : []);
  const defs = {
    User: [
      ["+userId: string", "+fullName: string", "+email: string", "+phone: string", "+passwordHash: string", "+role: UserRole", "+status: UserStatus", "+fcmTokens: string[]"],
      m(["+register(): User", "+login(): Session", "+logout(): void", "+updateProfile(): void"]),
    ],
    Customer: [[], m(["+createDispatch(): DispatchRequest", "+selectRoute(routeId): void", "+proposeFare(amount): void", "+cancelDispatch(): void", "+payTrip(method): Payment"])],
    Driver: [
      ["+licenseNumber: string", "+vehiclePlate: string", "+isAvailable: boolean", "+docsUrls: string[]", "+adminNotes: string"],
      m(["+respondWillingness(accept): void", "+updateTripStatus(status): void", "+publishLocation(lat, lng): void", "+confirmCash(tripId): void"]),
    ],
    Administrator: [[], m(["+reviewRequest(id): void", "+rejectRequest(id, reason): void", "+inquireWillingness(driverId): void", "+assignDriver(driverId): Trip", "+manageRates(): void", "+adjustLedger(id, reason): void"])],
    TruckType: [["+typeId: string", "+code: string", "+name: string", "+capacity: string", "+isActive: boolean"], m(["+currentRate(): BaseRate", "+deactivate(): void"])],
    BaseRate: [["+rateId: string", "+amountCents: int", "+effectiveFrom: DateTime"], m(["+isEffective(date): boolean"])],
    DispatchRequest: [
      ["+requestId: string", "+status: DispatchStatus", "+truckCount: int", "+pickupAddress: string", "+dropoffAddress: string", "+pickupAt: DateTime", "+lockedBaseRateCents: int", "+paymentMethod: PaymentMethod", "+rejectionReason: string"],
      m(["+lockRate(): void", "+submitForReview(): void", "+approve(): void", "+reject(reason): void", "+cancel(): void"]),
    ],
    RouteOption: [["+routeId: string", "+distanceMeters: int", "+durationSeconds: int", "+aiCostCents: int", "+isRecommended: boolean", "+isSelected: boolean"], m(["+select(): void"])],
    Trip: [
      ["+tripId: string", "+status: TripStatus", "+finalBillCents: int", "+lastLat: double", "+lastLng: double", "+lastLocationAt: DateTime", "+startedAt: DateTime", "+completedAt: DateTime"],
      m(["+advance(status): void", "+computeFinalBill(): int", "+updateLocation(lat, lng): void"]),
    ],
    Payment: [
      ["+paymentId: string", "+provider: PaymentProvider", "+status: PaymentStatus", "+amountCents: int", "+currency: string", "+stripeSessionId: string", "+idempotencyKey: string"],
      m(["+createIntent(): void", "+markPaid(): void", "+confirmCash(): void"]),
    ],
    CommissionLedger: [
      ["+ledgerId: string", "+expectedCents: int", "+collectedCents: int", "+pendingCents: int", "+commissionPercent: int", "+adminConfirmedAt: DateTime"],
      m(["+computeExpected(): int", "+confirm(): void", "+adjust(reason): void"]),
    ],
    ChatThread: [["+threadId: string", "+type: ChatThreadType"], m(["+addParticipant(user): void", "+isLocked(): boolean"])],
    ChatMessage: [["+messageId: string", "+type: MessageType", "+body: string", "+mediaUrl: URL", "+reported: boolean", "+createdAt: DateTime"], m(["+uploadMedia(file): URL", "+send(): void", "+report(): void"])],
    AuditLog: [["+auditId: string", "+action: string", "+entityType: string", "+entityId: string", "+createdAt: DateTime"], m(["+write(action): void"])],
  };
  const dims = {};
  Object.entries(defs).forEach(([k, [a, me]]) => {
    const lh = 15;
    dims[k] = 24 + Math.max(a.length, 1) * lh + 8 + (me.length ? me.length * lh + 8 : 0);
  });
  // x positions
  const xTruck = 20;
  const xCust = xTruck + W + gap;
  const xTrip = xCust + W + gap;
  const xDriver = xTrip + (TW - W) / 2;
  const xPay = xTrip + TW + gap;
  const xAdmin = xPay + W + gap;
  const attachRight = xTrip + TW - 20;
  const xChat = xTrip + W + 30;
  const attachLedger = xTrip + 60;
  const xUser = (xCust + W / 2 + xAdmin + W / 2) / 2 - W / 2;
  // rows
  const r0 = 20;
  const r1 = r0 + dims.User + 95;
  const r2 = r1 + Math.max(dims.Customer, dims.Driver, dims.Administrator) + 70;
  const r3 = r2 + Math.max(dims.TruckType, dims.DispatchRequest, dims.Trip, dims.Payment, dims.AuditLog) + 70;
  const r4 = r3 + Math.max(dims.BaseRate, dims.RouteOption, dims.CommissionLedger, dims.ChatThread) + 60;
  const B = {};
  const place = (k, x, y, w) => {
    B[k] = classBox(x, y, w || W, k === "ChatMessage" ? "ChatMessage" : k, defs[k][0], defs[k][1]);
  };
  place("User", xUser, r0);
  place("Customer", xCust, r1);
  place("Driver", xDriver, r1);
  place("Administrator", xAdmin, r1);
  place("TruckType", xTruck, r2);
  place("DispatchRequest", xCust, r2);
  place("Trip", xTrip, r2, TW);
  place("Payment", xPay, r2);
  place("AuditLog", xAdmin, r2);
  place("BaseRate", xTruck, r3);
  place("RouteOption", xCust, r3);
  place("CommissionLedger", xTrip, r3);
  place("ChatThread", xChat, r3);
  place("ChatMessage", xChat, r4);
  const width = Math.ceil(xAdmin + W + 24);
  const height = Math.ceil(r4 + dims.ChatMessage + 24);
  const parts = Object.values(B).map((b) => b.svg);

  // generalisation tree
  const u = B.User;
  const busY = u.bottom + 48;
  parts.push(triangle(u.cx, u.bottom, 0, -1).replace(/points="([^"]+)"/, (s) => s));
  parts.push(L(u.cx, u.bottom + 14, u.cx, busY, { color: "#222" }));
  const subs = [B.Customer, B.Driver, B.Administrator];
  const minX = Math.min(...subs.map((s) => s.cx));
  const maxX = Math.max(...subs.map((s) => s.cx));
  parts.push(L(minX, busY, maxX, busY, { color: "#222" }));
  subs.forEach((s) => parts.push(L(s.cx, busY, s.cx, s.y, { color: "#222" })));

  const y2 = r2 + 44;
  parts.push(assoc([B.Customer.cx, B.Customer.bottom], [B.DispatchRequest.cx, B.DispatchRequest.y], "1", "*"));
  parts.push(assoc([B.Driver.cx, B.Driver.bottom], [B.Trip.cx, B.Trip.y], "1", "*"));
  parts.push(assoc([B.Administrator.cx, B.Administrator.bottom], [B.AuditLog.cx, B.AuditLog.y], "1", "*"));
  parts.push(assoc([B.TruckType.right, y2], [B.DispatchRequest.x, y2], "1", "*"));
  parts.push(assoc([B.DispatchRequest.right, y2], [B.Trip.x, y2], "1", "0..1"));
  parts.push(assoc([B.Trip.right, y2], [B.Payment.x, y2], "1", "0..*", "agg"));
  parts.push(assoc([B.TruckType.cx, B.TruckType.bottom], [B.BaseRate.cx, B.BaseRate.y], "1", "*"));
  parts.push(assoc([B.DispatchRequest.cx, B.DispatchRequest.bottom], [B.RouteOption.cx, B.RouteOption.y], "1", "1..*", "comp"));
  parts.push(assoc([attachLedger, B.Trip.bottom], [attachLedger, B.CommissionLedger.y], "1", "0..1"));
  parts.push(assoc([attachRight, B.Trip.bottom], [attachRight, B.ChatThread.y], "1", "*", "agg"));
  parts.push(assoc([B.ChatThread.cx, B.ChatThread.bottom], [B.ChatThread.cx, B.ChatMessage.y], "1", "*", "comp"));
  return wrap(width, height, parts.join(""));
}

/* ------------------------------------------------------------------ */
/* Flow-box diagrams: collaboration & state chart                      */
/* ------------------------------------------------------------------ */
function wrapLabel(s, n = 15) {
  const words = s.split(" ");
  const lines = [];
  let cur = "";
  words.forEach((w) => {
    if ((cur + " " + w).trim().length > n && cur) {
      lines.push(cur);
      cur = w;
    } else cur = (cur + " " + w).trim();
  });
  if (cur) lines.push(cur);
  return lines;
}

function flowBox(cx, cy, label, bold) {
  const lines = wrapLabel(label);
  const w = 118;
  const h = Math.max(32, 14 + lines.length * 13);
  const p = [R(cx - w / 2, cy - h / 2, w, h, { stroke: "#222", sw: 1.1 })];
  lines.forEach((ln, i) => p.push(T(cx, cy - ((lines.length - 1) * 13) / 2 + i * 13 + 4, ln, { size: 11, anchor: "middle", bold: !!bold })));
  return { cx, cy, w, h, x: cx - w / 2, y: cy - h / 2, svg: p.join("") };
}

/** items: [{label, call, verb, side:'up'|'down', kids:[{label,call,verb,kids}]}] */
function flowDiagram(spec, mode) {
  // numbering: dashboard children 3.k in given order (profile last)
  const items = spec.items.slice();
  const lab = (e) => (mode === "state" ? e.verb : e.num + " " + e.call);
  let k = 0;
  const walk = (node, prefix) => {
    node.num = prefix;
    (node.kids || []).forEach((kid, i) => walk(kid, `${prefix}.${i + 1}`));
  };
  items.forEach((it) => {
    k += 1;
    walk(it, `2.${k}`);
  });
  const profile = {
    label: "Profile",
    call: "Profile()",
    verb: "Views",
    kids: [
      { label: "Edit Profile", call: "EditProfile()", verb: "Edits", kids: [] },
      { label: "Logout", call: "Logout()", verb: "Logs out", kids: [] },
    ],
  };
  walk(profile, `2.${k + 1}`);

  const colW = 140;
  const stepY = 112;
  const sizeOf = (node) => {
    const kids = node.kids || [];
    node.tw = kids.length ? Math.max(colW, kids.reduce((a, c) => a + sizeOf(c), 0)) : colW;
    return node.tw;
  };
  items.forEach(sizeOf);
  const ups = items.filter((i) => i.side === "up");
  const downs = items.filter((i) => i.side !== "up");
  const sumW = (a) => a.reduce((s, i) => s + i.tw, 0);
  const rowsW = Math.max(sumW(ups), sumW(downs), 200);
  const dashX = 440;
  const dashY = 0;
  const rowStart = dashX - 40;
  const parts = [];
  const bounds = { minX: 1e9, maxX: -1e9, minY: 1e9, maxY: -1e9 };
  const track = (b) => {
    bounds.minX = Math.min(bounds.minX, b.x);
    bounds.maxX = Math.max(bounds.maxX, b.x + b.w);
    bounds.minY = Math.min(bounds.minY, b.y);
    bounds.maxY = Math.max(bounds.maxY, b.y + b.h);
  };
  const boxes = [];
  const edges = [];
  const mk = (cx, cy, label, bold) => {
    const b = flowBox(cx, cy, label, bold);
    track(b);
    boxes.push(b);
    return b;
  };
  // chain
  const actor = mk(dashX - 520, dashY, spec.actor, false);
  const system = mk(dashX - 260, dashY, "System", false);
  const dash = mk(dashX, dashY, "Dashboard", false);
  const hEdge = (a, b, text, dyLabel = -8) => {
    const y = a.cy;
    edges.push(L(a.x + a.w, y, b.x - 7, y, { color: "#222" }) + head(b.x, y, 1, 0, 7));
    edges.push(T((a.x + a.w + b.x) / 2, y + dyLabel, text, { size: 9.5, bold: true, anchor: "middle" }));
  };
  hEdge(actor, system, mode === "state" ? "Logs in" : "1. Login()");
  hEdge(system, dash, mode === "state" ? "Dashboard" : "2. ViewDashboard()");

  const layoutRow = (list, dir) => {
    let x = rowStart;
    list.forEach((node) => {
      placeSubtree(node, x, 1, dir, dash);
      x += node.tw;
    });
  };
  function placeSubtree(node, x0, level, dir, parent) {
    const kids = node.kids || [];
    let cx;
    if (kids.length) {
      let xx = x0;
      kids.forEach((c) => {
        c.cxTmp = null;
      });
      // place kids first to get their centres
      const kidBoxes = [];
      kids.forEach((c) => {
        const cb = placeSubtree(c, xx, level + 1, dir, null);
        kidBoxes.push(cb);
        xx += c.tw;
      });
      cx = (kidBoxes[0].cx + kidBoxes[kidBoxes.length - 1].cx) / 2;
      const b = mk(cx, dashY + dir * level * stepY, node.label, true);
      node.box = b;
      kidBoxes.forEach((cb, i) => connect(b, cb, kids[i], dir));
      if (parent) connect(parent, b, node, dir, true);
      return b;
    }
    cx = x0 + node.tw / 2;
    const b = mk(cx, dashY + dir * level * stepY, node.label, true);
    node.box = b;
    if (parent) connect(parent, b, node, dir, true);
    return b;
  }
  function connect(pb, cb, node, dir) {
    // dir -1: up (parent below child) ; +1: down
    const py = dir === 1 ? pb.y + pb.h : pb.y;
    const cyEdge = dir === 1 ? cb.y : cb.y + cb.h;
    const busY = (py + cyEdge) / 2;
    const text = lab(node);
    const tipY = cyEdge;
    const sgn = dir === 1 ? 1 : -1;
    const pts = Math.abs(pb.cx - cb.cx) < 1 ? [[pb.cx, py], [cb.cx, tipY - sgn * 7]] : [[pb.cx, py], [pb.cx, busY], [cb.cx, busY], [cb.cx, tipY - sgn * 7]];
    edges.push(PL(pts, { color: "#222" }) + head(cb.cx, tipY, 0, sgn, 7));
    const ly = Math.abs(pb.cx - cb.cx) < 1 ? (py + tipY) / 2 + 3 : (busY + tipY) / 2 + 3;
    edges.push(T(cb.cx + 5, ly, text, { size: 9.5, bold: true }));
  }
  // dashboard -> level 1 uses its own top/bottom attach, handled by placeSubtree via parent param
  ups.forEach((n) => (n.dir = -1));
  downs.forEach((n) => (n.dir = 1));
  const layoutRowDir = (list, dir) => {
    let x = rowStart;
    list.forEach((node) => {
      placeSubtree(node, x, 1, dir, dash);
      x += node.tw;
    });
  };
  layoutRowDir(ups, -1);
  layoutRowDir(downs, 1);

  // profile to the right
  const profX = rowStart + rowsW + 90;
  const pBox = mk(profX, dashY, "Profile", true);
  const edit = mk(profX, dashY - 100, "Edit Profile", true);
  const logout = mk(profX + 235, dashY, "Logout", true);
  const pn = profile;
  edges.push(L(dash.x + dash.w, dashY, pBox.x - 7, dashY, { color: "#222" }) + head(pBox.x, dashY, 1, 0, 7));
  edges.push(T((dash.x + dash.w + pBox.x) / 2, dashY - 8, lab(pn), { size: 9.5, bold: true, anchor: "middle" }));
  edges.push(L(pBox.cx, pBox.y, edit.cx, edit.y + edit.h + 7, { color: "#222" }) + head(edit.cx, edit.y + edit.h, 0, -1, 7));
  edges.push(T(pBox.cx + 5, dashY - 52, lab(pn.kids[0]), { size: 9.5, bold: true }));
  edges.push(L(pBox.x + pBox.w, dashY, logout.x - 7, dashY, { color: "#222" }) + head(logout.x, dashY, 1, 0, 7));
  edges.push(T((pBox.x + pBox.w + logout.x) / 2, dashY - 8, lab(pn.kids[1]), { size: 9.5, bold: true, anchor: "middle" }));

  let startDot = "";
  let endDot = "";
  if (mode === "state") {
    const sx = actor.x - 70;
    startDot = `<circle cx="${sx}" cy="${dashY}" r="13" fill="#000"/>` + L(sx + 13, dashY, actor.x - 7, dashY, { color: "#222" }) + head(actor.x, dashY, 1, 0, 7);
    const ex = logout.x + logout.w + 70;
    endDot = L(logout.x + logout.w, dashY, ex - 16, dashY, { color: "#222" }) + head(ex - 14, dashY, 1, 0, 7) +
      `<circle cx="${ex}" cy="${dashY}" r="13" fill="#fff" stroke="#000" stroke-width="1.4"/><circle cx="${ex}" cy="${dashY}" r="8" fill="#000"/>`;
    bounds.minX = Math.min(bounds.minX, sx - 14);
    bounds.maxX = Math.max(bounds.maxX, ex + 14);
  }
  const pad = 24;
  const ox = pad - bounds.minX;
  const oy = pad - bounds.minY;
  const w = Math.ceil(bounds.maxX - bounds.minX + pad * 2);
  const h = Math.ceil(bounds.maxY - bounds.minY + pad * 2);
  const body = `<g transform="translate(${ox},${oy})">${edges.join("")}${boxes.map((b) => b.svg).join("")}${startDot}${endDot}</g>`;
  return wrap(w, h, body);
}

/* ------------------------------------------------------------------ */
/* ERD with crow's foot                                                */
/* ------------------------------------------------------------------ */
function table(x, y, w, name, pk, attrs) {
  const lh = 14;
  const head = 24;
  const pkH = pk.length * lh + 8;
  const aH = attrs.length * lh + 8;
  const h = head + pkH + aH;
  const p = [R(x, y, w, h, { stroke: "#222" }), T(x + w / 2, y + 16, name, { size: 12, anchor: "middle", bold: true })];
  p.push(L(x, y + head, x + w, y + head, { color: "#222" }));
  pk.forEach((s, i) => p.push(T(x + 6, y + head + 14 + i * lh - 2, s, { size: 10 })));
  p.push(L(x, y + head + pkH, x + w, y + head + pkH, { color: "#222" }));
  attrs.forEach((s, i) => p.push(T(x + 6, y + head + pkH + 14 + i * lh - 2, s, { size: 10 })));
  return { x, y, w, h, cx: x + w / 2, bottom: y + h, right: x + w, svg: p.join("") };
}

function crowEnd(ex, ey, ux, uy, type) {
  // (ux,uy) unit vector pointing INTO the entity at (ex,ey)
  const px = -uy;
  const py = ux;
  const o = [];
  const bar = (d) => L(ex - ux * d + px * 6, ey - uy * d + py * 6, ex - ux * d - px * 6, ey - uy * d - py * 6, { color: "#222" });
  const circle = (d) => `<circle cx="${ex - ux * d}" cy="${ey - uy * d}" r="4" fill="#fff" stroke="#222" stroke-width="1"/>`;
  const foot = () => {
    const bx = ex - ux * 13;
    const by = ey - uy * 13;
    return [L(ex, ey, bx + px * 7, by + py * 7, { color: "#222" }), L(ex, ey, bx - px * 7, by - py * 7, { color: "#222" }), L(ex, ey, bx, by, { color: "#222" })].join("");
  };
  if (type === "one") o.push(bar(8), bar(13));
  if (type === "zeroOne") o.push(bar(8), circle(15));
  if (type === "zeroMany") o.push(foot(), circle(19));
  if (type === "oneMany") o.push(foot(), bar(18));
  return o.join("");
}
function rel(points, startType, endType) {
  const a = points[0];
  const b = points[1];
  const z = points[points.length - 1];
  const y = points[points.length - 2];
  const u1 = [Math.sign(a[0] - b[0]) || 0, Math.sign(a[1] - b[1]) || 0];
  const u2 = [Math.sign(z[0] - y[0]) || 0, Math.sign(z[1] - y[1]) || 0];
  return PL(points, { color: "#222" }) + crowEnd(a[0], a[1], u1[0], u1[1], startType) + crowEnd(z[0], z[1], u2[0], u2[1], endType);
}

function buildErd() {
  const W = 190;
  const lh = 14;
  const def = {
    users: [["+id : VARCHAR «PK»"], ["+email : VARCHAR", "+phone : VARCHAR", "+passwordHash : VARCHAR", "+fullName : VARCHAR", "+role : ENUM", "+status : ENUM", "+fcmTokens : TEXT[]", "+createdAt : DATETIME"]],
    refresh_tokens: [["+id : VARCHAR «PK»", "+userId : VARCHAR «FK»"], ["+tokenHash : VARCHAR", "+familyId : VARCHAR", "+expiresAt : DATETIME", "+revokedAt : DATETIME"]],
    driver_profiles: [["+id : VARCHAR «PK»", "+userId : VARCHAR «FK»"], ["+licenseNumber : VARCHAR", "+vehiclePlate : VARCHAR", "+isAvailable : BOOLEAN"]],
    audit_logs: [["+id : VARCHAR «PK»", "+actorId : VARCHAR «FK»"], ["+action : VARCHAR", "+entityType : VARCHAR", "+entityId : VARCHAR"]],
    truck_types: [["+id : VARCHAR «PK»"], ["+code : VARCHAR", "+name : VARCHAR", "+capacity : VARCHAR", "+isActive : BOOLEAN"]],
    base_rates: [["+id : VARCHAR «PK»", "+truckTypeId : VARCHAR «FK»"], ["+amountCents : INT", "+effectiveFrom : DATETIME"]],
    dispatch_requests: [["+id : VARCHAR «PK»", "+customerId : VARCHAR «FK»", "+truckTypeId : VARCHAR «FK»"], ["+status : ENUM", "+truckCount : INT", "+pickupAddress : VARCHAR", "+dropoffAddress : VARCHAR", "+lockedBaseRateCents : INT", "+paymentMethod : ENUM", "+rejectionReason : VARCHAR"]],
    route_options: [["+id : VARCHAR «PK»", "+requestId : VARCHAR «FK»"], ["+polyline : TEXT", "+distanceMeters : INT", "+durationSeconds : INT", "+aiCostCents : INT", "+isSelected : BOOLEAN"]],
    trips: [["+id : VARCHAR «PK»", "+requestId : VARCHAR «FK»", "+driverId : VARCHAR «FK»"], ["+status : ENUM", "+finalBillCents : INT", "+lastLat : DOUBLE", "+lastLng : DOUBLE", "+lastLocationAt : DATETIME", "+startedAt : DATETIME", "+completedAt : DATETIME"]],
    commission_ledger: [["+id : VARCHAR «PK»", "+tripId : VARCHAR «FK»", "+driverId : VARCHAR «FK»"], ["+expectedCents : INT", "+collectedCents : INT", "+pendingCents : INT", "+commissionPercent : INT", "+adminConfirmedAt : DATETIME"]],
    payments: [["+id : VARCHAR «PK»", "+requestId : VARCHAR «FK»", "+tripId : VARCHAR «FK»"], ["+provider : ENUM", "+status : ENUM", "+amountCents : INT", "+currency : VARCHAR", "+stripeSessionId : VARCHAR", "+idempotencyKey : VARCHAR"]],
    chat_threads: [["+id : VARCHAR «PK»", "+tripId : VARCHAR «FK»"], ["+type : ENUM", "+createdAt : DATETIME"]],
    messages: [["+id : VARCHAR «PK»", "+threadId : VARCHAR «FK»", "+senderId : VARCHAR «FK»"], ["+type : ENUM", "+body : TEXT", "+mediaUrl : URL", "+reported : BOOLEAN", "+createdAt : DATETIME"]],
    chat_participants: [["+id : VARCHAR «PK»", "+threadId : VARCHAR «FK»", "+userId : VARCHAR «FK»"], ["+joinedAt : DATETIME"]],
  };
  const hOf = (k) => 24 + def[k][0].length * lh + 8 + def[k][1].length * lh + 8;
  const H = Object.fromEntries(Object.keys(def).map((k) => [k, hOf(k)]));
  const r0 = 20;
  const r0b = Math.max(H.users, H.refresh_tokens, H.driver_profiles, H.audit_logs);
  const r1 = r0 + r0b + 90;
  const r1b = Math.max(H.truck_types, H.dispatch_requests, H.trips, H.chat_threads, H.messages);
  const r2 = r1 + r1b + 70;
  const r2b = Math.max(H.base_rates, H.route_options, H.commission_ledger, H.payments, H.chat_participants);
  const B = {};
  const put = (k, x, y, w = W) => (B[k] = table(x, y, w, k, def[k][0], def[k][1]));
  put("refresh_tokens", 260, r0);
  put("users", 500, r0);
  put("driver_profiles", 740, r0);
  put("audit_logs", 980, r0);
  put("truck_types", 20, r1);
  put("dispatch_requests", 260, r1);
  put("trips", 500, r1, 270);
  put("chat_threads", 820, r1);
  put("messages", 1060, r1);
  put("base_rates", 20, r2);
  put("route_options", 260, r2);
  put("commission_ledger", 500, r2);
  put("payments", 720, r2);
  put("chat_participants", 950, r2);
  const width = 1060 + W + 52;
  const height = r2 + r2b + 24;
  const p = Object.values(B).map((b) => b.svg);
  const ya = r0 + 42;
  const yr1 = r1 + 44;
  p.push(rel([[B.users.x, ya], [B.refresh_tokens.right, ya]], "one", "zeroMany"));
  p.push(rel([[B.users.right, ya], [B.driver_profiles.x, ya]], "one", "zeroOne"));
  const busY = r0 + r0b + 38;
  p.push(rel([[B.users.right, r0 + 120], [715, r0 + 120], [715, busY], [B.audit_logs.cx, busY], [B.audit_logs.cx, B.audit_logs.bottom]], "zeroOne", "zeroMany"));
  const mid = (B.users.bottom + r1) / 2;
  p.push(rel([[540, B.users.bottom], [540, mid], [B.dispatch_requests.cx, mid], [B.dispatch_requests.cx, r1]], "one", "zeroMany"));
  p.push(rel([[640, B.users.bottom], [640, r1]], "one", "zeroMany"));
  p.push(rel([[B.truck_types.right, yr1], [B.dispatch_requests.x, yr1]], "one", "zeroMany"));
  p.push(rel([[B.dispatch_requests.right, yr1], [B.trips.x, yr1]], "one", "zeroOne"));
  p.push(rel([[B.trips.right, yr1], [B.chat_threads.x, yr1]], "one", "zeroMany"));
  p.push(rel([[B.chat_threads.right, yr1], [B.messages.x, yr1]], "one", "zeroMany"));
  p.push(rel([[B.truck_types.cx, B.truck_types.bottom], [B.truck_types.cx, r2]], "one", "zeroMany"));
  p.push(rel([[B.dispatch_requests.cx, B.dispatch_requests.bottom], [B.dispatch_requests.cx, r2]], "one", "zeroMany"));
  p.push(rel([[560, B.trips.bottom], [560, r2]], "one", "zeroOne"));
  p.push(rel([[750, B.trips.bottom], [750, r2]], "one", "zeroMany"));
  p.push(rel([[990, B.chat_threads.bottom], [990, r2]], "one", "zeroMany"));
  // additional foreign-key relationships
  p.push(rel([[B.users.right, r0 + 136], [1155, r0 + 136], [1155, r1]], "one", "zeroMany")); // users -> messages (sender)
  p.push(rel([[B.users.right, r0 + 154], [1288, r0 + 154], [1288, r2 + 36], [B.chat_participants.right, r2 + 36]], "one", "zeroMany")); // users -> chat_participants
  p.push(rel([[B.users.x, r0 + 140], [474, r0 + 140], [474, r2 + 36], [B.commission_ledger.x, r2 + 36]], "one", "zeroMany")); // users -> commission_ledger (driver)
  const corr = r1 + r1b + 28;
  p.push(rel([[410, B.dispatch_requests.bottom], [410, corr], [880, corr], [880, r2]], "one", "zeroMany")); // dispatch_requests -> payments
  return wrap(width, height, p.join(""));
}

/* ------------------------------------------------------------------ */
/* Object state machine (UML state chart)                              */
/* ------------------------------------------------------------------ */
/** states: [{id,label,x,y,w?,kind?:'start'|'end'}] (x,y = centre)
 *  transitions: [{from,to,label,x?}] - x forces a vertical edge at that x */
function stateMachine({ states, transitions }) {
  const S = {};
  const parts = [];
  const bounds = { minX: 1e9, maxX: -1e9, minY: 1e9, maxY: -1e9 };
  const grow = (x0, y0, x1, y1) => {
    bounds.minX = Math.min(bounds.minX, x0);
    bounds.maxX = Math.max(bounds.maxX, x1);
    bounds.minY = Math.min(bounds.minY, y0);
    bounds.maxY = Math.max(bounds.maxY, y1);
  };
  states.forEach((s) => {
    if (s.kind === "start" || s.kind === "end") {
      const b = { ...s, w: 26, h: 26 };
      S[s.id] = b;
      parts.push(
        s.kind === "start"
          ? `<circle cx="${s.x}" cy="${s.y}" r="11" fill="#000"/>`
          : `<circle cx="${s.x}" cy="${s.y}" r="12" fill="#fff" stroke="#000" stroke-width="1.4"/><circle cx="${s.x}" cy="${s.y}" r="7" fill="#000"/>`
      );
      grow(s.x - 13, s.y - 13, s.x + 13, s.y + 13);
      return;
    }
    const lines = wrapLabel(s.label, s.wrap || 16);
    const w = s.w || 132;
    const h = Math.max(36, 14 + lines.length * 14);
    S[s.id] = { ...s, w, h };
    parts.push(R(s.x - w / 2, s.y - h / 2, w, h, { stroke: "#222", sw: 1.2, rx: 12 }));
    lines.forEach((ln, i) => parts.push(T(s.x, s.y - ((lines.length - 1) * 15) / 2 + i * 15 + 5, ln, { size: 13, bold: true, anchor: "middle" })));
    grow(s.x - w / 2, s.y - h / 2, s.x + w / 2, s.y + h / 2);
  });
  const edgeR = (s) => (s.kind ? 12 : 0);
  transitions.forEach((t) => {
    const a = S[t.from];
    const b = S[t.to];
    let pts;
    let lx;
    let ly;
    let anchor = "middle";
    if (t.x !== undefined || Math.abs(a.x - b.x) < 1) {
      const x = t.x !== undefined ? t.x : a.x;
      const down = b.y > a.y;
      const y0 = down ? a.y + (a.kind ? 12 : a.h / 2) : a.y - (a.kind ? 12 : a.h / 2);
      const y1 = down ? b.y - (b.kind ? 12 : b.h / 2) : b.y + (b.kind ? 12 : b.h / 2);
      pts = [[x, y0], [x, y1 - (down ? 7 : -7)]];
      parts.push(PL(pts, { color: "#222" }) + head(x, y1, 0, down ? 1 : -1, 7));
      lx = x + 6;
      ly = (y0 + y1) / 2 + 4;
      anchor = "start";
    } else if (Math.abs(a.y - b.y) < 1) {
      const right = b.x > a.x;
      const x0 = right ? a.x + (a.kind ? edgeR(a) : a.w / 2) : a.x - (a.kind ? edgeR(a) : a.w / 2);
      const x1 = right ? b.x - (b.kind ? edgeR(b) : b.w / 2) : b.x + (b.kind ? edgeR(b) : b.w / 2);
      parts.push(L(x0, a.y, x1 - (right ? 7 : -7), a.y, { color: "#222" }) + head(x1, a.y, right ? 1 : -1, 0, 7));
      lx = (x0 + x1) / 2;
      ly = a.y - 7;
    } else {
      // horizontal then vertical
      const right = b.x > a.x;
      const x0 = right ? a.x + a.w / 2 : a.x - a.w / 2;
      const down = b.y > a.y;
      const y1 = down ? b.y - (b.kind ? 12 : b.h / 2) : b.y + (b.kind ? 12 : b.h / 2);
      parts.push(PL([[x0, a.y], [b.x, a.y], [b.x, y1 - (down ? 7 : -7)]], { color: "#222" }) + head(b.x, y1, 0, down ? 1 : -1, 7));
      lx = (x0 + b.x) / 2;
      ly = a.y - 7;
    }
    if (t.lx !== undefined) {
      lx = t.lx;
      ly = t.ly;
      anchor = t.anchor || "start";
    }
    if (t.label) parts.push(T(lx, ly, t.label, { size: 12, anchor, italic: true }));
  });
  const pad = 22;
  const w = Math.ceil(bounds.maxX - bounds.minX + pad * 2 + 60);
  const h = Math.ceil(bounds.maxY - bounds.minY + pad * 2);
  return wrap(w, h, `<g transform="translate(${pad - bounds.minX},${pad - bounds.minY})">${parts.join("")}</g>`);
}

/* ------------------------------------------------------------------ */
/* Collaboration (communication) diagram: object chain with numbered   */
/* message stacks above (forward) and below (return) every link.       */
/* ------------------------------------------------------------------ */
/** objects: [{id,label}] in chain order, plus at most one {id,label,under:parentId}
 *  messages: [[fromId,toId,label]], numbered from start+1 */
function collabDiagram({ objects, messages, start = 0, font = 12 }) {
  const lh = font + 6;
  const BW = 150;
  const BH = 56;
  const main = objects.filter((o) => !o.under);
  const below = objects.find((o) => o.under);
  const idx = {};
  main.forEach((o, i) => (idx[o.id] = i));
  const links = {};
  const linkOf = (f, t) => {
    if (below && (f === below.id || t === below.id)) {
      const k = "v";
      links[k] = links[k] || { fwd: [], ret: [] };
      return [links[k], t === below.id];
    }
    const a = Math.min(idx[f], idx[t]);
    if (Math.abs(idx[f] - idx[t]) !== 1) throw new Error(`no link ${f}-${t}`);
    links[a] = links[a] || { fwd: [], ret: [] };
    return [links[a], idx[f] < idx[t]];
  };
  messages.forEach(([f, t, l], i) => {
    const [lk, fwd] = linkOf(f, t);
    (fwd ? lk.fwd : lk.ret).push(`${start + i + 1}. ${l}`);
  });
  const maxW = (arr) => Math.max(0, ...arr.map((s) => measure(s, font, false)));
  const xs = [];
  let x = 34 + BW / 2;
  main.forEach((o, i) => {
    xs.push(x);
    const lk = links[i];
    const gap = lk ? Math.max(120, maxW([...lk.fwd, ...lk.ret]) + 44) : 120;
    x += BW + gap;
  });
  const hUp = Math.max(0, ...Object.entries(links).filter(([k]) => k !== "v").map(([, l]) => l.fwd.length)) * lh;
  const hDn = Math.max(0, ...Object.entries(links).filter(([k]) => k !== "v").map(([, l]) => l.ret.length)) * lh;
  const y = 28 + hUp + 34;
  const parts = [];
  const box = (cx, cy, label) => {
    const lines = String(label).split("\n");
    parts.push(R(cx - BW / 2 + 4, cy - BH / 2 + 4, BW, BH, { fill: "#9a9a9a", stroke: "none", rx: 3 }));
    parts.push(R(cx - BW / 2, cy - BH / 2, BW, BH, { fill: "#fff", stroke: "#222", sw: 1.4, rx: 3 }));
    lines.forEach((ln, i) => parts.push(T(cx, cy - ((lines.length - 1) * 15) / 2 + i * 15 + 5, ln, { size: font, bold: true, anchor: "middle" })));
  };
  main.forEach((o, i) => {
    box(xs[i], y, o.label);
    const lk = links[i];
    if (!lk || i === main.length - 1) return;
    const x0 = xs[i] + BW / 2;
    const x1 = xs[i + 1] - BW / 2;
    const mid = (x0 + x1) / 2;
    parts.push(L(x0, y, x1, y, { w: 1.2 }));
    if (lk.fwd.length) parts.push(L(mid - 38, y - 11, mid + 30, y - 11, { w: 1.2 }), head(mid + 38, y - 11, 1, 0, 8));
    if (lk.ret.length) parts.push(L(mid - 30, y + 11, mid + 38, y + 11, { w: 1.2 }), head(mid - 38, y + 11, -1, 0, 8));
    lk.fwd.forEach((s, j) => parts.push(T(mid, y - 28 - j * lh, s, { size: font, anchor: "middle" })));
    lk.ret.forEach((s, j) => parts.push(T(mid, y + 38 + j * lh, s, { size: font, anchor: "middle" })));
  });
  let width = xs[xs.length - 1] + BW / 2 + 34;
  let height = y + 38 + hDn + 10;
  if (below && links.v) {
    const px = xs[idx[below.under]];
    const lk = links.v;
    const zoneTop = y + 38 + hDn + 16;
    const n = Math.max(lk.fwd.length, lk.ret.length);
    const by = zoneTop + n * lh + 26 + BH / 2;
    parts.push(L(px, y + BH / 2, px, by - BH / 2, { w: 1.2 }));
    const ay = y + BH / 2 + 14;
    if (lk.fwd.length) parts.push(L(px + 10, ay, px + 10, ay + 34, { w: 1.2 }), head(px + 10, ay + 42, 0, 1, 8));
    if (lk.ret.length) parts.push(L(px - 10, ay + 8, px - 10, ay + 42, { w: 1.2 }), head(px - 10, ay, 0, -1, 8));
    lk.fwd.forEach((s, j) => parts.push(T(px + 18, zoneTop + 12 + j * lh, s, { size: font })));
    lk.ret.forEach((s, j) => parts.push(T(px - 18, zoneTop + 12 + j * lh, s, { size: font, anchor: "end" })));
    box(px, by, below.label);
    width = Math.max(width, px + 18 + maxW(lk.fwd) + 30);
    height = by + BH / 2 + 24;
  }
  return wrap(Math.ceil(width), Math.ceil(height), parts.join(""));
}

/* ------------------------------------------------------------------ */
/* ERD in classic crow's-foot table style (key column + attribute list) */
/* ------------------------------------------------------------------ */
function erdTable(x, y, w, name, rows) {
  const HH = 26;
  const RH = 21;
  const KW = 48;
  const h = HH + rows.length * RH + 6;
  const p = [];
  p.push(R(x, y, w, h, { stroke: "#333", sw: 1.4, rx: 3 }));
  p.push(T(x + w / 2, y + 18, name, { size: 13, bold: true, anchor: "middle" }));
  p.push(L(x, y + HH, x + w, y + HH, { color: "#333", w: 1.2 }));
  p.push(L(x + KW, y + HH, x + KW, y + h, { color: "#333", w: 1.2 }));
  rows.forEach(([k, a], i) => {
    const ty = y + HH + 15 + i * RH;
    if (k) p.push(T(x + KW / 2, ty, k, { size: 12, anchor: "middle" }));
    p.push(T(x + KW + 6, ty, a, { size: 12 }));
  });
  return { x, y, w, h, cx: x + w / 2, right: x + w, bottom: y + h, svg: p.join("") };
}
function crowMark(ex, ey, ux, uy, type) {
  // (ux,uy) unit vector pointing INTO the entity; prongs touch the entity edge
  const px = -uy;
  const py = ux;
  const at = (d) => [ex - ux * d, ey - uy * d];
  const bar = (d) => {
    const [cx, cy] = at(d);
    return L(cx + px * 7, cy + py * 7, cx - px * 7, cy - py * 7, { color: "#222", w: 1.2 });
  };
  const circle = (d) => {
    const [cx, cy] = at(d);
    return `<circle cx="${cx}" cy="${cy}" r="5" fill="#fff" stroke="#222" stroke-width="1.2"/>`;
  };
  const foot = () => {
    const [ax, ay] = at(14);
    return [L(ax, ay, ex + px * 8, ey + py * 8, { color: "#222", w: 1.2 }), L(ax, ay, ex - px * 8, ey - py * 8, { color: "#222", w: 1.2 })].join("");
  };
  if (type === "one") return bar(9) + bar(15);
  if (type === "zeroOne") return bar(9) + circle(20);
  if (type === "zeroMany") return foot() + circle(20);
  if (type === "oneMany") return foot() + bar(18);
  return "";
}
function crowRel(points, startType, endType) {
  const [a, b] = points;
  const z = points[points.length - 1];
  const y = points[points.length - 2];
  return (
    PL(points, { color: "#222", w: 1.2 }) +
    crowMark(a[0], a[1], Math.sign(a[0] - b[0]), Math.sign(a[1] - b[1]), startType) +
    crowMark(z[0], z[1], Math.sign(z[0] - y[0]), Math.sign(z[1] - y[1]), endType)
  );
}
function buildCrowErd() {
  const W = 180;
  const cx = [20, 290, 560, 830, 1100];
  const r0 = 44;
  const pk = (s) => ["PK", s];
  const fk = (s) => ["FK", s];
  const at = (s) => ["", s];
  const spec = {
    refresh_tokens: [0, 0, [pk("id"), fk("userId"), at("tokenHash"), at("familyId"), at("expiresAt"), at("revokedAt")]],
    driver_profiles: [1, 0, [pk("id"), fk("userId"), at("licenseNumber"), at("vehiclePlate"), at("docsUrls"), at("isAvailable"), at("adminNotes")]],
    users: [2, 0, [pk("id"), at("email"), at("phone"), at("passwordHash"), at("fullName"), at("role"), at("status"), at("fcmTokens"), at("createdAt")]],
    audit_logs: [3, 0, [pk("id"), fk("actorId"), at("action"), at("entityType"), at("entityId"), at("metadata"), at("createdAt")]],
    messages: [4, 0, [pk("id"), fk("threadId"), fk("senderId"), at("type"), at("body"), at("mediaUrl"), at("reported"), at("createdAt")]],
    truck_types: [0, 1, [pk("id"), at("code"), at("name"), at("capacity"), at("isActive")]],
    dispatch_requests: [1, 1, [pk("id"), fk("customerId"), fk("truckTypeId"), at("status"), at("truckCount"), at("pickupAddress"), at("dropoffAddress"), at("pickupAt"), at("lockedBaseRateCents"), at("paymentMethod"), at("rejectionReason")]],
    trips: [2, 1, [pk("id"), fk("requestId"), fk("driverId"), at("status"), at("finalBillCents"), at("lastLat"), at("lastLng"), at("lastLocationAt"), at("startedAt"), at("completedAt")]],
    commission_ledger: [3, 1, [pk("id"), fk("tripId"), fk("driverId"), at("expectedCents"), at("collectedCents"), at("pendingCents"), at("commissionPercent"), at("adminConfirmedAt")]],
    chat_threads: [4, 1, [pk("id"), fk("tripId"), at("type"), at("createdAt")]],
    base_rates: [0, 2, [pk("id"), fk("truckTypeId"), at("amountCents"), at("effectiveFrom")]],
    route_options: [1, 2, [pk("id"), fk("requestId"), at("polyline"), at("distanceMeters"), at("durationSeconds"), at("aiCostCents"), at("isRecommended"), at("isSelected")]],
    payments: [2, 2, [pk("id"), fk("requestId"), fk("tripId"), at("provider"), at("status"), at("amountCents"), at("currency"), at("stripeSessionId"), at("idempotencyKey")]],
    chat_participants: [4, 2, [pk("id"), fk("threadId"), fk("userId"), at("joinedAt")]],
  };
  const hOf = (rows) => 26 + rows.length * 21 + 6;
  const rowH = [0, 1, 2].map((r) => Math.max(...Object.values(spec).filter((s) => s[1] === r).map((s) => hOf(s[2]))));
  const r1 = r0 + rowH[0] + 90;
  const r2 = r1 + rowH[1] + 66;
  const ry = [r0, r1, r2];
  const B = {};
  const parts = [];
  Object.entries(spec).forEach(([name, [c, r, rows]]) => {
    B[name] = erdTable(cx[c], ry[r], W, name, rows);
    parts.push(B[name].svg);
  });
  const u = B.users;
  const ch = (r0 + rowH[0] + r1) / 2;
  const low = (r1 + rowH[1] + r2) / 2;
  const rels = [
    [[[600, u.y], [600, 24], [B.refresh_tokens.cx, 24], [B.refresh_tokens.cx, r0]], "one", "zeroMany"],
    [[[u.x, r0 + 60], [B.driver_profiles.right, r0 + 60]], "one", "zeroOne"],
    [[[u.right, r0 + 60], [B.audit_logs.x, r0 + 60]], "zeroOne", "zeroMany"],
    [[[720, u.y], [720, 24], [B.messages.cx, 24], [B.messages.cx, r0]], "one", "zeroMany"],
    [[[680, u.y], [680, 12], [1320, 12], [1320, r2 + 60], [B.chat_participants.right, r2 + 60]], "one", "zeroMany"],
    [[[600, u.bottom], [600, ch], [B.dispatch_requests.cx, ch], [B.dispatch_requests.cx, r1]], "one", "zeroMany"],
    [[[660, u.bottom], [660, r1]], "one", "zeroMany"],
    [[[u.right, u.bottom - 20], [920, u.bottom - 20], [920, r1]], "one", "zeroMany"],
    [[[B.truck_types.cx, B.truck_types.bottom], [B.truck_types.cx, r2]], "one", "zeroMany"],
    [[[B.truck_types.right, r1 + 60], [B.dispatch_requests.x, r1 + 60]], "one", "zeroMany"],
    [[[B.dispatch_requests.cx, B.dispatch_requests.bottom], [B.dispatch_requests.cx, r2]], "one", "oneMany"],
    [[[B.dispatch_requests.right, r1 + 60], [B.trips.x, r1 + 60]], "one", "zeroOne"],
    [[[440, B.dispatch_requests.bottom], [440, low + 10], [600, low + 10], [600, r2]], "one", "zeroMany"],
    [[[660, B.trips.bottom], [660, r2]], "one", "zeroMany"],
    [[[B.trips.right, r1 + 80], [B.commission_ledger.x, r1 + 80]], "one", "zeroOne"],
    [[[710, B.trips.bottom], [710, low - 10], [1150, low - 10], [1150, B.chat_threads.bottom]], "one", "zeroMany"],
    [[[B.chat_threads.cx, r1], [B.chat_threads.cx, B.messages.bottom]], "one", "zeroMany"],
    [[[1240, B.chat_threads.bottom], [1240, r2]], "one", "zeroMany"],
  ];
  rels.forEach(([pts, s, e]) => parts.push(crowRel(pts, s, e)));
  const height = r2 + rowH[2] + 20;
  return wrap(1345, Math.ceil(height), parts.join(""));
}

module.exports = { seqDiagram, buildClassDiagram, flowDiagram, buildErd, stateMachine, collabDiagram, buildCrowErd };
