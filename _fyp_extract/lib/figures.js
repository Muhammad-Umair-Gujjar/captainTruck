const k = require("./svgkit");

function seqDiagram(columns, messages, opt = {}) {
  const colW = opt.colW || 168;
  const left = 24;
  const top = 16;
  const headerH = opt.headerH || 44;
  const gap = opt.gap || 38;
  const n = columns.length;
  const width = left * 2 + n * colW;
  const height = top + headerH + 24 + messages.length * gap + 36;
  const xs = columns.map((_, i) => left + i * colW + colW / 2);
  const y0 = top + headerH;
  const yEnd = height - 18;
  const parts = [];
  columns.forEach((c, i) => {
    const bw = Math.min(colW - 18, Math.max(108, c.name.length * 7.2));
    const bx = xs[i] - bw / 2;
    parts.push(k.rect(bx, top, bw, headerH));
    const lines = c.name.split("\n");
    lines.forEach((ln, li) => {
      parts.push(
        k.text(xs[i], top + 18 + li * 15, ln, { anchor: "middle", size: 12, bold: true })
      );
    });
    // underline object name (UML)
    const label = lines[lines.length - 1];
    const uw = label.length * 6.2;
    parts.push(k.line(xs[i] - uw / 2, top + 6 + lines.length * 15, xs[i] + uw / 2, top + 6 + lines.length * 15, { sw: 1 }));
    parts.push(k.line(xs[i], y0, xs[i], yEnd, { dash: "5 4", sw: 1.2 }));
  });
  messages.forEach((m, idx) => {
    const y = y0 + 28 + idx * gap;
    const x1 = xs[m.from];
    const x2 = xs[m.to];
    const self = m.from === m.to;
    const dashed = m.kind === "return";
    if (self) {
      const x = x1;
      parts.push(k.path(`M ${x} ${y} h 28 v 16 h -28`, { sw: 1.3 }));
      parts.push(k.arrow(x + 8, y + 16, x, y + 16, { head: 8, filled: !dashed, dash: dashed ? "5 3" : "" }));
      parts.push(k.text(x + 32, y + 12, m.label, { size: 12 }));
    } else {
      const dir = x2 > x1 ? 1 : -1;
      const start = x1 + dir * 8;
      const end = x2 - dir * 10;
      parts.push(
        k.arrow(start, y, end, y, {
          dash: dashed ? "6 3" : "",
          filled: !dashed,
          head: 9,
        })
      );
      const mid = (start + end) / 2;
      parts.push(k.text(mid, y - 6, m.label, { anchor: "middle", size: 12 }));
    }
    // short activation on the receiver
    if (!dashed) {
      const ax = xs[m.to] - 5;
      parts.push(k.rect(ax, y - 2, 10, self ? 22 : 16, { sw: 1.1 }));
    }
  });
  return { svg: k.svgDoc(width, height, parts.join("\n")), width, height };
}

function ssd(actorName, systemName, messages) {
  const width = 760;
  const top = 20;
  const gap = 42;
  const height = 90 + messages.length * gap + 30;
  const ax = 90;
  const sysX = 430;
  const sysW = 250;
  const y0 = 78;
  const yEnd = height - 20;
  const parts = [];
  parts.push(k.actor(ax, 8, actorName));
  parts.push(k.line(ax, 78, ax, yEnd, { dash: "5 4" }));
  parts.push(k.rect(sysX, y0, sysW, yEnd - y0));
  parts.push(k.text(sysX + sysW / 2, y0 + 22, systemName, { anchor: "middle", size: 14, bold: true }));
  parts.push(k.line(sysX, y0 + 34, sysX + sysW, y0 + 34));
  messages.forEach((m, i) => {
    const y = y0 + 58 + i * gap;
    if (m.dir === "in") {
      parts.push(k.arrow(ax + 8, y, sysX, y, { filled: true }));
      parts.push(k.text((ax + sysX) / 2, y - 7, m.label, { anchor: "middle", size: 12 }));
    } else {
      parts.push(k.arrow(sysX, y, ax + 8, y, { dash: "6 3", filled: false }));
      parts.push(k.text((ax + sysX) / 2, y - 7, m.label, { anchor: "middle", size: 12 }));
    }
  });
  return { svg: k.svgDoc(width, height, parts.join("\n")), width, height };
}

function domainBooking() {
  const W = 980;
  const H = 620;
  const user = k.classBox(50, 30, 190, "User", ["email", "role", "status"]);
  const prof = k.classBox(360, 30, 220, "DriverProfile", ["licenseNumber", "isAvailable", "vehiclePlate"]);
  const tt = k.classBox(700, 30, 210, "TruckType", ["code", "name", "capacity", "isActive"]);
  const dr = k.classBox(50, 250, 230, "DispatchRequest", ["status", "truckCount", "pickup / dropoff", "lockedBaseRateCents"]);
  const ro = k.classBox(430, 250, 210, "RouteOption", ["distanceMeters", "durationSeconds", "aiCostCents", "isSelected"]);
  const rate = k.classBox(700, 250, 210, "BaseRate", ["amountCents", "effectiveFrom"]);
  const trip = k.classBox(430, 470, 210, "Trip", ["status", "finalBillCents", "lastLat / lastLng"]);
  const p = [user, prof, tt, dr, ro, rate, trip].map((b) => b.svg);

  p.push(k.line(240, 72, 360, 72));
  p.push(k.text(248, 64, "1", { size: 12 }));
  p.push(k.text(328, 64, "0..1", { size: 12 }));
  p.push(k.text(300, 64, "profile", { anchor: "middle", size: 11, italic: true }));

  p.push(k.line(140, 112, 140, 250));
  p.push(k.text(146, 150, "1", { size: 12 }));
  p.push(k.text(146, 236, "*", { size: 12 }));
  p.push(k.text(148, 196, "places", { size: 11, italic: true }));

  p.push(k.line(280, 310, 430, 310));
  p.push(k.text(288, 302, "1", { size: 12 }));
  p.push(k.text(400, 302, "*", { size: 12 }));
  p.push(k.text(350, 302, "offers", { anchor: "middle", size: 11, italic: true }));

  p.push(k.line(805, 150, 805, 250));
  p.push(k.text(812, 175, "1", { size: 12 }));
  p.push(k.text(812, 236, "*", { size: 12 }));
  p.push(k.text(812, 210, "versions", { size: 11, italic: true }));

  p.push(k.line(700, 30, 700, 14));
  p.push(k.line(700, 14, 310, 14));
  p.push(k.line(310, 14, 310, 290));
  p.push(k.line(310, 290, 280, 290));
  p.push(k.text(690, 12, "1", { size: 12 }));
  p.push(k.text(316, 270, "*", { size: 12 }));
  p.push(k.text(500, 12, "requested type", { anchor: "middle", size: 11, italic: true }));

  p.push(k.line(165, 368, 165, 520));
  p.push(k.line(165, 520, 430, 520));
  p.push(k.text(172, 400, "1", { size: 12 }));
  p.push(k.text(400, 512, "0..1", { size: 12 }));
  p.push(k.text(290, 512, "fulfilled by", { anchor: "middle", size: 11, italic: true }));

  p.push(k.line(430, 530, 24, 530));
  p.push(k.line(24, 530, 24, 72));
  p.push(k.line(24, 72, 50, 72));
  p.push(`<text x="16" y="300" font-family="Arial" font-size="11" font-style="italic" text-anchor="middle" transform="rotate(-90 16 300)">driven by</text>`);
  p.push(k.text(30, 500, "*", { size: 12 }));
  p.push(k.text(30, 90, "1", { size: 12 }));

  return { svg: k.svgDoc(W, H, p.join("\n")), width: W, height: H };
}

function domainSupport() {
  const W = 1040;
  const H = 430;
  const user = k.classBox(30, 24, 160, "User", ["role"]);
  const trip = k.classBox(280, 24, 190, "Trip", ["status", "finalBillCents"]);
  const pay = k.classBox(30, 190, 190, "Payment", ["provider", "status", "amountCents"]);
  const led = k.classBox(280, 190, 230, "CommissionLedger", ["expectedCents", "commissionPercent", "pendingCents"]);
  const chat = k.classBox(560, 190, 170, "ChatThread", ["type"]);
  const msg = k.classBox(800, 190, 190, "Message", ["type", "body", "mediaUrl"]);
  const aud = k.classBox(560, 340, 190, "AuditLog", ["action", "entityType"]);
  const p = [user, trip, pay, led, chat, msg, aud].map((b) => b.svg);

  p.push(k.line(280, 60, 240, 60));
  p.push(k.line(240, 60, 240, 220));
  p.push(k.line(240, 220, 220, 220));
  p.push(k.text(246, 120, "1", { size: 12 }));
  p.push(k.text(226, 206, "*", { size: 12 }));
  p.push(k.text(246, 160, "settled by", { size: 11, italic: true }));

  p.push(k.line(375, 96, 375, 190));
  p.push(k.text(382, 130, "1", { size: 12 }));
  p.push(k.text(382, 176, "0..1", { size: 12 }));

  p.push(k.line(470, 60, 640, 60));
  p.push(k.line(640, 60, 640, 190));
  p.push(k.text(500, 52, "1", { size: 12 }));
  p.push(k.text(648, 176, "*", { size: 12 }));
  p.push(k.text(560, 52, "hosts", { size: 11, italic: true }));

  p.push(k.line(730, 230, 800, 230));
  p.push(k.text(740, 222, "1", { size: 12 }));
  p.push(k.text(770, 222, "*", { size: 12 }));

  p.push(k.line(190, 55, 250, 55));
  p.push(k.line(250, 55, 250, 370));
  p.push(k.line(250, 370, 560, 370));
  p.push(k.text(196, 48, "1", { size: 12 }));
  p.push(k.text(520, 362, "*", { size: 12 }));
  p.push(k.text(380, 362, "records", { anchor: "middle", size: 11, italic: true }));

  return { svg: k.svgDoc(W, H, p.join("\n")), width: W, height: H };
}

function notationSequence() {
  const W = 980;
  const H = 250;
  const p = [];
  // class role
  p.push(k.rect(30, 40, 150, 36));
  p.push(k.text(105, 63, ": DispatchRequest", { anchor: "middle", size: 12 }));
  p.push(k.line(48, 68, 162, 68, { sw: 1 }));
  p.push(k.text(105, 100, "Class role", { anchor: "middle", size: 12, bold: true }));

  // activation
  p.push(k.line(250, 30, 250, 130, { dash: "4 3" }));
  p.push(k.rect(244, 50, 12, 50));
  p.push(k.text(250, 160, "Activation", { anchor: "middle", size: 12, bold: true }));

  // message
  p.push(k.arrow(330, 70, 470, 70, { filled: true }));
  p.push(k.text(400, 60, "selectRoute()", { anchor: "middle", size: 12 }));
  p.push(k.arrow(330, 100, 470, 100, { dash: "5 3", filled: false }));
  p.push(k.text(400, 92, "return bill", { anchor: "middle", size: 12 }));
  p.push(k.text(400, 160, "Messages", { anchor: "middle", size: 12, bold: true }));

  // lifeline
  p.push(k.line(560, 30, 560, 130, { dash: "5 4" }));
  p.push(k.text(560, 160, "Lifeline", { anchor: "middle", size: 12, bold: true }));

  // destroy
  p.push(k.line(680, 30, 680, 90, { dash: "4 3" }));
  p.push(k.line(670, 90, 690, 110, { sw: 1.6 }));
  p.push(k.line(690, 90, 670, 110, { sw: 1.6 }));
  p.push(k.text(680, 160, "<<destroy>>", { anchor: "middle", size: 12, bold: true }));

  // loop
  p.push(k.rect(780, 30, 160, 100));
  p.push(k.text(788, 48, "loop", { size: 12, bold: true }));
  p.push(k.text(788, 110, "[more GPS fixes]", { size: 11 }));
  p.push(k.text(860, 160, "Loop", { anchor: "middle", size: 12, bold: true }));

  return { svg: k.svgDoc(W, H, p.join("\n")), width: W, height: H };
}

function collabAssign() {
  const W = 860;
  const H = 520;
  const nodes = {
    admin: { x: 70, y: 250, actor: true },
    ac: { x: 340, y: 250, label: ": AssignmentController" },
    disp: { x: 340, y: 70, label: ": DispatchRequest" },
    drv: { x: 640, y: 90, label: ": DriverApp" },
    trip: { x: 660, y: 250, label: ": Trip" },
    aud: { x: 340, y: 430, label: ": AuditLog" },
  };
  const p = [];
  // links
  const link = (a, b) => p.push(k.line(nodes[a].x, nodes[a].y, nodes[b].x, nodes[b].y));
  link("admin", "ac");
  link("ac", "disp");
  link("ac", "drv");
  link("ac", "trip");
  link("ac", "aud");

  function circleObj(n) {
    p.push(`<circle cx="${n.x}" cy="${n.y}" r="22" fill="#fff" stroke="#000" stroke-width="1.5"/>`);
    const lines = n.label.split(" ");
    // put label under circle, underlined
    p.push(k.text(n.x, n.y + 42, n.label, { anchor: "middle", size: 12 }));
    const w = n.label.length * 6.1;
    p.push(k.line(n.x - w / 2, n.y + 46, n.x + w / 2, n.y + 46, { sw: 1 }));
  }
  p.push(k.actor(nodes.admin.x, nodes.admin.y - 70, "Administrator"));
  // actor function draws at cy as head; we already placed. Hide extra by drawing actor properly.
  // The actor() uses cy as head top-ish. Recentered: skip the first actor call's overlap.
  // We'll redraw cleanly below — remove by not using the push above. See rewrite.
  return null;
}

function collabAssignClean() {
  const W = 920;
  const H = 560;
  const p = [];
  const A = { x: 150, y: 250 };
  const C = { x: 430, y: 250 };
  const D = { x: 430, y: 70 };
  const R = { x: 740, y: 90 };
  const T = { x: 760, y: 270 };
  const L = { x: 430, y: 450 };

  const edge = (a, b) => p.push(k.line(a.x, a.y, b.x, b.y, { sw: 1.3 }));
  edge(A, C);
  edge(C, D);
  edge(C, R);
  edge(C, T);
  edge(C, L);

  p.push(k.actor(90, 150, ""));
  p.push(k.text(90, 145, "Administrator", { anchor: "middle", size: 13, bold: true }));

  function obj(n, label, lx, ly) {
    p.push(`<circle cx="${n.x}" cy="${n.y}" r="16" fill="#fff" stroke="#000" stroke-width="1.6"/>`);
    p.push(k.text(lx, ly, label, { anchor: "start", size: 12 }));
    const w = label.length * 6.3;
    p.push(k.line(lx, ly + 3, lx + w, ly + 3));
  }
  obj(C, ": AssignmentController", 250, 300);
  obj(D, ": DispatchRequest", 455, 55);
  obj(R, ": DriverApp", 760, 78);
  obj(T, ": Trip", 780, 274);
  obj(L, ": AuditLog", 455, 455);

  const labels = [
    [175, 232, "1: inquireWillingness(driver)"],
    [448, 150, "2: load()"],
    [560, 130, "3: notify()"],
    [560, 175, "4: accept()"],
    [560, 255, "5: create(assigned)"],
    [448, 360, "6: write(assign)"],
  ];
  labels.forEach(([x, y, t]) => {
    p.push(k.rect(x - 3, y - 13, t.length * 6.5 + 8, 18, { sw: 0.6, fill: "#fff" }));
    p.push(k.text(x, y, t, { size: 12 }));
  });

  return { svg: k.svgDoc(W, H, p.join("\n")), width: W, height: H };
}

function relationships() {
  const W = 980;
  const H = 720;
  const p = [];
  function caption(x, y, s) {
    p.push(k.text(x, y, s, { size: 13, bold: true }));
  }

  // Composition
  caption(40, 28, "Composition");
  const a = k.classBox(40, 44, 200, "DispatchRequest", ["status"]);
  const b = k.classBox(420, 44, 180, "RouteOption", ["aiCostCents"]);
  p.push(a.svg, b.svg);
  const y = 90;
  p.push(k.line(240, y, 420, y));
  // filled diamond on DispatchRequest
  p.push(`<polygon points="240,${y} 254,${y - 7} 268,${y} 254,${y + 7}" fill="#000" stroke="#000"/>`);
  p.push(k.text(250, y - 12, "1", { size: 12 }));
  p.push(k.text(390, y - 12, "1..*", { size: 12 }));

  // Aggregation
  caption(40, 200, "Aggregation");
  const t = k.classBox(40, 216, 160, "Trip", ["status"]);
  const pay = k.classBox(420, 216, 180, "Payment", ["amountCents"]);
  p.push(t.svg, pay.svg);
  const y2 = 260;
  p.push(k.line(200, y2, 420, y2));
  p.push(`<polygon points="200,${y2} 214,${y2 - 7} 228,${y2} 214,${y2 + 7}" fill="#fff" stroke="#000" stroke-width="1.4"/>`);
  p.push(k.text(236, y2 - 12, "1", { size: 12 }));
  p.push(k.text(390, y2 - 12, "0..*", { size: 12 }));

  // Association
  caption(40, 370, "Association");
  const u = k.classBox(40, 386, 150, "User", ["role"]);
  const d = k.classBox(420, 386, 210, "DispatchRequest", ["truckCount"]);
  p.push(u.svg, d.svg);
  const y3 = 430;
  p.push(k.line(190, y3, 420, y3));
  p.push(k.text(200, y3 - 12, "1", { size: 12 }));
  p.push(k.text(360, y3 - 12, "places  0..*", { size: 12 }));

  // Dependency
  caption(40, 540, "Dependency");
  const c = k.classBox(40, 556, 220, "DispatchController", [], ["selectRoute()"]);
  const o = k.classBox(460, 556, 160, "OsmClient", [], ["fetchRoutes()"]);
  p.push(c.svg, o.svg);
  const y4 = 600;
  p.push(k.arrow(260, y4, 460, y4, { dash: "6 4", filled: true }));
  p.push(k.text(330, y4 - 12, "<<use>>", { anchor: "middle", size: 12, italic: true }));

  return { svg: k.svgDoc(W, H, p.join("\n")), width: W, height: H };
}

function inheritance() {
  const W = 640;
  const H = 280;
  const p = [];
  const iface = k.classBox(210, 24, 200, "PaymentGateway", [], ["createIntent()", "confirm()"], {
    stereo: "«interface»",
    abstract: true,
  });
  const stripe = k.classBox(60, 180, 200, "StripeTestGateway", [], ["createIntent()"]);
  const cash = k.classBox(380, 180, 190, "CashCollector", [], ["confirmCash()"]);
  p.push(iface.svg, stripe.svg, cash.svg);
  // hollow triangle at bottom of interface, lines down
  const apex = 310;
  const topY = 24 + iface.h;
  p.push(`<polygon points="${apex - 10},${topY + 16} ${apex + 10},${topY + 16} ${apex},${topY}" fill="#fff" stroke="#000" stroke-width="1.4"/>`);
  p.push(k.line(apex, topY, apex, topY + 16));
  p.push(k.line(160, topY + 16, 460, topY + 16));
  p.push(k.line(160, topY + 16, 160, 180));
  p.push(k.line(460, topY + 16, 460, 180));
  return { svg: k.svgDoc(W, H, p.join("\n")), width: W, height: H };
}

function designPackages() {
  const W = 1000;
  const H = 620;
  const p = [];
  function pkg(x, y, w, h, title, items) {
    p.push(k.rect(x, y, w, h));
    p.push(k.rect(x, y, Math.min(220, w * 0.45), 26, { fill: "#fff" }));
    p.push(k.text(x + 8, y + 18, title, { size: 13, bold: true }));
    items.forEach((it, i) => {
      const col = i < Math.ceil(items.length / 2) ? 0 : 1;
      const row = col === 0 ? i : i - Math.ceil(items.length / 2);
      p.push(k.text(x + 16 + col * (w / 2), y + 52 + row * 22, it, { size: 13 }));
    });
  }
  pkg(40, 30, 920, 130, "«boundary»", [
    "CustomerApp",
    "DriverApp",
    "AdminPanel",
    "OsmClient",
    "StripeTestGateway",
    "CloudinaryClient",
    "FcmClient",
    "SocketGateway",
  ]);
  pkg(40, 200, 920, 130, "«control»", [
    "AuthController",
    "DispatchController",
    "AssignmentController",
    "TripController",
    "PaymentController",
    "ChatController",
    "CommissionController",
    "PricingService",
  ]);
  pkg(40, 370, 920, 210, "«entity»", [
    "User",
    "DriverProfile",
    "TruckType",
    "BaseRate",
    "DispatchRequest",
    "RouteOption",
    "Trip",
    "Payment",
    "CommissionLedger",
    "ChatThread",
    "Message",
    "AuditLog",
  ]);
  // dependency arrows between packages
  p.push(k.arrow(500, 160, 500, 200, { dash: "5 3", filled: true }));
  p.push(k.arrow(500, 330, 500, 370, { dash: "5 3", filled: true }));
  return { svg: k.svgDoc(W, H, p.join("\n")), width: W, height: H };
}

function stateDispatch() {
  const W = 1100;
  const H = 340;
  const p = [];
  const states = [
    ["DRAFT", 70, 80],
    ["AWAITING\nROUTE", 230, 80],
    ["PENDING\nADMIN", 400, 80],
    ["APPROVED\nASSIGNED", 570, 80],
    ["IN\nPROGRESS", 760, 80],
    ["COMPLETED", 930, 80],
  ];
  function box(label, x, y) {
    const w = 120;
    const h = 52;
    p.push(k.rect(x, y, w, h, { rx: 16 }));
    label.split("\n").forEach((ln, i) => {
      p.push(k.text(x + w / 2, y + 22 + i * 15, ln, { anchor: "middle", size: 12, bold: true }));
    });
    return { x, y, w, h };
  }
  // initial
  p.push(`<circle cx="36" cy="106" r="8" fill="#000"/>`);
  p.push(k.arrow(44, 106, 70, 106, { filled: true }));
  const drawn = states.map(([l, x, y]) => box(l, x, y));
  for (let i = 0; i < drawn.length - 1; i++) {
    const a = drawn[i];
    const b = drawn[i + 1];
    const y = a.y + 18;
    p.push(k.arrow(a.x + a.w, y, b.x, y, { filled: true, head: 8 }));
  }
  // final
  p.push(k.arrow(1050, 98, 1070, 98, { filled: true, head: 8 }));
  p.push(`<circle cx="1082" cy="98" r="9" fill="#fff" stroke="#000" stroke-width="1.5"/>`);
  p.push(`<circle cx="1082" cy="98" r="5" fill="#000"/>`);

  const canc = box("CANCELLED", 300, 230);
  const rej = box("REJECTED", 560, 230);
  // arrows down into cancelled / rejected
  p.push(k.arrow(130, 132, 340, 230, { filled: true, head: 8 }));
  p.push(k.text(180, 180, "cancel", { size: 11 }));
  p.push(k.arrow(460, 132, 380, 230, { filled: true, head: 8 }));
  p.push(k.text(430, 190, "cancel", { size: 11 }));
  p.push(k.arrow(630, 132, 620, 230, { filled: true, head: 8 }));
  p.push(k.text(640, 180, "reject", { size: 11 }));
  p.push(k.arrow(460, 132, 600, 230, { filled: true, head: 8 }));

  return { svg: k.svgDoc(W, H, p.join("\n")), width: W, height: H };
}

function stateTrip() {
  const W = 1100;
  const H = 280;
  const p = [];
  const labels = [
    "ASSIGNED",
    "EN ROUTE\nPICKUP",
    "ARRIVED\nPICKUP",
    "IN\nTRANSIT",
    "DELIVERED",
    "COMPLETED",
  ];
  const boxes = labels.map((lb, i) => {
    const x = 40 + i * 175;
    const y = 50;
    const w = 140;
    const h = 52;
    p.push(k.rect(x, y, w, h, { rx: 16 }));
    lb.split("\n").forEach((ln, li) => {
      p.push(k.text(x + w / 2, y + 22 + li * 14, ln, { anchor: "middle", size: 12, bold: true }));
    });
    return { x, y, w, h };
  });
  p.push(`<circle cx="18" cy="76" r="7" fill="#000"/>`);
  p.push(k.arrow(25, 76, 40, 76, { filled: true, head: 8 }));
  for (let i = 0; i < boxes.length - 1; i++) {
    const a = boxes[i];
    const b = boxes[i + 1];
    p.push(k.arrow(a.x + a.w, a.y + 18, b.x, b.y + 18, { filled: true, head: 8 }));
  }
  p.push(k.arrow(boxes[5].x + boxes[5].w, 68, boxes[5].x + boxes[5].w + 18, 68, { filled: true, head: 7 }));
  const fx = boxes[5].x + boxes[5].w + 28;
  p.push(`<circle cx="${fx}" cy="68" r="8" fill="#fff" stroke="#000" stroke-width="1.4"/>`);
  p.push(`<circle cx="${fx}" cy="68" r="4" fill="#000"/>`);

  p.push(k.rect(430, 180, 140, 44, { rx: 16 }));
  p.push(k.text(500, 207, "CANCELLED", { anchor: "middle", size: 12, bold: true }));
  p.push(k.text(500, 250, "Legal from every non-terminal trip status", { anchor: "middle", size: 12 }));
  p.push(k.arrow(110, 102, 450, 180, { filled: true, head: 8 }));
  p.push(k.arrow(800, 102, 540, 180, { filled: true, head: 8 }));
  return { svg: k.svgDoc(W, H, p.join("\n")), width: W, height: H };
}

function statePayment() {
  const W = 980;
  const H = 340;
  const p = [];
  function st(label, x, y, w) {
    p.push(k.rect(x, y, w, 44, { rx: 14 }));
    p.push(k.text(x + w / 2, y + 28, label, { anchor: "middle", size: 12, bold: true }));
  }
  p.push(`<circle cx="250" cy="46" r="7" fill="#000"/>`);
  p.push(k.arrow(258, 46, 300, 46, { filled: true, head: 8 }));
  st("PENDING", 300, 24, 160);
  st("REQUIRES ACTION", 560, 24, 180);
  st("PAID", 820, 24, 120);
  p.push(k.arrow(460, 46, 560, 46, { filled: true, head: 8 }));
  p.push(k.text(475, 38, "needs action", { size: 11 }));
  p.push(k.arrow(740, 46, 820, 46, { filled: true, head: 8 }));
  p.push(k.text(748, 38, "webhook", { size: 11 }));

  st("CASH PENDING", 80, 150, 170);
  st("CANCELLED", 310, 150, 150);
  st("FAILED", 580, 150, 140);
  p.push(k.arrow(340, 68, 165, 150, { filled: true, head: 8 }));
  p.push(k.text(175, 110, "choose cash", { size: 11 }));
  p.push(k.arrow(420, 68, 385, 150, { filled: true, head: 8 }));
  p.push(k.text(400, 110, "cancel", { size: 11 }));
  p.push(k.arrow(650, 68, 650, 150, { filled: true, head: 8 }));
  p.push(k.text(656, 110, "decline", { size: 11 }));

  st("CASH COLLECTED", 70, 260, 190);
  p.push(k.arrow(165, 194, 165, 260, { filled: true, head: 8 }));
  p.push(k.text(172, 230, "driver confirms", { size: 11 }));
  return { svg: k.svgDoc(W, H, p.join("\n")), width: W, height: H };
}

function entityBox(x, y, name, keys, nonkeys, w = 200) {
  const lh = 15;
  const head = 22;
  const keyLabel = 16;
  const nonLabel = nonkeys.length ? 16 : 0;
  const h = head + keyLabel + Math.max(keys.length, 1) * lh + 6 + nonLabel + nonkeys.length * lh + 8;
  const p = [];
  p.push(k.rect(x, y, w, h));
  p.push(k.text(x + w / 2, y + 16, name, { anchor: "middle", size: 13, bold: true }));
  let yy = y + head;
  p.push(k.line(x, yy, x + w, yy));
  p.push(k.text(x + 6, yy + 13, "Key Data", { size: 11, italic: true }));
  keys.forEach((ln, i) => p.push(k.text(x + 8, yy + 14 + keyLabel + i * lh, ln, { size: 11 })));
  yy = yy + keyLabel + Math.max(keys.length, 1) * lh + 4;
  if (nonkeys.length) {
    p.push(k.line(x, yy, x + w, yy));
    p.push(k.text(x + 6, yy + 13, "Non-Key Data", { size: 11, italic: true }));
    nonkeys.forEach((ln, i) => p.push(k.text(x + 8, yy + 14 + 14 + i * lh, ln, { size: 11 })));
  }
  return { x, y, w, h, svg: p.join("\n"), cx: x + w / 2, cy: y + h / 2 };
}

function connectVH(a, b, cardA, cardB) {
  // orthogonal connector from nearest sides, with cardinality labels
  const p = [];
  // choose horizontal if centers differ more in x
  const dx = b.cx - a.cx;
  const dy = b.cy - a.cy;
  if (Math.abs(dx) >= Math.abs(dy)) {
    const x1 = dx > 0 ? a.x + a.w : a.x;
    const x2 = dx > 0 ? b.x : b.x + b.w;
    const y = (a.cy + b.cy) / 2;
    // route via mid if y differs
    if (Math.abs(a.cy - b.cy) < 30) {
      const yy = a.cy;
      p.push(k.line(x1, yy, x2, yy));
      p.push(k.text(x1 + (dx > 0 ? 8 : -28), yy - 6, cardA, { size: 11 }));
      p.push(k.text(x2 + (dx > 0 ? -28 : 8), yy - 6, cardB, { size: 11 }));
    } else {
      const mid = (x1 + x2) / 2;
      const y1 = a.cy;
      const y2 = b.cy;
      p.push(k.line(x1, y1, mid, y1));
      p.push(k.line(mid, y1, mid, y2));
      p.push(k.line(mid, y2, x2, y2));
      p.push(k.text(x1 + (dx > 0 ? 6 : -26), y1 - 4, cardA, { size: 11 }));
      p.push(k.text(x2 + (dx > 0 ? -26 : 6), y2 - 4, cardB, { size: 11 }));
    }
  } else {
    const y1 = dy > 0 ? a.y + a.h : a.y;
    const y2 = dy > 0 ? b.y : b.y + b.h;
    const x = (a.cx + b.cx) / 2;
    if (Math.abs(a.cx - b.cx) < 40) {
      p.push(k.line(a.cx, y1, b.cx, y2));
      p.push(k.text(a.cx + 6, y1 + (dy > 0 ? 14 : -4), cardA, { size: 11 }));
      p.push(k.text(b.cx + 6, y2 + (dy > 0 ? -4 : 14), cardB, { size: 11 }));
    } else {
      const mid = (y1 + y2) / 2;
      p.push(k.line(a.cx, y1, a.cx, mid));
      p.push(k.line(a.cx, mid, b.cx, mid));
      p.push(k.line(b.cx, mid, b.cx, y2));
      p.push(k.text(a.cx + 6, y1 + (dy > 0 ? 12 : -4), cardA, { size: 11 }));
      p.push(k.text(b.cx + 6, y2 + (dy > 0 ? -4 : 12), cardB, { size: 11 }));
    }
  }
  return p.join("\n");
}

function roughIdentity() {
  const W = 980;
  const H = 420;
  const user = entityBox(360, 30, "User", ["userId"], [], 170);
  const prof = entityBox(40, 230, "DriverProfile", ["profileId"], [], 180);
  const ref = entityBox(390, 230, "RefreshToken", ["tokenId"], [], 180);
  const aud = entityBox(720, 230, "AuditLog", ["auditId"], [], 170);
  const p = [user.svg, prof.svg, ref.svg, aud.svg];
  // diamonds
  p.push(k.diamond(220, 160, 110, 56, "has"));
  p.push(k.diamond(480, 170, 120, 56, "owns"));
  p.push(k.diamond(700, 160, 110, 56, "writes"));
  p.push(k.line(user.cx, user.y + user.h, 250, 132));
  p.push(k.line(220, 188, prof.cx, prof.y));
  p.push(k.line(user.cx, user.y + user.h, 480, 142));
  p.push(k.line(480, 198, ref.cx, ref.y));
  p.push(k.line(user.x + user.w, user.cy, 660, 160));
  p.push(k.line(740, 188, aud.cx, aud.y));
  p.push(k.text(200, 120, "1", { size: 12 }));
  p.push(k.text(180, 210, "0..1", { size: 12 }));
  p.push(k.text(500, 130, "1", { size: 12 }));
  p.push(k.text(470, 220, "0..*", { size: 12 }));
  p.push(k.text(640, 140, "0..1", { size: 12 }));
  p.push(k.text(760, 220, "0..*", { size: 12 }));
  return { svg: k.svgDoc(W, H, p.join("\n")), width: W, height: H };
}

function fullDispatch() {
  const W = 1100;
  const H = 820;
  const user = entityBox(40, 20, "User", ["userId  PK"], ["email", "role", "status", "fullName"], 200);
  const tt = entityBox(480, 20, "TruckType", ["truckTypeId  PK"], ["code", "name", "capacity", "isActive"], 200);
  const rate = entityBox(840, 20, "BaseRate", ["baseRateId  PK"], ["amountCents", "effectiveFrom", "truckTypeId FK"], 230);
  const disp = entityBox(40, 310, "DispatchRequest", ["dispatchId  PK"], [
    "customerId FK",
    "truckTypeId FK",
    "status",
    "truckCount",
    "pickupAddress",
    "dropoffAddress",
    "lockedBaseRateCents",
  ], 250);
  const route = entityBox(560, 330, "RouteOption", ["routeOptionId  PK"], [
    "requestId FK",
    "distanceMeters",
    "durationSeconds",
    "aiCostCents",
    "isSelected",
  ], 230);
  const trip = entityBox(40, 640, "Trip", ["tripId  PK"], [
    "requestId FK",
    "driverId FK",
    "status",
    "finalBillCents",
    "lastLat / lastLng",
  ], 250);
  const p = [user, tt, rate, disp, route, trip].map((e) => e.svg);

  p.push(k.diamond(165, 230, 110, 46, "places"));
  p.push(k.line(user.cx, user.y + user.h, 165, 207));
  p.push(k.line(165, 253, disp.cx, disp.y));
  p.push(k.text(176, 198, "1", { size: 12, bold: true }));
  p.push(k.text(176, 278, "0..*", { size: 12, bold: true }));

  p.push(k.diamond(760, 80, 110, 46, "priced by"));
  p.push(k.line(tt.x + tt.w, 78, 705, 80));
  p.push(k.line(815, 80, rate.x, 78));
  p.push(k.text(690, 66, "1", { size: 12, bold: true }));
  p.push(k.text(822, 66, "0..*", { size: 12, bold: true }));

  p.push(k.diamond(400, 200, 120, 46, "requests"));
  p.push(k.line(tt.cx, tt.y + tt.h, tt.cx, 200));
  p.push(k.line(tt.cx, 200, 460, 200));
  p.push(k.line(340, 200, disp.x + disp.w, 340));
  p.push(k.text(520, 188, "1", { size: 12, bold: true }));
  p.push(k.text(300, 250, "0..*", { size: 12, bold: true }));

  p.push(k.diamond(450, 400, 110, 46, "offers"));
  p.push(k.line(disp.x + disp.w, 400, 395, 400));
  p.push(k.line(505, 400, route.x, 400));
  p.push(k.text(310, 388, "1", { size: 12, bold: true }));
  p.push(k.text(512, 388, "1..*", { size: 12, bold: true }));

  p.push(k.diamond(165, 560, 120, 46, "fulfilled by"));
  p.push(k.line(disp.cx, disp.y + disp.h, 165, 537));
  p.push(k.line(165, 583, trip.cx, trip.y));
  p.push(k.text(176, 528, "1", { size: 12, bold: true }));
  p.push(k.text(176, 610, "0..1", { size: 12, bold: true }));

  p.push(k.line(user.x, 90, 18, 90));
  p.push(k.line(18, 90, 18, 710));
  p.push(k.line(18, 710, trip.x, 710));
  p.push(`<text x="12" y="400" font-family="Arial" font-size="11" font-style="italic" text-anchor="middle" transform="rotate(-90 12 400)">drives</text>`);
  p.push(k.text(24, 110, "1", { size: 12, bold: true }));
  p.push(k.text(24, 690, "0..*", { size: 12, bold: true }));

  return { svg: k.svgDoc(W, H, p.join("\n")), width: W, height: H };
}

function fullSupport() {
  const W = 1080;
  const H = 700;
  const trip = entityBox(400, 16, "Trip", ["tripId  PK"], ["status", "finalBillCents", "driverId FK"], 220);
  const pay = entityBox(16, 280, "Payment", ["paymentId  PK"], [
    "requestId FK",
    "tripId FK",
    "provider",
    "status",
    "amountCents",
    "idempotencyKey",
  ], 210);
  const led = entityBox(280, 280, "CommissionLedger", ["ledgerId  PK"], [
    "tripId FK",
    "driverId FK",
    "expectedCents",
    "commissionPercent",
    "pendingCents",
  ], 230);
  const th = entityBox(580, 280, "ChatThread", ["threadId  PK"], ["tripId FK", "type"], 200);
  const msg = entityBox(850, 280, "Message", ["messageId  PK"], ["threadId FK", "senderId FK", "type", "body"], 210);
  const part = entityBox(580, 510, "ChatParticipant", ["participantId PK"], ["threadId FK", "userId FK"], 210);
  const p = [trip, pay, led, th, msg, part].map((e) => e.svg);

  p.push(k.diamond(180, 180, 120, 46, "settled by"));
  p.push(k.line(trip.x, trip.cy, 180, trip.cy));
  p.push(k.line(180, trip.cy, 180, 157));
  p.push(k.line(180, 203, pay.cx, pay.y));
  p.push(k.text(190, trip.cy - 8, "1", { size: 12, bold: true }));
  p.push(k.text(190, 250, "0..*", { size: 12, bold: true }));

  p.push(k.diamond(395, 190, 110, 46, "earns"));
  p.push(k.line(trip.cx, trip.y + trip.h, 395, 167));
  p.push(k.line(395, 213, led.cx, led.y));
  p.push(k.text(406, 160, "1", { size: 12, bold: true }));
  p.push(k.text(406, 250, "0..1", { size: 12, bold: true }));

  p.push(k.diamond(700, 150, 100, 46, "hosts"));
  p.push(k.line(trip.x + trip.w, trip.cy, 700, trip.cy));
  p.push(k.line(700, trip.cy, 700, 127));
  p.push(k.line(700, 173, th.cx, th.y));
  p.push(k.text(640, trip.cy - 8, "1", { size: 12, bold: true }));
  p.push(k.text(710, 240, "0..*", { size: 12, bold: true }));

  p.push(k.line(th.x + th.w, th.cy, msg.x, msg.cy));
  p.push(k.text(th.x + th.w + 8, th.cy - 8, "1", { size: 12, bold: true }));
  p.push(k.text(msg.x - 20, msg.cy + 16, "*", { size: 12, bold: true }));

  p.push(k.diamond(680, 460, 120, 46, "includes"));
  p.push(k.line(th.cx, th.y + th.h, 680, 437));
  p.push(k.line(680, 483, part.cx, part.y));
  p.push(k.text(690, 430, "1", { size: 12, bold: true }));
  p.push(k.text(690, 500, "1..*", { size: 12, bold: true }));

  return { svg: k.svgDoc(W, H, p.join("\n")), width: W, height: H };
}

function forkSequence() {
  return seqDiagram(
    [
      { name: ": Administrator" },
      { name: ": Assignment\nController" },
      { name: ": DriverApp" },
      { name: ": Trip" },
      { name: ": AuditLog" },
    ],
    [
      { from: 0, to: 1, label: "inquireWillingness(driver)" },
      { from: 1, to: 2, label: "notify()" },
      { from: 2, to: 1, label: "accepted", kind: "return" },
      { from: 0, to: 1, label: "assign(driver)" },
      { from: 1, to: 3, label: "create(ASSIGNED)" },
      { from: 1, to: 4, label: "write(assign)" },
      { from: 1, to: 0, label: "tripId", kind: "return" },
    ],
    { colW: 170, gap: 40 }
  );
}

function stairSequence() {
  return seqDiagram(
    [
      { name: ": Customer" },
      { name: ": CustomerApp" },
      { name: ": ChatController" },
      { name: ": Message" },
      { name: ": SocketGateway" },
    ],
    [
      { from: 0, to: 1, label: "send(text)" },
      { from: 1, to: 2, label: "postMessage()" },
      { from: 2, to: 3, label: "create()" },
      { from: 3, to: 4, label: "emit(message)" },
      { from: 4, to: 0, label: "delivered", kind: "return" },
    ],
    { colW: 168, gap: 42 }
  );
}

function createSequence() {
  return seqDiagram(
    [
      { name: ": Customer" },
      { name: ": CustomerApp" },
      { name: ": Dispatch\nController" },
      { name: ": TruckType" },
      { name: ": Dispatch\nRequest" },
    ],
    [
      { from: 0, to: 1, label: "enter pickup, drop, type" },
      { from: 1, to: 2, label: "createDispatch()" },
      { from: 2, to: 3, label: "lockCurrentRate()" },
      { from: 3, to: 2, label: "baseRateCents", kind: "return" },
      { from: 2, to: 4, label: "create(AWAITING_ROUTE)" },
      { from: 4, to: 1, label: "dispatchId", kind: "return" },
    ],
    { colW: 170, gap: 40 }
  );
}

const figures = {
  "3.2.1": domainBooking,
  "3.2.2": domainSupport,
  "3.3.1": () =>
    ssd("Customer", "Captain Truck", [
      { dir: "in", label: "createDispatch(pickup, drop, truckType, count)" },
      { dir: "out", label: "dispatchId, lockedBaseRate, AWAITING_ROUTE_SELECTION" },
    ]),
  "3.3.2": () =>
    ssd("Customer", "Captain Truck", [
      { dir: "in", label: "selectRoute(routeId, aiCostCents)" },
      { dir: "out", label: "bill within band, status = PENDING_ADMIN" },
    ]),
  "3.3.3": () =>
    ssd("Administrator", "Captain Truck", [
      { dir: "in", label: "inquireWillingness(driverId)" },
      { dir: "out", label: "driver notified (in-app + FCM)" },
      { dir: "in", label: "assign(driverId) after acceptance" },
      { dir: "out", label: "tripId, fare locked, status APPROVED_ASSIGNED" },
    ]),
  "3.3.4": () =>
    ssd("Customer", "Captain Truck", [
      { dir: "in", label: "startPayment(STRIPE | CASH)" },
      { dir: "out", label: "Stripe: intent created; cash: CASH_PENDING" },
      { dir: "in", label: "Stripe webhook  |  driver confirms cash" },
      { dir: "out", label: "PAID  or  CASH_COLLECTED" },
    ]),
  "3.4.0": notationSequence,
  "3.4.1": createSequence,
  "3.4.2": forkSequence,
  "3.4.3": stairSequence,
  "3.5.1": collabAssignClean,
  "3.7.1": relationships,
  "3.7.2": inheritance,
  "3.7.3": designPackages,
  "3.8.1": stateDispatch,
  "3.8.2": stateTrip,
  "3.8.3": statePayment,
  "3.9.1": roughIdentity,
  "3.9.2": fullDispatch,
  "3.9.3": fullSupport,
};

module.exports = { figures };
