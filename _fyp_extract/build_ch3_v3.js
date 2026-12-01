const fs = require("fs");
const path = require("path");
const {
  AlignmentType, BorderStyle, Document, Footer, ImageRun, LevelFormat, Packer, PageNumber,
  PageOrientation, Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, VerticalAlign, WidthType,
} = require("docx");

const figDir = path.join(__dirname, "figures2");
const meta = JSON.parse(fs.readFileSync(path.join(figDir, "meta.json"), "utf8"));
const outPath = process.argv[2] || "D:/FYP/Chapter3_Captain_Truck_Design_Document.docx";
const FONT = "Times New Roman";
const CONTENT_DXA = 9360;

/* ---------------- basic helpers ---------------- */
function r(text, o = {}) {
  return new TextRun({ text, font: o.font || FONT, size: o.size || 24, bold: !!o.bold, italics: !!o.italics, color: o.color, superScript: o.sup });
}
function runs(parts) {
  // parts: string | {t, b, i}
  return parts.map((x) => (typeof x === "string" ? r(x) : r(x.t, { bold: x.b, italics: x.i })));
}
function P(text, o = {}) {
  return new Paragraph({
    alignment: o.align ?? AlignmentType.JUSTIFIED,
    spacing: { after: o.after ?? 120, before: o.before ?? 0, line: 276 },
    keepNext: o.keepNext,
    children: Array.isArray(text) ? runs(text) : [r(text)],
  });
}
function B(text, lvl = 0) {
  return new Paragraph({
    numbering: { reference: "bul", level: lvl },
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 60, line: 276 },
    children: Array.isArray(text) ? runs(text) : [r(text)],
  });
}
function N(text) {
  return new Paragraph({
    numbering: { reference: "items", level: 0 },
    spacing: { after: 0, line: 276 },
    children: [r(text)],
  });
}
function h2(text, pageBreak = true) {
  return new Paragraph({ spacing: { before: 0, after: 200 }, keepNext: true, pageBreakBefore: pageBreak, outlineLevel: 1, children: [r(text, { bold: true, size: 28 })] });
}
function h3(text, pageBreak = false) {
  return new Paragraph({ spacing: { before: 200, after: 120 }, keepNext: true, pageBreakBefore: pageBreak, outlineLevel: 2, children: [r(text, { bold: true, size: 24 })] });
}
function caption(text) {
  return new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60, after: 240 }, children: [r(text, { bold: true, italics: true, size: 20 })] });
}
function tcap(text) {
  return new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 160, after: 100 }, keepNext: true, children: [r(text, { bold: true, italics: true, size: 22 })] });
}
function figure(id, o = {}) {
  const m = meta[id];
  const buf = fs.readFileSync(path.join(figDir, `fig_${id}.png`));
  const maxW = o.maxW || 624;
  const maxH = o.maxH || 620;
  const scale = Math.min(maxW / m.width, maxH / m.height, o.up || 1.1);
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 80, after: 40 },
    keepNext: true,
    children: [new ImageRun({ type: "png", data: buf, transformation: { width: Math.round(m.width * scale), height: Math.round(m.height * scale) }, altText: { title: `Figure ${id}`, description: `Figure ${id}`, name: `fig-${id}` } })],
  });
}

const thin = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
const borders = { top: thin, bottom: thin, left: thin, right: thin };
function cell(text, width, header, black, size = 20) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders,
    margins: { top: 50, bottom: 50, left: 70, right: 70 },
    verticalAlign: VerticalAlign.CENTER,
    shading: header ? { type: ShadingType.CLEAR, fill: black ? "000000" : "D9D9D9", color: "auto" } : undefined,
    children: [
      new Paragraph({
        alignment: header && black ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { after: 0, before: 0 },
        children: [r(String(text), { size: header && black ? 22 : size, bold: header, color: header && black ? "FFFFFF" : undefined })],
      }),
    ],
  });
}
function table(headers, rows, widths, black = false, size = 20) {
  const total = widths.reduce((a, b) => a + b, 0);
  const w = widths.map((x) => Math.round((x * CONTENT_DXA) / total));
  return new Table({
    width: { size: CONTENT_DXA, type: WidthType.DXA },
    columnWidths: w,
    rows: [
      new TableRow({ tableHeader: true, cantSplit: true, children: headers.map((h, i) => cell(h, w[i], true, black, size)) }),
      ...rows.map((row) => new TableRow({ cantSplit: true, children: row.map((c, i) => cell(c, w[i], false, black, size)) })),
    ],
  });
}
const gap = () => new Paragraph({ spacing: { after: 120 }, children: [] });

/* ---------------- contract data ---------------- */
const contractRows = [
  ["Register User", "Allows customers to create an account.", "Shall Req: 1.0", "Email or phone already exists, invalid format, weak password.", "User provides full name, email, phone and password.", "User account is created with role CUSTOMER and a bcrypt-hashed password; access and refresh tokens are issued."],
  ["Login User", "Authenticates users with secure credentials.", "Shall Req: 1.2, 1.4", "Invalid credentials, account disabled, too many failed attempts.", "User provides valid email/phone and password.", "Access and refresh tokens are issued; the role dashboard opens."],
  ["Logout User", "Ends the session and revokes the refresh token.", "Shall Req: 1.3", "Token already revoked or expired.", "User is logged in.", "Refresh token is revoked; the device token is removed."],
  ["Create Driver Account", "Allows an admin to create a driver account.", "Shall Req: 1.1", "Email or phone already exists, caller is not an admin.", "Admin is logged in.", "Driver user and driver profile are created; self-registration as driver stays impossible."],
  ["Manage Truck Types", "Lets the admin add, edit or deactivate a truck category.", "Shall Req: 2.0", "Duplicate code, caller is not an admin.", "Admin is logged in.", "TruckType is created or updated; an inactive type cannot be chosen for new dispatches."],
  ["Update Base Rate", "Adds a new dated base rate to a truck type.", "Shall Req: 2.1", "Zero or negative rate, unknown truck type.", "Admin is logged in and the truck type exists.", "A new BaseRate row is stored with its effective date; old dispatches keep their locked rate."],
  ["Create Dispatch", "Allows a customer to request a truck for a pickup and drop-off.", "Shall Req: 3.0, 2.1", "Past pickup time, identical pickup and drop-off, over-limit truck count.", "Customer is logged in and the truck type is active.", "Dispatch request is created and the current base rate is locked on it."],
  ["Cancel Dispatch", "Allows the customer to cancel before the trip starts.", "Shall Req: 3.1", "Request is not in a cancellable state.", "Request is Draft, Awaiting Route Selection or Pending Admin.", "Request status becomes Cancelled and no trip is created."],
  ["Select Route", "Shows up to three OSM routes and records the chosen one.", "Shall Req: 4.0, 4.1", "Routing service fails, only one route returned.", "Dispatch exists and routes were requested from OSRM.", "Selected route is marked and shown with distance and duration."],
  ["Propose Fare", "Lets the customer propose an amount within the allowed band around the AI estimate.", "Shall Req: 5.0, 5.1", "Amount outside the administrator band, dispatch not awaiting a route.", "A route is selected and the on-device estimate is available.", "Proposal is saved and the dispatch moves to Pending Admin; it is not yet approved."],
  ["Review Request", "Lets the admin approve or reject a pending request.", "Shall Req: 5.2, 6.0", "Request not Pending Admin, rejection reason missing.", "Admin is logged in and the request is Pending Admin.", "Request is approved or rejected with a reason; the action is saved in the AuditLog and the customer is notified."],
  ["Inquire Willingness", "Asks a candidate driver whether the trip is acceptable.", "Shall Req: 6.1", "Driver unavailable, request not approved.", "Request is approved and a candidate driver is selected.", "Driver is notified; the response is stored and the admin is notified when it is received."],
  ["Assign Driver", "Assigns a willing driver and truck and creates the trip.", "Shall Req: 3.2, 6.1, 6.2", "No positive willingness response, driver not available.", "Driver has accepted the willingness inquiry.", "Trip is created in Assigned status with the fare locked, the commission ledger entry and AuditLog row are created, and both parties are notified."],
  ["Update Trip Status", "Moves the trip through its allowed statuses.", "Shall Req: 7.0, 7.1", "Illegal transition, caller is not the assigned driver.", "Trip is assigned and active.", "Trip status, location and timestamp are saved, an AuditLog row is written and the customer is notified."],
  ["Publish GPS Location", "Sends the driver position over Socket.IO during a trip.", "Shall Req: 8.0, 8.2", "Trip sealed, connection lost, unauthorised room.", "Trip is active and the driver is connected.", "lastLat, lastLng and lastLocationAt are stored on the Trip and broadcast to the customer and admin."],
  ["Pay by Stripe", "Collects the locked fare using Stripe Test Mode.", "Shall Req: 10.1, 10.2", "Card declined, signature invalid, duplicate webhook.", "Trip has a locked fare and online payment is chosen.", "Payment is marked paid only after the verified webhook; commission is recorded."],
  ["Confirm Cash", "Records that the driver collected the fare in cash.", "Shall Req: 10.0, 11.1", "Amount mismatch, caller is not the assigned driver.", "Payment is Cash Pending and the trip is delivered.", "Payment becomes Cash Collected; expected commission is added to the ledger."],
  ["Send Message", "Sends a text, image or voice message in the trip chat.", "Shall Req: 9.0, 9.2", "Not a participant, chat is read-only, file type not allowed.", "A chat thread exists for the trip.", "Image or voice media is uploaded to Cloudinary with a signed upload and its URL is saved on the message; the message is saved, delivered live over Socket.IO and kept for 90 days."],
  ["Confirm Commission", "Lets the admin confirm the commission of a completed trip.", "Shall Req: 11.0, 11.1", "Entry already confirmed, caller is not an admin.", "Ledger entry exists for a completed trip.", "Collected and pending commission are updated, adminConfirmedAt is set and an AuditLog row is written."],
  ["Adjust Ledger", "Lets the admin adjust a commission entry.", "Shall Req: 11.2", "Reason missing, caller is not an admin.", "Ledger entry exists for a completed trip.", "Entry is updated with a reason and recorded in the audit log."],
];

/* ---------------- document body ---------------- */
const C = [];

// cover
C.push(new Paragraph({
  spacing: { before: 8200, after: 0 },
  border: { bottom: { style: BorderStyle.SINGLE, size: 36, color: "000000", space: 10 } },
  children: [r("Chapter 3: Design Document (For Object Oriented Approach)", { bold: true, size: 28 })],
}));

/* 3.1 */
C.push(
  h2("3.1. Introduction:"),
  P([
    "Third deliverable is all about the software design. In the previous deliverable, analysis of the system is completed. So we understand the current situation of the problem domain. Now we are ready to strive for a solution for the problem domain by using object-oriented approach. Following artifacts must be included in the 3",
    { t: "rd" },
    " deliverable.",
  ])
);
// fix superscript for "rd"
C[C.length - 1] = new Paragraph({
  alignment: AlignmentType.JUSTIFIED,
  spacing: { after: 120, line: 276 },
  children: [
    r("Third deliverable is all about the software design. In the previous deliverable, analysis of the system is completed. So we understand the current situation of the problem domain. Now we are ready to strive for a solution for the problem domain by using object-oriented approach. Following artifacts must be included in the 3"),
    r("rd", { sup: true }),
    r(" deliverable."),
  ],
});
["Domain Model", "System Sequence Diagram", "Sequence Diagram", "Collaboration Diagram", "Operation Contracts", "Design Class Diagram", "State Transition Diagram", "Data Model"].forEach((t) => C.push(N(t)));
C.push(
  P("", { after: 60 }),
  P("Chapter 1 (Project Feasibility Report) defined Captain Truck as a real-time logistics and dispatch platform for full-truckload booking, built incrementally in Phase I and Phase II with NestJS, PostgreSQL, Socket.IO, Flutter, React, OpenStreetMap services, TensorFlow Lite, Cloudinary, FCM and Stripe Test Mode (Section 1.10)."),
  P("Chapter 2 (Software Requirement Specification) identified the actors Customer, Driver and Administrator, the “shall” statements of the fifteen modules, and the use cases UI_1.1 to UI_6.1. This chapter turns that analysis into an object-oriented design without adding any new actor, use case or requirement. Table 3.1 shows where each use case is realised."),
  tcap("Table 3.1: Use cases of Chapter 2 and the design artifacts that realise them"),
  table(
    ["Use case (Chapter 2)", "Actors", "Shall Req", "Design artifacts in Chapter 3"],
    [
      ["UI_1.1 Customer Registration", "Customer", "1.0, 1.2", "Fig 3.4.1, Fig 3.5.1, Table 3.6"],
      ["UI_1.2 User Login", "Customer, Driver, Administrator", "1.1–1.4", "Fig 3.4.2, Figs 3.5.1–3.5.3, Figs 3.8.1–3.8.3"],
      ["UI_2.1 Create Dispatch", "Customer", "2.0, 2.1, 3.0, 3.1, 4.0–4.2, 5.0", "Figs 3.3.1, 3.4.3, 3.8.4, Table 3.6"],
      ["UI_2.2 Propose Fare", "Customer", "5.1, 5.2", "Figs 3.3.1, 3.4.4, Table 3.6"],
      ["UI_3.1 Admin Assign Driver", "Administrator, Driver", "3.2, 6.0–6.2", "Figs 3.3.1, 3.4.5, 3.4.6, 3.4.7, Table 3.6"],
      ["UI_4.1 Update Trip Status", "Driver, Administrator", "7.0, 8.0–8.2", "Figs 3.3.2, 3.4.8, 3.4.9, 3.8.5"],
      ["UI_5.1 Pay Trip (Stripe / Cash)", "Customer, Driver, Stripe", "7.1, 10.0–10.2, 11.0–11.2", "Figs 3.3.2, 3.4.10, 3.8.6"],
      ["UI_6.1 In-App Chat", "Customer, Driver, Administrator", "9.0–9.2, 12.0, 12.1", "Figs 3.3.2, 3.4.11, Table 3.6"],
    ],
    [2700, 2400, 1700, 2900],
    false,
    18
  )
);

/* 3.2 */
C.push(
  h2("3.2. Domain Model"),
  figure("3.2.1", { maxH: 520, up: 1.3 }),
  caption("Figure 3.2: Domain Model Diagram"),
  P("A domain model is a visual representation of the conceptual classes, or real-world objects, of the problem domain. It is a business object model: it shows the important things of the business and the relationships between them. It is intentionally incomplete. It does not assign responsibilities to classes, and it does not show screens, controllers or database tables. Those appear later as design classes (Section 3.7) and as the data model (Section 3.9)."),
  P("To build the model the conceptual classes were taken from the nouns of the Chapter 2 requirements and use cases. Each class carries only the attributes that the analysis needs. Associations show how the classes are related. Multiplicity (1, 0..1, *, 1..*) states how many objects can take part. A filled diamond is composition: the part cannot exist without the whole. An open diamond is aggregation: the whole groups the parts, but a part can outlive the link. A hollow triangle is generalisation."),
  P([{ t: "Actors. ", b: true }, "User holds the information shared by every account: name, email, phone, password hash, role, status and the FCM device tokens. Customer, Driver and Administrator specialise User, which matches the three actors of Chapter 2. Drivers add licence number, vehicle plate, availability, document links and admin notes. Drivers are created only by an administrator (Shall Req 1.1)."]),
  P([{ t: "Booking. ", b: true }, "A Customer places many DispatchRequest objects. Each request is for one TruckType (Shall Req 2.0), which has a history of BaseRate versions. The request stores a locked copy of the base rate in effect when it was created (Shall Req 2.1). A request is composed of one or more RouteOption objects, up to three alternatives with distance, duration and an AI cost estimate (Shall Req 4.0 and 5.0). A request is fulfilled by at most one Trip, and a trip is created only after approval and assignment (Shall Req 3.2)."]),
  P([{ t: "Trip, payment and commission. ", b: true }, "A Driver drives many Trips. A Trip keeps its status and the last known GPS position with its time (lastLat, lastLng, lastLocationAt), not a full history of positions. A Trip groups zero or more Payment records, because a failed Stripe payment can be followed by a cash payment (Shall Req 10.2). A Trip earns at most one CommissionLedger entry, which records expected, collected and pending commission in integer cents (Shall Req 11.0–11.2)."]),
  P([{ t: "Chat and audit. ", b: true }, "A Trip groups its chat threads (aggregation, because a thread is kept when the trip link is cleared), and a ChatThread is composed of ChatMessage objects of type text, image, voice or preset (Shall Req 9.0). An Administrator writes AuditLog entries for approve, reject, willingness and assign actions (Shall Req 6.0–6.2)."]),
  P("Money is stored as integer cents everywhere in the model, so the sum of bill, commission and payable never suffers rounding error. In the database the three specialisations of User are implemented with a role attribute (CUSTOMER, DRIVER, ADMIN) and a separate DriverProfile table, as shown in the data model of Section 3.9.")
);

/* 3.3 */
C.push(
  h2("3.3. System Sequence Diagram"),
  figure("3.3.1", { maxH: 560, up: 1.2 }),
  caption("Figure 3.3.1: System Sequence Diagram (Part 1: Registration to Willingness Inquiry)"),
  P("A system sequence diagram (SSD) shows the events that the actors send to the system, and the responses the system returns, in time order. The system is a single black box, so no internal objects appear. Each event an actor sends into the system is a system operation, and each is later described by an operation contract (Section 3.6)."),
  P("Figures 3.3.1 and 3.3.2 are one diagram drawn over two pages. Its 63 numbered messages follow the main scenario of Chapter 2 from end to end. External APIs stands for the OSM services, Stripe, FCM and Cloudinary. Socket.IO is part of the system, so its live events are drawn as messages straight to the receiving actor."),
  P([{ t: "Part 1 (messages 1–28). ", b: true }, "Register and login (UI_1.1, UI_1.2); create dispatch with geocoding, OSRM routes, the TFLite trip-cost prediction and the locked base rate (UI_2.1); select route, then propose fare, which is validated against the band and saved as Pending Admin (UI_2.2); administrator review with an AuditLog entry and the willingness inquiry (UI_3.1)."])
);
C.push(
  new Paragraph({ pageBreakBefore: true, spacing: { after: 0 }, keepNext: true, children: [] }),
  figure("3.3.2", { maxH: 560, up: 1.2 }),
  caption("Figure 3.3.2: System Sequence Diagram (Part 2: Willingness Response to Chat)"),
  P([{ t: "Part 2 (messages 29–63). ", b: true }, "The driver accepts the willingness inquiry and the administrator is notified. The administrator confirms the assignment, and the system creates the trip with the locked fare, the commission ledger and the audit entry and notifies both parties (UI_3.1). The driver updates the trip status and the customer receives it over Socket.IO (UI_4.1). An alt fragment shows the two payment paths: Stripe Test Mode with checkout, signed webhook and signature check, or cash confirmed by the driver (UI_5.1). Finally a chat message is sent, its media uploaded to Cloudinary, and the message delivered to the driver (UI_6.1)."]),
  P("The same scenario is expanded into one detailed sequence diagram per use case in Section 3.4, and every incoming event of this diagram appears again as an operation in Table 3.6.")
);

/* 3.4 */
C.push(
  h2("3.4. Sequence Diagram:"),
  P("A sequence diagram shows how the objects of one scenario interact. The horizontal axis lists the participants, and the vertical axis is time. A message is a horizontal arrow between two lifelines, so the order of the arrows is the order of the calls. Because the messages name operations, the sequence diagrams are the source of the operations that the design classes in Section 3.7 must offer."),
  h3("Basic sequence diagram notation"),
  B([{ t: "Actor: ", b: true }, "the stick figure at the left. It starts the scenario and receives the final response."]),
  B([{ t: "System, Database, External APIs: ", b: true }, "the rounded boxes at the top. System is the Captain Truck application (mobile app, admin panel and NestJS API treated as one unit). Database is PostgreSQL. External APIs groups the third-party services: Nominatim, Photon and OSRM, Stripe, FCM and Cloudinary. Socket.IO runs inside the system, so live events go straight to the receiving actor."]),
  B([{ t: "Lifeline: ", b: true }, "the dashed vertical line below each participant. It shows that the participant exists for the whole scenario."]),
  B([{ t: "Activation bar: ", b: true }, "the narrow rectangle on a lifeline while the participant is busy handling a call."]),
  B([{ t: "Message: ", b: true }, "a solid arrow with a filled head is a call. A dashed arrow is a return. An arrow that loops back to the same lifeline is a self message, such as validating data."]),
  B([{ t: "Combined fragment: ", b: true }, "a frame with a label in its corner. An alt frame holds alternative paths separated by a dashed line, and only the path whose guard in square brackets is true runs. A loop frame repeats its messages while its guard holds."]),
  P("The eleven diagrams that follow realise the use cases UI_1.1 to UI_6.1 of Chapter 2. Use cases that contain more than one important scenario (UI_2.2, UI_3.1, UI_4.1) are drawn as more than one diagram. Each diagram is on its own page, with a short reading note above it.", { before: 120 })
);
const seqs = [
  ["3.4.1", "Registration Sequence Diagram", "Use case UI_1.1, Shall Req 1.0 and 1.2. The customer opens the registration form and enters the details: full name, email, phone and password. The system validates the format and checks the database for an existing email or phone. It then hashes the password with bcrypt and stores the new user with the role CUSTOMER, which is set by the server and never by the client. The system returns the user summary together with an access token and a refresh token, so the app can open the dashboard. A duplicate email or phone is rejected with an error."],
  ["3.4.2", "Login Sequence Diagram", "Use case UI_1.2, Shall Req 1.2, 1.3 and 1.4. The same flow serves customers, drivers and administrators, so the actor is shown as User. The user enters email or phone and password. The system validates the format, loads the user and verifies the password against the stored hash. The alt fragment shows the two outcomes. With invalid credentials, or a disabled or locked account, an error is displayed and no token is issued. With valid credentials a refresh token is stored with its token family, and the system returns the access token and opens the role dashboard."],
  ["3.4.3", "Create Dispatch Request Sequence Diagram", "Use case UI_2.1, Shall Req 2.1, 3.0, 4.0–4.2 and 5.0. The customer enters pickup, drop-off and truck type. The system validates the details (no past pickup, no identical points, truck count within the limit), geocodes the addresses with Nominatim or Photon and asks OSRM for up to three route alternatives. The on-device TensorFlow Lite model predicts the trip cost for each route. The current base rate of the truck type is fetched and locked before the request and its routes are saved, and the customer then selects the preferred route."],
  ["3.4.4", "Propose Fare Sequence Diagram", "Use case UI_2.2, Shall Req 5.0–5.2. The system fetches and displays the locked base rate and the advisory AI estimate. The customer enters a proposed fare, and the system checks it against the administrator-configured band around the estimate. In the alt fragment, an amount within the band is saved and the status becomes Pending Admin; an amount out of the band shows the error \u201cAmount out of range\u201d and nothing is saved. The proposal is not an approved fare until the administrator accepts it."],
  ["3.4.5", "Review Dispatch Request Sequence Diagram", "Use case UI_3.1 (first part), Shall Req 5.2 and 6.0. The administrator opens the Pending Admin requests and reviews route details, truck type and count, the AI estimate, the proposed fare and the total bill. In the approve path the decision is saved with an AuditLog entry and the flow continues with the willingness inquiry. In the reject path the system asks for a reason, validates it, saves the status Rejected with the reason and an AuditLog entry, and notifies the customer by push message."],
  ["3.4.6", "Assign Driver Sequence Diagram", "Use case UI_3.1, Shall Req 3.2, 6.1 and 6.2. For an approved request the administrator opens the list of available drivers and sends a willingness inquiry to one of them; the inquiry is audited and the driver is notified by FCM. The administrator then waits for the driver response of Figure 3.4.7. If the driver accepted, the administrator confirms the assignment: the system checks the status rules, creates the Trip with the fare locked and the commission ledger, writes the AuditLog and notifies the customer and the driver. If the driver declined, the administrator selects the next driver. There is no automatic driver matching."],
  ["3.4.7", "Driver Willingness Response Sequence Diagram", "Use case UI_3.1 (driver side), Shall Req 6.1. The driver opens the notification, sees the trip summary (pickup, drop-off, route, truck count and fare) and accepts or declines. The response is saved with an AuditLog entry. If the driver accepted, the administrator is notified that the driver is ready to be assigned. If the driver declined, the driver is marked unavailable for this request and the administrator is notified to select the next driver. The driver then sees that the response was recorded."],
  ["3.4.8", "Update Trip Status Sequence Diagram", "Use case UI_4.1, Shall Req 7.0 and 7.1. The driver opens the active trip and chooses the next status: En Route to Pickup, Arrived at Pickup, In Transit, Delivered, then Completed. The system validates the transition against the current status. A valid transition saves the new status and the location, writes an AuditLog entry, sends a push notification through FCM and a live update to the customer over Socket.IO. An invalid transition displays an error and nothing changes."],
  ["3.4.9", "Live GPS Tracking Sequence Diagram", "Use case UI_4.1, Shall Req 8.0 and 8.2. After the trip starts the driver app shares its location, and the customer opens the live map. The loop fragment repeats every 5–10 seconds while the trip is active: the driver app sends GPS coordinates over an authenticated Socket.IO connection, the system checks the driver and the trip room, saves lastLat, lastLng and lastLocationAt on the trip and broadcasts the position to the customer and the administrator. Socket.IO is part of the system, so the broadcast goes straight to the actors. If the connection is lost the app shows Reconnecting... and resumes; when the trip is completed or cancelled, GPS writes are no longer accepted."],
  ["3.4.10", "Trip Payment Sequence Diagram", "Use case UI_5.1, Shall Req 7.1, 10.0–10.2 and 11.0. The customer sees the final bill and the payment methods. In the Stripe path the system creates a Stripe Test Mode checkout session for the exact fare in cents, with an idempotency key, and redirects the customer. The payment becomes Paid only when the signed webhook arrives and its signature is verified; a success redirect alone does not mark it paid. In the cash path the payment is saved as Cash Pending, the customer pays the driver, and the payment becomes Cash Collected when the assigned driver confirms. In both paths the commission ledger is updated."],
  ["3.4.11", "In-App Chat Sequence Diagram", "Use case UI_6.1, Shall Req 9.0–9.2 and 12.1. The customer opens the trip chat and the system loads the thread and its messages. The customer sends a text, an image or a voice message. The system checks that the sender is a participant, that the chat is not read-only and that the file type is allowed; an unsupported file type shows an error. Otherwise the media is uploaded to Cloudinary with a signed upload, the message is saved with the media URL and delivered to the driver over Socket.IO, with an FCM push when the driver is offline. Messages are kept for 90 days. Smart Reply suggestions are created on the device and are never sent automatically."],
];
seqs.forEach(([id, title, note]) => {
  C.push(h3(title + ":", true), P(note), figure(id, { up: 1.25, maxH: 480 }), caption(`Figure ${id}: ${title}`));
});

/* 3.5 */
C.push(
  h2("3.5. Collaboration Diagram"),
  P("A collaboration diagram (also called a communication diagram) shows the same interaction as a sequence diagram, but the emphasis is on the links between the objects instead of on time. Each message is written beside the link it travels along and carries a sequence number, because position alone no longer shows the order. The diagrams in this chapter are drawn for each actor and follow the messages of the sequence diagrams in Section 3.4."),
  P([{ t: "How to read the diagrams. ", b: true }, "Each box is an object that takes part in the interaction: the actor, the client application (Customer App, Driver App or Admin Panel), the Captain Truck API, the PostgreSQL database and, below the API, the External APIs (OSM, Stripe, Cloudinary and FCM). A line between two boxes is a link. The messages sent along a link in the forward direction are listed above it, beside the arrow that points to the receiver, and the replies are listed below it, beside the arrow that points back. The number in front of each message gives the order of the whole interaction, so the messages can be read 1, 2, 3 and so on across the links. Each actor is drawn in two parts so that the labels stay readable, and the numbering of Part 2 continues from Part 1."]),
  figure("3.5.1a", { maxH: 300, up: 1 }),
  caption("Figure 3.5.1 (a): Collaboration Diagram for Customer (Part 1 of 2)"),
  figure("3.5.1b", { maxH: 300, up: 1 }),
  caption("Figure 3.5.1 (b): Collaboration Diagram for Customer (Part 2 of 2)"),
  P([{ t: "Customer. ", b: true }, "Part 1 covers registration (messages 1–8), creating a dispatch with geocoding, OSRM routes, the locked base rate and the on-device AI cost (9–18), selecting a route (19–24) and proposing a fare that is saved as Pending Admin (25–30). Part 2 covers live tracking over Socket.IO (31–36), paying with Stripe through the checkout and the signed webhook (37–45), paying with cash (46–51), sending a chat message with a Cloudinary upload and an FCM push (52–61) and cancelling a request (62–67). These messages realise UI_1.1, UI_2.1, UI_2.2, UI_4.1, UI_5.1 and UI_6.1."]),
  figure("3.5.2a", { maxH: 300, up: 1 }),
  caption("Figure 3.5.2 (a): Collaboration Diagram for Driver (Part 1 of 2)"),
  figure("3.5.2b", { maxH: 300, up: 1 }),
  caption("Figure 3.5.2 (b): Collaboration Diagram for Driver (Part 2 of 2)"),
  P([{ t: "Driver. ", b: true }, "Part 1 covers login (messages 1–8), answering the willingness inquiry with the administrator notified by FCM (9–22) and updating the trip status (23–30). Part 2 covers sharing the GPS location over Socket.IO (31–36), downloading the offline map, which the app stores on the device (37–38), confirming cash collection (39–44) and sending a chat message (45–52). These messages realise UI_1.2, UI_3.1, UI_4.1, UI_5.1 and UI_6.1."]),
  figure("3.5.3a", { maxH: 300, up: 1 }),
  caption("Figure 3.5.3 (a): Collaboration Diagram for Administrator (Part 1 of 2)"),
  figure("3.5.3b", { maxH: 300, up: 1 }),
  caption("Figure 3.5.3 (b): Collaboration Diagram for Administrator (Part 2 of 2)"),
  P([{ t: "Administrator. ", b: true }, "Part 1 covers login (messages 1–6), listing the Pending Admin requests (7–12), rejecting a request with a reason (13–20), inquiring driver willingness (21–28) and confirming the assignment, which creates the trip, the commission ledger and the audit entry (29–36). Part 2 covers adding a truck type and updating a base rate (37–48), creating a driver account and enabling or disabling a user (49–60), monitoring active trips (61–66), and confirming commission or adjusting a ledger entry (67–78). These messages realise UI_1.2, UI_3.1, UI_4.1 and UI_5.1 and the management requirements of Chapter 2 (Shall Req 1.1, 2.0, 2.1, 11.1, 11.2 and 13.0)."])
);

/* 3.6 */
C.push(
  h2("3.6. Operation Contracts", false),
  P("An operation contract describes the effect of one system operation on the state of the system. The operations are the incoming events of the system sequence diagram. A contract names the responsibility of the operation, the requirement it traces to, the exceptions that can stop it, the state that must hold before it runs (pre-conditions) and the state that holds after it has run (post-conditions). A contract does not describe the algorithm. Post-conditions are written as facts that are true afterwards: an object was created, an attribute was changed, or a link was formed."),
  P("The Cross Reference column gives the “shall” statement of Chapter 2 that the operation satisfies, so every operation can be traced back to a requirement."),
  tcap("Table 3.6: Operation Contracts"),
  table(
    ["Operation", "Responsibility", "Cross Reference", "Exceptions", "Pre-Conditions", "Post-Conditions"],
    contractRows,
    [1300, 1900, 1150, 1700, 1650, 1660],
    true
  ),
  P("Operations that only read data (for example listing requests, or viewing the live map) change no state, so they have no contract.", { before: 160 })
);

/* 3.7 */
C.push(
  h2("3.7. Design Class Diagram"),
  figure("3.7.1", { maxH: 520, up: 1.3 }),
  caption("Figure 3.7: Design Class Diagram"),
  P("The design class diagram refines the domain model. The conceptual classes of Section 3.2 become software classes with typed attributes and with the operations that were found in the sequence diagrams and operation contracts. Visibility is shown with a plus sign for public members. The relationships keep the same multiplicities as the domain model."),
  h3("3.7.1. Create Initial Design Classes"),
  P("Each conceptual class of the domain model becomes an entity design class with the same name. Each client surface and each external service becomes a boundary class. Each use case that coordinates several entities gets a control class. The operations on the entity classes in Figure 3.7 come from the messages of the sequence diagrams: for example createDispatch(), selectRoute() and proposeFare() on Customer, respondWillingness() and updateTripStatus() on Driver, and reviewRequest() and assignDriver() on Administrator."),
  h3("3.7.2. Designing Boundary Classes"),
  P("A boundary class sits between an actor or an external system and the rest of the system. There is one boundary class for each client surface and one for each external protocol. The screens themselves are built with Flutter and React, so the design names only the boundary that talks to the API."),
  tcap("Table 3.7.1: Boundary classes"),
  table(
    ["Boundary class", "Represents", "Used for"],
    [
      ["CustomerApp", "Flutter Customer app (Android and iOS)", "Register, login, dispatch, routes, fare, tracking, payment, chat"],
      ["DriverApp", "Flutter Driver app (Android and iOS)", "Willingness, trip status, GPS, offline map, cash confirmation, chat"],
      ["AdminPanel", "React admin dashboard", "Review, assign, users, truck types and rates, ledger, monitoring"],
      ["OsmClient", "Nominatim, Photon and OSRM", "Geocoding, autocomplete and route alternatives"],
      ["StripeGateway", "Stripe Test Mode", "Checkout session and signed webhook"],
      ["CloudinaryClient", "Signed media upload", "Chat images and voice notes"],
      ["FcmClient", "Firebase Cloud Messaging", "Push notifications"],
      ["SocketGateway", "Socket.IO", "Live GPS and chat events"],
    ],
    [2000, 3100, 4300]
  ),
  h3("3.7.3. Designing Entity Classes"),
  P("Entity classes hold the information that must be remembered. They are the classes drawn in Figure 3.7: User with Customer, Driver and Administrator, TruckType, BaseRate, DispatchRequest, RouteOption, Trip, Payment, CommissionLedger, ChatThread, ChatMessage and AuditLog. They are passive. They enforce their own rules (for example Trip.advance() accepts only a legal next status) but they do not run a use case from start to end."),
  h3("3.7.4. Designing Control Classes"),
  P("A control class runs the flow of a use case and coordinates the entity and boundary classes. It is neither a screen nor a table. In the NestJS API each control class is a module with a controller and a service, so that the order of steps can change without changing the screens or the entities."),
  tcap("Table 3.7.2: Control classes"),
  table(
    ["Control class", "Use cases", "What it coordinates"],
    [
      ["AuthController", "UI_1.1, UI_1.2", "Register, login, refresh, logout, lockout, current user, admin-created drivers"],
      ["UsersController", "UI_1.1, UI_1.2", "Own profile, driver profile, user search, enable or disable"],
      ["DispatchController", "UI_2.1, UI_2.2, UI_3.1", "Create, generate and select routes, band check, approve and assign, reject, cancel"],
      ["TruckTypeController", "UI_2.1", "Truck categories and dated base-rate versions"],
      ["TripController", "UI_4.1", "Legal status change, last known GPS, completion"],
      ["PaymentController", "UI_5.1", "Cash collection, Stripe session, signed webhook, idempotency"],
      ["CommissionController", "UI_5.1", "Expected, collected and pending commission, admin confirmation"],
      ["ChatController", "UI_6.1", "Threads, participant check, messages, report, 90-day clean-up"],
      ["NotificationController", "UI_3.1, UI_4.1", "FCM token registration and push events"],
      ["MediaController", "UI_6.1", "Signed Cloudinary upload configuration"],
    ],
    [2400, 2000, 5000]
  ),
  h3("3.7.5. Identify Persistent Classes"),
  P("A class is persistent when its objects must survive a restart. All entity classes except the live GPS stream are persistent and are stored in PostgreSQL through the relational model of Section 3.9. Refresh tokens are stored as hashes. Live GPS positions and Smart Reply suggestions are not persistent: only the last known position is kept on the Trip, and a suggestion exists only on the device until the user chooses to send it."),
  h3("3.7.6. Define Class Visibility"),
  P("Entity attributes are private to the entity and are read through the API response shapes, so the Flutter and React clients never see database tables. Operations that realise an event of a system sequence diagram are public on their controller. Helpers such as password hashing, status-transition tables and commission calculation are private to their module. Operations are named in camelCase after the result they achieve, such as lockRate(), approve(), advance() and computeFinalBill()."),
  h3("3.7.7. Design Class Relationships"),
  P("Figure 3.7 uses the relationship kinds of the object-oriented approach."),
  B([{ t: "Generalisation: ", b: true }, "Customer, Driver and Administrator are specialisations of User and inherit its attributes and the register(), login(), logout() and updateProfile() operations."]),
  B([{ t: "Composition (filled diamond): ", b: true }, "a DispatchRequest is composed of its RouteOption objects, and a ChatThread is composed of its ChatMessage objects. Deleting the whole deletes the parts."]),
  B([{ t: "Aggregation (open diamond, drawn at the Trip end): ", b: true }, "a Trip groups its Payment records (1 trip to 0..* payments) and its ChatThread objects (1 trip to * threads). A payment is kept for audit, and a chat thread is kept when its trip link is cleared, so the parts can outlive the whole."]),
  B([{ t: "Association: ", b: true }, "a Customer places many DispatchRequests, a Driver is assigned many Trips, a TruckType has many BaseRates, a Trip earns at most one CommissionLedger, and an Administrator writes many AuditLog entries."])
);

/* 3.8 */
C.push(
  h2("3.8. State Chart Diagram"),
  P("A state chart diagram shows the states that an object or a user session can be in, and the events that move it from one state to another. This chapter uses two kinds of state description. The first kind is a state chart for each actor (Figures 3.8.1 to 3.8.3). It starts at the initial state (the black circle), moves through Login and the Dashboard to the functions that the actor can use, and ends at Logout (the circle with a ring). The label on each arrow is the event, for example Creates, Pays or Confirms."),
  figure("3.8.1", { maxH: 330, up: 1 }),
  caption("Figure 3.8.1: State Chart Diagram for Customer"),
  P("The customer logs in and reaches the Dashboard. From there the customer can create a dispatch, select a route and propose a fare; track the live trip; view and cancel requests; pay with cash or with Stripe; and open the chat. Profile leads to Edit Profile and Logout."),
  figure("3.8.2", { maxH: 330, up: 1 }),
  caption("Figure 3.8.2: State Chart Diagram for Driver"),
  P("The driver logs in and reaches the Dashboard. The driver can view assignments and respond to a willingness inquiry, update the trip status and share the GPS location, download the offline map, open the chat, and view the earnings and ledger to confirm cash collection."),
  figure("3.8.3", { maxH: 330, up: 1 }),
  caption("Figure 3.8.3: State Chart Diagram for Administrator"),
  P("The administrator logs in and reaches the Dashboard. The administrator can review requests and reject them or inquire willingness and assign a driver, manage truck types and rates, manage users and create driver accounts, monitor trips, and review the commission ledger to confirm commission or adjust an entry."),
  P([{ t: "Object life cycles. ", b: true }, "The second kind of state description is the state machine of the three business objects whose behaviour depends on their current state: DispatchRequest, Trip and Payment. Figures 3.8.4 to 3.8.6 draw each state machine with UML notation: a rounded box is a state, a labelled arrow is a transition with its triggering event, the black circle is the initial pseudo-state and the ringed circle is a final state. Tables 3.8.1 to 3.8.3 list the same transitions in text. Each transition is the post-condition of an operation contract in Table 3.6. A transition that is not drawn is refused and the object is left unchanged."]),
  figure("3.8.4", { maxH: 300, up: 1 }),
  caption("Figure 3.8.4: State Machine Diagram of a Dispatch Request"),
  tcap("Table 3.8.1: Life cycle of a Dispatch Request"),
  table(
    ["From state", "To state(s)", "Event"],
    [
      ["Draft", "Awaiting Route Selection, Cancelled", "Customer submits the draft; customer cancels"],
      ["Awaiting Route Selection", "Pending Admin, Cancelled", "Customer selects a route and proposes a fare; customer cancels"],
      ["Pending Admin", "Approved / Assigned, Rejected, Cancelled", "Admin approves and assigns; admin rejects with a reason; customer cancels"],
      ["Approved / Assigned", "In Progress, Rejected, Cancelled", "Driver starts the trip; admin unassigns and rejects; admin cancels"],
      ["In Progress", "Completed", "Trip is completed"],
      ["Rejected, Cancelled, Completed", "(final)", "No further change"],
    ],
    [2600, 3300, 3500]
  ),
  figure("3.8.5", { maxH: 260, up: 1 }),
  caption("Figure 3.8.5: State Machine Diagram of a Trip"),
  tcap("Table 3.8.2: Life cycle of a Trip"),
  table(
    ["From state", "To state(s)", "Event"],
    [
      ["Assigned", "En Route to Pickup, Cancelled", "Driver leaves for the pickup point"],
      ["En Route to Pickup", "Arrived at Pickup, Cancelled", "Driver reaches the pickup point"],
      ["Arrived at Pickup", "In Transit, Cancelled", "Cargo is loaded and the trip starts"],
      ["In Transit", "Delivered, Cancelled", "Driver reaches the destination"],
      ["Delivered", "Completed, Cancelled", "Delivery is confirmed and the trip is closed"],
      ["Completed, Cancelled", "(final)", "GPS updates are no longer accepted"],
    ],
    [2600, 3300, 3500]
  ),
  figure("3.8.6", { maxH: 280, up: 1 }),
  caption("Figure 3.8.6: State Machine Diagram of a Payment"),
  tcap("Table 3.8.3: Life cycle of a Payment"),
  table(
    ["From state", "To state(s)", "Event"],
    [
      ["Pending", "Requires Action, Cash Pending, Cancelled", "Stripe needs a step; customer chooses cash; customer cancels"],
      ["Requires Action", "Paid, Failed", "Signed webhook confirms the payment; the card is declined"],
      ["Cash Pending", "Cash Collected", "Assigned driver confirms collection"],
      ["Paid, Failed, Cancelled, Cash Collected", "(final)", "A repeated webhook does not create a second payment"],
    ],
    [2600, 3300, 3500]
  ),
  P("Payment states are kept separate from trip states (Shall Req 7.1 and 10.2), so a trip can be completed while a cash payment is still waiting for confirmation.", { before: 160 })
);

/* 3.9 */
const L = [h2("3.9. Data Model", false), figure("3.9.1", { maxW: 864, maxH: 470, up: 1.6 }), caption("Figure 3.9: Data Model (Entity Relationship Diagram)")];
const R = [];
R.push(
  P("The data model describes the persistent data of the system. Captain Truck uses the relational model on PostgreSQL. An entity is a table, an attribute is a column, and a row is one instance. The primary key («PK») identifies a row, and a foreign key («FK») is the column that implements a relationship. The crow’s-foot symbols show cardinality: a single bar is exactly one, a circle with a bar is zero or one, and a circle with a three-line foot is zero or many. Money columns are integers in cents. Status columns are enumerations whose values are limited by the life cycles in Section 3.8."),
  h3("1. Identify entities"),
  P("An entity must have many instances, so “Captain Truck” itself is not an entity. The fourteen entities are users, driver_profiles, refresh_tokens, audit_logs, truck_types, base_rates, dispatch_requests, route_options, trips, payments, commission_ledger, chat_threads, chat_participants and messages."),
  h3("2. Find relationships and 3. Fill in cardinality"),
  P("Table 3.9.1 lists the relationships of Figure 3.9 with their cardinality. The foreign key always sits on the “many” side."),
  tcap("Table 3.9.1: Entity relationship matrix"),
  table(
    ["From", "To", "Relationship", "Cardinality", "Foreign key"],
    [
      ["users", "refresh_tokens", "owns", "1 to 0..*", "refresh_tokens.userId"],
      ["users", "driver_profiles", "has", "1 to 0..1", "driver_profiles.userId"],
      ["users", "audit_logs", "writes", "0..1 to 0..*", "audit_logs.actorId"],
      ["users", "dispatch_requests", "places", "1 to 0..*", "dispatch_requests.customerId"],
      ["users", "trips", "drives", "1 to 0..*", "trips.driverId"],
      ["users", "commission_ledger", "owes", "1 to 0..*", "commission_ledger.driverId"],
      ["users", "messages", "sends", "1 to 0..*", "messages.senderId"],
      ["users", "chat_participants", "joins", "1 to 0..*", "chat_participants.userId"],
      ["truck_types", "base_rates", "priced by", "1 to 0..*", "base_rates.truckTypeId"],
      ["truck_types", "dispatch_requests", "requested in", "1 to 0..*", "dispatch_requests.truckTypeId"],
      ["dispatch_requests", "route_options", "offers", "1 to 0..* (1..* once routes exist)", "route_options.requestId"],
      ["dispatch_requests", "trips", "fulfilled by", "1 to 0..1", "trips.requestId"],
      ["dispatch_requests", "payments", "paid by", "1 to 0..*", "payments.requestId"],
      ["trips", "payments", "settled by", "1 to 0..*", "payments.tripId"],
      ["trips", "commission_ledger", "earns", "1 to 0..1", "commission_ledger.tripId"],
      ["trips", "chat_threads", "hosts", "1 to 0..*", "chat_threads.tripId"],
      ["chat_threads", "messages", "contains", "1 to 0..*", "messages.threadId"],
      ["chat_threads", "chat_participants", "includes", "1 to 0..*", "chat_participants.threadId"],
    ],
    [1700, 1900, 1400, 2300, 2900],
    false,
    18
  ),
  h3("4. Define primary keys"),
  P("Every table has a surrogate primary key named id. Natural values that must be unique are separate unique columns and not the key: users.email, users.phone, truck_types.code, refresh_tokens.tokenHash, payments.idempotencyKey, trips.requestId, commission_ledger.tripId and the pair (threadId, userId) in chat_participants. A surrogate key keeps the foreign keys stable when an email or a code changes."),
  h3("5. Associative entity"),
  P("The many-to-many relationship between users and chat_threads is resolved by the associative entity chat_participants, which holds one row for each user in each thread. All other relationships are one-to-many or one-to-one, so no further table is needed."),
  h3("6. Map attributes to entities"),
  P("Table 3.9.2 is the data dictionary: the key and the main non-key attributes of each entity. The names follow the implementation schema."),
  tcap("Table 3.9.2: Data dictionary"),
  table(
    ["Entity", "Primary key", "Main attributes"],
    [
      ["users", "id", "email, phone, passwordHash, fullName, role (CUSTOMER, DRIVER, ADMIN), status (ACTIVE, DISABLED, PENDING, REJECTED), fcmTokens, createdAt"],
      ["driver_profiles", "id", "userId, licenseNumber, vehiclePlate, docsUrls, isAvailable, adminNotes"],
      ["refresh_tokens", "id", "userId, tokenHash, familyId, expiresAt, revokedAt"],
      ["audit_logs", "id", "actorId, action, entityType, entityId, metadata, createdAt"],
      ["truck_types", "id", "code, name, capacity, isActive"],
      ["base_rates", "id", "truckTypeId, amountCents, effectiveFrom"],
      ["dispatch_requests", "id", "customerId, truckTypeId, status, truckCount, pickup and drop-off address and coordinates, pickupAt, lockedBaseRateCents, paymentMethod, rejectionReason"],
      ["route_options", "id", "requestId, polyline, distanceMeters, durationSeconds, aiCostCents, isRecommended, isSelected"],
      ["trips", "id", "requestId, driverId, status, finalBillCents, lastLat, lastLng, lastLocationAt, startedAt, completedAt"],
      ["payments", "id", "requestId, tripId, provider (CASH, STRIPE), status, amountCents, currency, stripeSessionId, idempotencyKey"],
      ["commission_ledger", "id", "tripId, driverId, expectedCents, collectedCents, pendingCents, commissionPercent, adminConfirmedAt"],
      ["chat_threads", "id", "tripId, type (DRIVER_CUSTOMER, DRIVER_ADMIN), createdAt"],
      ["chat_participants", "id", "threadId, userId, joinedAt"],
      ["messages", "id", "threadId, senderId, type (TEXT, IMAGE, VOICE, PRESET), body, mediaUrl, reported, createdAt"],
    ],
    [2000, 1100, 6300],
    false,
    18
  ),
  P("Live GPS positions between updates and the coordination cache are not part of the relational data model. Only the last known position is stored on the trip. Media files are stored in Cloudinary, and the database keeps only the asset reference.", { before: 160 })
);

/* ---------------- document ---------------- */
const footerPara = (t, first) =>
  new Paragraph({
    spacing: { after: 0 },
    border: first ? { top: { style: BorderStyle.SINGLE, size: 24, color: "000000", space: 1 } } : undefined,
    children: [r(t, { font: "Arial", size: 16, bold: true })],
  });

const doc = new Document({
  styles: { default: { document: { run: { font: FONT, size: 24 } } } },
  numbering: {
    config: [
      { reference: "items", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 2160, hanging: 360 } } } }] },
      { reference: "bul", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
    ],
  },
  sections: [
    { orient: false, children: C },
    { orient: true, children: L },
    { orient: false, children: R },
    {
      orient: true,
      children: [
        h3("7. Entity Relationship Diagram"),
        figure("3.9.2", { maxW: 864, maxH: 430, up: 1.6 }),
        caption("Figure 3.9.2: Entity Relationship Diagram (Crow’s Foot Notation)"),
        P("Each table lists its primary key (PK) and foreign keys (FK) in the left column and its attributes in the right column. A double bar marks exactly one, a bar with a circle marks zero or one, and a crow’s foot with a circle marks zero or many, as listed in Table 3.9.1."),
      ],
    },
  ].map((s) => ({
    properties: {
      page: {
        size: { width: 12240, height: 15840, orientation: s.orient ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT },
        margin: { top: 1440, right: 1440, bottom: 1440, left: 1440, header: 720, footer: 600 },
      },
    },
    footers: {
      default: new Footer({
        children: [
          footerPara("Department of Software Engineering", true),
          footerPara("© University of Gujrat", false),
          new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 0 }, children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 24 })] }),
        ],
      }),
    },
    children: s.children,
  })),
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(outPath, buf);
  console.log("wrote", outPath, buf.length);
});
