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
  p.push(k.text(24, 400, "drives", { size: 11, italic: true }));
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
