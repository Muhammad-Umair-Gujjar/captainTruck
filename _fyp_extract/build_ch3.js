const fs = require("fs");
const path = require("path");
const {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  LevelFormat,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} = require("docx");

const figDir = path.join(__dirname, "figures");
const meta = JSON.parse(fs.readFileSync(path.join(figDir, "meta.json"), "utf8"));
const outPath = "D:/FYP/Chapter3_Captain_Truck_Design_Document.docx";

const NAVY = "2F5496";
const PAGE_W = 12240;
const PAGE_H = 15840;
const CONTENT_DXA = 9360;

const thin = { style: BorderStyle.SINGLE, size: 4, color: "666666" };
const borders = { top: thin, bottom: thin, left: thin, right: thin };
const noBorder = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };

function r(text, o = {}) {
  return new TextRun({
    text,
    font: o.font || "Calibri",
    size: o.size || 24,
    bold: !!o.bold,
    italics: !!o.italics,
    color: o.color,
  });
}

function p(text, o = {}) {
  return new Paragraph({
    spacing: { after: o.after ?? 160, before: o.before ?? 0, line: 276 },
    alignment: o.align,
    children: [r(text, o.run || {})],
  });
}

function mixed(runs, o = {}) {
  return new Paragraph({
    spacing: { after: o.after ?? 160, before: o.before ?? 0, line: 276 },
    alignment: o.align,
    children: runs.map((x) => (typeof x === "string" ? r(x) : r(x.text, x))),
  });
}

function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 120 },
    keepNext: true,
    children: [r(text, { font: "Calibri Light", size: 40, color: NAVY })],
  });
}
function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 280, after: 80 },
    keepNext: true,
    children: [r(text, { font: "Calibri Light", size: 32, color: NAVY })],
  });
}
function h3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 220, after: 80 },
    keepNext: true,
    children: [r(text, { font: "Calibri Light", size: 28, color: NAVY })],
  });
}

function bullet(text) {
  return new Paragraph({
    numbering: { reference: "bullets", level: 0 },
    spacing: { after: 60, line: 276 },
    children: [r(text)],
  });
}

function caption(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 60, after: 200 },
    children: [r(text, { bold: true, size: 22 })],
  });
}

function figure(id) {
  const m = meta[id];
  const buf = fs.readFileSync(m.png);
  const maxW = 620;
  const maxH = 680;
  let w = maxW;
  let h = Math.round((m.ph / m.pw) * maxW);
  if (h > maxH) {
    h = maxH;
    w = Math.round((m.pw / m.ph) * maxH);
  }
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 160, after: 40 },
    children: [
      new ImageRun({
        type: "png",
        data: buf,
        transformation: { width: w, height: h },
        altText: { title: `Figure ${id}`, description: `Figure ${id}`, name: `fig-${id}` },
      }),
    ],
  });
}

function cell(text, width, header = false) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders,
    margins: { top: 40, bottom: 40, left: 60, right: 60 },
    verticalAlign: VerticalAlign.CENTER,
    shading: header ? { type: ShadingType.CLEAR, fill: "D6DCE4" } : undefined,
    children: [
      new Paragraph({
        spacing: { after: 0, before: 0 },
        children: [r(String(text), { size: 20, bold: header })],
      }),
    ],
  });
}

function table(headers, rows, widths) {
  const total = widths.reduce((a, b) => a + b, 0);
  const scale = CONTENT_DXA / total;
  const w = widths.map((x) => Math.round(x * scale));
  return new Table({
    width: { size: CONTENT_DXA, type: WidthType.DXA },
    columnWidths: w,
    rows: [
      new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: headers.map((h, i) => cell(h, w[i], true)),
      }),
      ...rows.map(
        (row) =>
          new TableRow({
            cantSplit: true,
            children: row.map((c, i) => cell(c, w[i], false)),
          })
      ),
    ],
  });
}

function contract(rows) {
  return table(["Field", "Description"], rows, [2400, 7000]);
}

const children = [];

children.push(
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 40 },
    children: [r("Department of Software Engineering", { size: 24 })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 40 },
    children: [r("University of Gujrat", { bold: true, size: 28 })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 80 },
    children: [r("Faculty of Computing & IT", { size: 22, italics: true })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 160, after: 40 },
    children: [r("Captain Truck", { bold: true, size: 36, color: NAVY })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 160 },
    children: [r("A Comprehensive Real-Time Logistics and Dispatch Platform", { italics: true, size: 22 })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 80 },
    children: [r("Chapter 3: Design Document (Object-Oriented Approach)", { bold: true, size: 26 })],
  }),
  p("Session: BSSE 2023          Project Advisor: Mr. Touqeer-ul-Ameen", { align: AlignmentType.CENTER, after: 80 }),
);

children.push(
  table(
    ["Name", "Roll No.", "Primary ownership"],
    [
      ["Muhammad Umair", "23011598-062", "NestJS API, realtime, payments, commission"],
      ["Muhammad Ali", "23011598-063", "Flutter Customer and Driver apps, maps, on-device AI"],
      ["Muhammad Shahzaib", "23011598-109", "React Admin panel, documentation, testing"],
    ],
    [3200, 2200, 4000]
  )
);

children.push(
  p("This chapter is the third deliverable. It continues from Chapter 1 (Project Feasibility Report) and Chapter 2 (Software Requirement Specification, object-oriented approach). Analysis of Captain Truck is already complete: actors, shall statements, the traceability matrix, and use cases UI_1.1 through UI_6.1 are fixed. This chapter turns that analysis into an object-oriented design.", { before: 200 }),
  p("Diagrams are black and white so they print cleanly, in the same convention as Chapters 1 and 2. The notation follows the FYP template: conceptual class boxes, system sequence diagrams, sequence lifelines with activation, collaboration diagrams with numbered messages, operation contracts, design classes (boundary, control, entity), state charts, and a relational data model whose entities show Key Data and Non-Key Data with relationship diamonds.")
);

children.push(
  h1("Chapter 3: Design Document (For Object Oriented Approach)"),
  h2("3.1. Introduction"),
  p("The third deliverable is the software design. The previous deliverable finished the analysis of the problem domain. The design now proposes a solution using the object-oriented approach. The artifacts required by the template, and produced here for Captain Truck, are:"),
  bullet("Domain Model"),
  bullet("System Sequence Diagram"),
  bullet("Sequence Diagram"),
  bullet("Collaboration Diagram"),
  bullet("Operation Contracts"),
  bullet("Design Class Diagram"),
  bullet("State chart diagram"),
  bullet("Data Model"),
  p("Captain Truck is four cooperating surfaces that share one NestJS API: the Flutter Customer app, the Flutter Driver app, the React Admin panel, and the API with Socket.IO. Persistent state is stored in PostgreSQL. Money is stored as integer cents in PKR. Live GPS is published over Socket.IO; the Trip row keeps only the last known fix. The design below traces to the use cases already specified in Chapter 2: Customer Registration (UI_1.1), User Login (UI_1.2), Create Dispatch (UI_2.1), Propose Fare (UI_2.2), Admin Assign Driver (UI_3.1), Update Trip Status (UI_4.1), Pay Trip (UI_5.1), and In-App Chat (UI_6.1)."),

  h2("3.2. Domain Model"),
  p("A domain model is a business object model. It shows the important products, deliverables, and events of the domain, and the relationships among them. It is intentionally incomplete: it does not assign worker responsibilities, and it does not show screens or database tables. Those appear later, as boundary classes and as the relational data model."),
  p("The steps used here are the ones required by the template: illustrate the meaningful conceptual classes, show associations, and indicate attributes where they help. The scope of the Captain Truck domain is admin-mediated full-truckload booking: a customer places a dispatch, the platform offers route options and an on-device cost estimate, an administrator confirms driver willingness and assigns a driver, the trip is tracked and paid, and a commission ledger records what the platform is owed."),
  p("Figure 3.2.1 is the booking core. User is one class. The role attribute (CUSTOMER, DRIVER, ADMIN) distinguishes the three actors from Chapter 2, so the model does not subclass User. A driver user may have one DriverProfile. A customer user places many DispatchRequest objects. Each request is for one TruckType and offers one or more RouteOption objects. TruckType has many BaseRate versions; the request locks the rate that is effective at creation. A request is fulfilled by at most one Trip, and a trip is driven by one user."),
  figure("3.2.1"),
  caption("Figure 3.2.1: Domain model — booking concepts"),
  p("Figure 3.2.2 adds the supporting concepts that Chapter 2 already required: payment, commission, chat, and audit. A trip is settled by zero or more Payment records (cash or Stripe Test Mode). A trip earns at most one CommissionLedger row. A trip hosts chat threads, and a thread contains messages. A user records audit entries for approve, reject, willingness, and assign."),
  figure("3.2.2"),
  caption("Figure 3.2.2: Domain model — payment, commission, chat, and audit"),
  p("The fare proposal from use case UI_2.2 is not a separate conceptual class. The on-device estimate is an attribute of the selected RouteOption (aiCostCents). The locked fare is an attribute of Trip (finalBillCents). The adjustment band is an administrator setting checked by the controller before the request moves to PENDING_ADMIN. This keeps the domain model small and matches the objects the system actually stores."),

  h2("3.3. System Sequence Diagram"),
  p("A system sequence diagram (SSD) shows the events an actor sends into the system, in time order, and the system responses. The system is drawn as one black box. Internal objects are hidden. These diagrams expand the basic flows of the Chapter 2 use cases. Each incoming event later becomes one system operation and one operation contract."),
  p("Figure 3.3.1 is Create Dispatch (UI_2.1). The customer submits pickup, drop, truck type, and truck count. The system validates the input, locks the current base rate for that truck type, and returns the new dispatch in status AWAITING_ROUTE_SELECTION."),
  figure("3.3.1"),
  caption("Figure 3.3.1: System sequence diagram — createDispatch"),
  p("Figure 3.3.2 is route selection and fare proposal (UI_2.2). The customer app has already fetched up to three OSM routes and run the on-device estimate. The system operation records the selected route and the AI cost, checks the proposal against the administrator band, and moves the dispatch to PENDING_ADMIN."),
  figure("3.3.2"),
  caption("Figure 3.3.2: System sequence diagram — selectRoute"),
  p("Figure 3.3.3 is Admin Assign Driver (UI_3.1). The administrator first asks whether a candidate driver is willing. Only a positive response allows assign. The system then creates the trip, locks the fare, writes an audit entry, and notifies the parties. Assign without a positive willingness response is rejected."),
  figure("3.3.3"),
  caption("Figure 3.3.3: System sequence diagram — inquireWillingness and assign"),
  p("Figure 3.3.4 is Pay Trip (UI_5.1). Choosing Stripe creates a payment intent for the exact fare in cents. The trip is marked paid only when a verified webhook arrives. Choosing cash sets CASH_PENDING; the driver later confirms collection. A success redirect by itself does not mark the payment paid."),
  figure("3.3.4"),
  caption("Figure 3.3.4: System sequence diagram — startPayment"),

  h2("3.4. Sequence Diagram"),
  p("A sequence diagram shows the objects that take part in one flow and the messages they send, in order. The horizontal axis is the set of objects. The vertical axis is time. Because the messages name operations, the diagram is the source for the operations on the design classes."),

  h3("3.4.1. Defining a Sequence diagram"),
  p("A sequence diagram is made of objects and messages. An object is a rectangle whose name is underlined, in the form objectName : ClassName. A message is a horizontal arrow from the sender’s lifeline to the receiver’s lifeline. A dashed arrow is a return. Time runs downward, so the physical order of the arrows is the order of the calls."),

  h3("3.4.2. Basic Sequence Diagram Symbols and Notations"),
  p("Figure 3.4.1 shows the symbols used in the Captain Truck sequence diagrams, in the same notation as the template."),
  bullet("Class role — a rectangle with an underlined name. Attributes are not listed."),
  bullet("Activation — a narrow bar on the lifeline for the time the object is performing the call."),
  bullet("Message — a filled arrow for a call. A dashed open arrow for a return."),
  bullet("Lifeline — a vertical dashed line. The object exists for as long as the line continues."),
  bullet("Destroy — an X at the end of a lifeline when an object is removed. Captain Truck does not destroy domain objects in the flows below; cancellation changes status instead."),
  bullet("Loop — a rectangle around the repeated messages. Live GPS updates are a loop of this kind: while the trip is not terminal, the driver app publishes a fix."),
  figure("3.4.0"),
  caption("Figure 3.4.1: Sequence diagram symbols used in this chapter"),

  h3("3.4.3. Example"),
  p("Figure 3.4.2 realises the basic flow of Create Dispatch inside the system. The CustomerApp is the boundary. DispatchController is the control object: it asks TruckType for the rate that is effective now, then creates the DispatchRequest. The controller, not the screen, decides the order of the steps. That is centralized control, and the diagram is fork-shaped: most arrows leave the controller and come back."),
  figure("3.4.1"),
  caption("Figure 3.4.2: Sequence diagram — create dispatch"),

  h3("3.4.4. Distributing Control Flow in Sequence Diagrams"),
  p("Centralized control means one object steers the flow and the other objects mostly answer. Decentralized control means each object forwards the work to the next. A fork-shaped diagram is centralized. A stair-shaped diagram is decentralized. Most Captain Truck flows are a mix, with a controller in the middle, because the order of steps can change (a new payment method, a new trip status) and the same entity objects must stay reusable."),
  p("Figure 3.4.3 is the assignment flow and is fork-shaped. AssignmentController notifies the driver, and only after acceptance does it create the Trip and write the AuditLog. The screen does not talk to Trip directly. Changing the order (for example, writing the audit before creating the trip) is a change in one control object."),
  figure("3.4.2"),
  caption("Figure 3.4.3: Sequence diagram — assign driver (centralized / fork)"),
  p("Figure 3.4.4 is send message (UI_6.1) and is stair-shaped. The customer hands the text to the app, the app hands it to ChatController, the controller creates the Message, and the message is emitted on the socket. Each step is the natural next hand-off. Smart Reply stays on the device: the server never sends a suggestion by itself."),
  figure("3.4.3"),
  caption("Figure 3.4.4: Sequence diagram — send chat message (decentralized / stair)"),

  h2("3.5. Collaboration Diagram"),
  p("A collaboration diagram shows the same interaction as a sequence diagram, but it emphasises links. Objects are connected by lines, and messages are numbered along those lines. Sequence numbers are required here, because position does not show order. Collaboration diagrams stay readable when the number of objects is small, which is why this chapter uses one collaboration diagram for the assignment flow and keeps the longer flows as sequence diagrams."),

  h3("3.5.1. Contents of Collaboration Diagrams"),
  p("Figure 3.5.1 is the collaboration for Admin Assign Driver. The administrator invokes the interaction. AssignmentController is the hub. It loads the DispatchRequest, notifies DriverApp, receives acceptance, creates the Trip, and writes the AuditLog. The numbers 1 to 6 are the same order as Figure 3.4.3."),
  figure("3.5.1"),
  caption("Figure 3.5.1: Collaboration diagram — assign driver"),

  h3("3.5.2. Constructs of Collaboration Diagram"),
  p("The constructs used in Figure 3.5.1 are the ones defined by the template."),
  bullet("Object — a circle. The name under the circle is underlined and has the form : ClassName."),
  bullet("Actor — the stick figure at the left, kept at the edge of the diagram. The actor starts the interaction."),
  bullet("Link — a solid line. A message can be sent only along a link."),
  bullet("Message — a numbered label beside the link, in the direction of the receiver. The number is the order. The name is the operation the receiver will own."),

  h2("3.6. Operation Contracts"),
  p("An operation contract states the system state change caused by one system operation. The operation is one incoming event from a system sequence diagram. The contract names the responsibility, the use case it traces to, the exceptions, and the state before and after. It does not describe the algorithm. Postconditions are written in the past tense: an object was created, an attribute was changed, or a link was formed."),
  p("The contracts below cover the system operations that change persistent state. Login and registration follow the same shape and trace to UI_1.1 and UI_1.2: registration creates a User with role CUSTOMER and a hashed password; login issues an access token and a refresh token when the account is active."),

  h3("Contract: createDispatch"),
  contract([
    ["Name", "createDispatch(pickup, drop, truckTypeId, truckCount, notes)"],
    ["Responsibilities", "Open a dispatch and lock the base rate that applies now."],
    ["Cross References", "Use case UI_2.1. System sequence Figure 3.3.1."],
    ["Exceptions", "Missing coordinates, identical pickup and drop, truck count above the cap, unknown or inactive truck type, unauthenticated caller."],
    ["Preconditions", "A customer session exists. The truck type is active and has a base rate."],
    ["Postconditions", "A DispatchRequest was created with status AWAITING_ROUTE_SELECTION. lockedBaseRateCents was set from the current BaseRate. A link was formed to the customer and to the truck type."],
  ]),

  h3("Contract: selectRoute"),
  contract([
    ["Name", "selectRoute(dispatchId, routeId, aiCostCents)"],
    ["Responsibilities", "Record the chosen route and the on-device estimate, and submit the request for admin review."],
    ["Cross References", "Use case UI_2.2. System sequence Figure 3.3.2."],
    ["Exceptions", "Route does not belong to the dispatch. Estimate is outside the administrator band. Dispatch is not awaiting a route."],
    ["Preconditions", "Dispatch status is AWAITING_ROUTE_SELECTION, or the same route is already selected and the call is idempotent."],
    ["Postconditions", "The RouteOption was marked selected and aiCostCents was stored. Dispatch status became PENDING_ADMIN. The customer proposal was checked against the band; it was not treated as an approved fare."],
  ]),

  h3("Contract: assignDriver"),
  contract([
    ["Name", "assignDriver(dispatchId, driverId)"],
    ["Responsibilities", "Create the trip after the driver has accepted the willingness inquiry."],
    ["Cross References", "Use case UI_3.1. Figures 3.3.3, 3.4.3, and 3.5.1."],
    ["Exceptions", "No positive willingness response. Driver is not available. Dispatch is not pending review."],
    ["Preconditions", "An administrator session exists. inquireWillingness for this driver was accepted. The dispatch is PENDING_ADMIN."],
    ["Postconditions", "A Trip was created with status ASSIGNED and finalBillCents locked. Dispatch status became APPROVED_ASSIGNED. An AuditLog entry was written. The driver and the customer were notified."],
  ]),

  h3("Contract: updateTripStatus"),
  contract([
    ["Name", "updateTripStatus(tripId, nextStatus)"],
    ["Responsibilities", "Advance the trip along the legal status path and stamp the time."],
    ["Cross References", "Use case UI_4.1. State chart Figure 3.8.2."],
    ["Exceptions", "The transition is not legal from the current status. The caller is not the assigned driver or an administrator."],
    ["Preconditions", "The trip exists. The caller is allowed to drive this trip."],
    ["Postconditions", "Trip status was changed to nextStatus. When the new status is COMPLETED, finalBillCents was confirmed and a CommissionLedger row was ensured. A real-time event was emitted. An illegal call changed nothing."],
  ]),

  h3("Contract: confirmPayment"),
  contract([
    ["Name", "confirmPayment(tripId, provider, evidence)"],
    ["Responsibilities", "Record that the locked fare was collected, either by a verified Stripe webhook or by the driver confirming cash."],
    ["Cross References", "Use case UI_5.1. System sequence Figure 3.3.4. State chart Figure 3.8.3."],
    ["Exceptions", "Amount does not match finalBillCents. Webhook signature is invalid. Cash is confirmed by someone other than the assigned driver. The payment is already PAID or CASH_COLLECTED."],
    ["Preconditions", "The trip has a locked fare. A Payment row exists in PENDING, REQUIRES_ACTION, or CASH_PENDING."],
    ["Postconditions", "For Stripe, status became PAID only after the webhook. For cash, status became CASH_COLLECTED only after driver confirmation. A duplicate webhook did not create a second payment. The redirect page alone did not change status."],
  ]),

  h3("Contract: sendMessage"),
  contract([
    ["Name", "sendMessage(threadId, type, body, mediaUrl)"],
    ["Responsibilities", "Store a chat message for the participants of a live trip thread."],
    ["Cross References", "Use case UI_6.1. Sequence diagram Figure 3.4.4."],
    ["Exceptions", "Caller is not a participant. The trip chat is locked because the trip is completed or cancelled. Media host is not on the allow list."],
    ["Preconditions", "A ChatThread exists for the trip. The sender is a ChatParticipant."],
    ["Postconditions", "A Message was created and linked to the thread and the sender. A socket event was emitted. The message is subject to the 90-day removal job. A Smart Reply suggestion was not stored unless the user sent it."],
  ]),

  h2("3.7. Design Class Diagram"),
  p("Design classes are the classes that do the work. The domain classes of Section 3.2 are the starting point. They are then split by responsibility into boundary, control, and entity classes. Packages only group those classes; they do not add behaviour."),

  h3("3.7.1. Create Initial Design Classes"),
  p("Each conceptual class in Figures 3.2.1 and 3.2.2 becomes an entity design class with the same name. Each actor-facing surface and each external system becomes a boundary class. Each use-case flow that coordinates several entities becomes a control class. The trace is direct: UI_2.1 and UI_2.2 are DispatchController, UI_3.1 is AssignmentController, UI_4.1 is TripController, UI_5.1 is PaymentController, and UI_6.1 is ChatController."),

  h3("3.7.2. Designing Boundary Classes"),
  p("There is one boundary class for each client surface, and one for each external protocol. The Flutter and React screens are built in their own tools, so the design does not redraw every button. It names the boundary that talks to the API."),
  table(
    ["Boundary class", "Represents", "Talks to"],
    [
      ["CustomerApp", "Customer Flutter app", "Auth, dispatch, payment, chat"],
      ["DriverApp", "Driver Flutter app, including offline map cache", "Trip status, GPS, cash confirm, chat"],
      ["AdminPanel", "React admin panel", "Review, willingness, assign, rates, ledger"],
      ["OsmClient", "Nominatim, Photon, and OSRM", "Route and geocode calls"],
      ["StripeTestGateway", "Stripe Test Mode", "Payment intent and webhook"],
      ["CloudinaryClient", "Signed media upload", "Chat image and voice"],
      ["FcmClient", "Push delivery", "Willingness, status, payment events"],
      ["SocketGateway", "Socket.IO /realtime", "GPS and chat events"],
    ],
    [2400, 3600, 3400]
  ),

  h3("3.7.3. Designing Entity Classes"),
  p("Entity classes are the passive, persistent units of information. They match the domain model. Performance does not require them to be split further: money is already an integer, GPS history is not stored row-by-row in PostgreSQL, and chat messages are a single class distinguished by a type attribute (TEXT, IMAGE, VOICE, PRESET)."),

  h3("3.7.4. Designing Control Classes"),
  p("A control object runs the flow of a use case. It is not a screen and it is not a table. Captain Truck keeps this split because the same trip data is shown in three clients, and because the order of approval steps must be changeable without rewriting the screens. Transaction integrity for assign (status change, trip insert, audit insert, notification) sits in AssignmentController. Payment idempotency sits in PaymentController."),
  table(
    ["Control class", "Use cases", "What it coordinates"],
    [
      ["AuthController", "UI_1.1, UI_1.2", "Register, login, refresh, lockout"],
      ["DispatchController", "UI_2.1, UI_2.2", "Create dispatch, lock rate, select route, band check"],
      ["AssignmentController", "UI_3.1", "Willingness, assign, audit, notify"],
      ["TripController", "UI_4.1", "Legal status change, GPS last fix, completion"],
      ["PaymentController", "UI_5.1", "Stripe intent, webhook, cash confirm"],
      ["ChatController", "UI_6.1", "Participant check, message create, socket emit"],
      ["CommissionController", "FR-13", "Commission percent of the locked fare"],
      ["PricingService", "UI_2.2", "Bill from locked base, truck count, and AI cost"],
    ],
    [2600, 2000, 4800]
  ),

  h3("3.7.5. Identify Persistent Classes"),
  p("A class is marked persistent when some of its instances must survive a restart. Captain Truck persists them in PostgreSQL through the relational model in Section 3.9. Refresh tokens are persistent. Live GPS samples and Smart Reply suggestions are not: GPS is written only as the last fix on Trip, and a suggestion is sent only if the user taps it."),
  table(
    ["Persistent class", "Why it is stored", "Removed or retained"],
    [
      ["User, DriverProfile, RefreshToken", "Account, role, and session family", "Soft-delete user; revoke token"],
      ["TruckType, BaseRate", "Rate history must stay with old dispatches", "Retained; new rate is a new row"],
      ["DispatchRequest, RouteOption, Trip", "The booking and its fulfilment", "Retained"],
      ["Payment, CommissionLedger", "Money and what the platform is owed", "Retained"],
      ["ChatThread, ChatParticipant, Message", "Conversation for the trip", "Message body removed after 90 days"],
      ["AuditLog", "Approve, reject, assign, willingness", "Retained"],
    ],
    [3400, 3600, 2400]
  ),
  p("The design mechanism for persistence is a database management system (PostgreSQL), not an in-memory store and not a flat file. Redis, when used, is a coordination cache and is not the system of record."),

  h3("3.7.6. Define Class Visibility"),
  p("Entity classes are public inside the API package and are not referenced by the Flutter or React code. Clients see response shapes, not tables. Control operations that realise a system sequence event are public on the controller. Helpers that hash a password, check a status transition, or compute commission cents are private to their module."),
  p("Operations are named in camelCase, after the result rather than the steps: lockCurrentRate, selectRoute, assignDriver, updateTripStatus, confirmPayment, sendMessage. Getters and setters for public fields are not listed; the implementation generates them. Class-scope operations are the ones that do not belong to one instance, such as the status-transition tables used by TripController. Those tables are underlined in the implementation because they belong to the class."),
  p("Visibility of each operation follows the sequence diagrams. A message that arrives from a boundary class outside the module is public. A message that stays inside the module, such as PricingService called by DispatchController, is visible inside the package. No operation is left public if the sequence diagrams never call it from outside."),

  h3("3.7.7. Design Class Relationships"),
  p("Figure 3.7.1 draws the four relationship kinds from the template, using Captain Truck classes rather than a generic example."),
  bullet("Composition (filled diamond). A DispatchRequest is composed of its RouteOption rows. Deleting the request deletes the options. The lifetime of the part depends on the whole."),
  bullet("Aggregation (open diamond). A Trip aggregates Payment records. The trip is the whole of the settlement, but a payment row can be retained for audit if the link is cleared."),
  bullet("Association. A User places many DispatchRequest objects. This is not a whole-part relationship."),
  bullet("Dependency (dashed arrow). DispatchController uses OsmClient. The controller does not store the client as part of a dispatch; it calls it."),
  figure("3.7.1"),
  caption("Figure 3.7.1: Composition, aggregation, association, and dependency"),
  p("Figure 3.7.2 is the interface notation from the template. PaymentGateway is an interface: it has no stored fields, and its operations are implemented by a concrete class. StripeTestGateway realises it. Cash collection is a separate boundary, CashCollector, because cash is confirmed by the driver and is not a card charge. The hollow triangle points at the interface."),
  figure("3.7.2"),
  caption("Figure 3.7.2: PaymentGateway interface and its realisation"),
  p("User is not subclassed into Customer, Driver, and Admin. Role is an attribute. That decision avoids three copies of login, chat, and notification behaviour. Figure 3.7.3 groups the design classes into the three stereotypes. Dashed arrows show the only allowed direction of use: boundary depends on control, and control depends on entity."),
  figure("3.7.3"),
  caption("Figure 3.7.3: Design classes grouped as boundary, control, and entity"),

  h2("3.8. State chart diagram"),
  p("A state chart lists the states of one object and the events that move it from one state to another. Captain Truck uses three, because three objects have behaviour that depends on the state they are already in. Each transition is the postcondition of an operation contract. A call that is not drawn here is rejected and leaves the object unchanged."),
  p("Figure 3.8.1 is DispatchRequest. The happy path is DRAFT, AWAITING_ROUTE_SELECTION, PENDING_ADMIN, APPROVED_ASSIGNED, IN_PROGRESS, COMPLETED. The customer may cancel before assignment. The administrator may reject while the request is pending, and may still reject an assignment that has not started. REJECTED, CANCELLED, and COMPLETED have no outgoing transitions."),
  figure("3.8.1"),
  caption("Figure 3.8.1: State chart — DispatchRequest"),
  p("Figure 3.8.2 is Trip. The assigned driver (or an administrator) may move only one step at a time: ASSIGNED, EN_ROUTE_PICKUP, ARRIVED_PICKUP, IN_TRANSIT, DELIVERED, COMPLETED. Skipping a step is refused. CANCELLED is reachable from every state that is not already COMPLETED or CANCELLED."),
  figure("3.8.2"),
  caption("Figure 3.8.2: State chart — Trip"),
  p("Figure 3.8.3 is Payment. The Stripe path runs left to right: PENDING, REQUIRES ACTION when the test card needs a step, then PAID when the webhook is verified. Decline drops straight down from REQUIRES ACTION to FAILED. Cancel drops from PENDING to CANCELLED. The cash path also leaves PENDING, downward: CASH PENDING, then CASH COLLECTED when the assigned driver confirms. PAID and CASH COLLECTED are separate endings. Driver confirmation never marks a Stripe payment paid, and a webhook never marks a cash payment collected."),
  figure("3.8.3"),
  caption("Figure 3.8.3: State chart — Payment"),

  h2("3.9. Data Model"),
  p("The data model is the part of the implementation model that describes persistent data. Captain Truck uses the relational model. An entity is a table. A column has a name and a type. A row is one instance. The primary key identifies the row. A foreign key is the column that implements a relationship. Money columns are integers (cents). Identifiers are strings. Status columns are enumerations constrained by the state charts in Section 3.8."),
  p("The template’s worked example (Department, Employee, Project) is replaced here by the Captain Truck entities. The same eight steps are followed: identify entities, find relationships, draw a rough ERD, fill cardinality, define primary keys, draw the key-based ERD, map attributes, and draw the fully attributed ERD. The fully attributed diagrams use the template’s compartments: the entity name, then Key Data, then Non-Key Data, with a diamond for each relationship."),

  h3("1. Identify entities"),
  p("An entity must have more than one instance, so “Captain Truck” itself is not an entity. The entities are User, DriverProfile, RefreshToken, AuditLog, TruckType, BaseRate, DispatchRequest, RouteOption, Trip, Payment, CommissionLedger, ChatThread, ChatParticipant, and Message."),

  h3("2. Find relationships"),
  p("Table 3.9.1 is the entity-relationship matrix for the pairs that have a relationship. Pairs with no verb are unrelated and are left blank in the diagrams."),
  table(
    ["From", "To", "Relationship", "Cardinality"],
    [
      ["User", "DriverProfile", "has", "1 to 0..1"],
      ["User", "RefreshToken", "owns", "1 to 0..*"],
      ["User", "AuditLog", "writes", "0..1 to 0..*"],
      ["User", "DispatchRequest", "places", "1 to 0..*"],
      ["User", "Trip", "drives", "1 to 0..*"],
      ["TruckType", "BaseRate", "priced by", "1 to 0..*"],
      ["TruckType", "DispatchRequest", "requests", "1 to 0..*"],
      ["DispatchRequest", "RouteOption", "offers", "1 to 1..*"],
      ["DispatchRequest", "Trip", "fulfilled by", "1 to 0..1"],
      ["Trip", "Payment", "settled by", "1 to 0..*"],
      ["Trip", "CommissionLedger", "earns", "1 to 0..1"],
      ["Trip", "ChatThread", "hosts", "1 to 0..*"],
      ["ChatThread", "Message", "contains", "1 to 0..*"],
      ["ChatThread", "ChatParticipant", "includes", "1 to 1..*"],
    ],
    [2400, 2400, 2200, 2400]
  ),
  p("Table 3.9.1: Entity-relationship matrix", { align: AlignmentType.CENTER, before: 80 }),

  h3("3. Draw rough ERD and 4. Fill in cardinality"),
  p("Figure 3.9.1 is the rough ERD for identity. A user has at most one driver profile, owns many refresh tokens, and writes many audit rows. The audit actor is optional, because a system job may write a row with no user."),
  figure("3.9.1"),
  caption("Figure 3.9.1: Rough ERD — User, DriverProfile, RefreshToken, AuditLog"),
  p("Cardinality for the booking and settlement entities is the right-hand column of Table 3.9.1. Two of those numbers are easy to get wrong and are stated again. A dispatch offers at least one route option once routes have been fetched, and is fulfilled by at most one trip. A trip earns at most one commission row. A chat thread includes at least the participants who may read it."),

  h3("5. Define primary keys"),
  p("Every table uses a surrogate primary key. Natural keys that must also be unique are additional unique columns, not the primary key: User.email, User.phone, TruckType.code, Payment.idempotencyKey, and the pair (thread, user) on ChatParticipant. Using a surrogate key keeps foreign keys stable when an email or a truck code changes."),

  h3("6 and 9. Key-based and fully attributed ERD"),
  p("There is no many-to-many relationship that still needs a new associative entity beyond the ones already named. ChatParticipant is the associative entity between ChatThread and User. The other relationships are one-to-many or one-to-one, so the foreign key sits on the “many” side and no extra table is introduced."),
  p("Figure 3.9.2 is the fully attributed ERD for booking. Key Data is the primary key. Non-Key Data lists the attributes and the foreign keys. The drives relationship is the line on the left, from User to Trip, because the driver and the customer are the same User entity with two different links."),
  figure("3.9.2"),
  caption("Figure 3.9.2: Fully attributed ERD — booking"),
  p("Figure 3.9.3 is the fully attributed ERD for payment, commission, and chat. Payment.idempotencyKey is unique so a repeated Stripe webhook cannot insert a second row. CommissionLedger.tripId is unique so a trip cannot earn two ledger rows. Message.threadId and Message.senderId are foreign keys."),
  figure("3.9.3"),
  caption("Figure 3.9.3: Fully attributed ERD — payment, commission, and chat"),

  h3("7 and 8. Identify and map attributes"),
  p("Table 3.9.2 maps the attributes that are not already obvious from the diagrams. Names follow the implementation: cents for money, and status values exactly as drawn on the state charts."),
  table(
    ["Attribute", "Entity", "Notes"],
    [
      ["email, phone, passwordHash, role, status", "User", "role is CUSTOMER, DRIVER, or ADMIN"],
      ["licenseNumber, isAvailable, vehiclePlate", "DriverProfile", "One profile per driver user"],
      ["amountCents, effectiveFrom", "BaseRate", "History of rates; old dispatches keep the locked copy"],
      ["lockedBaseRateCents, truckCount, status", "DispatchRequest", "Status from Figure 3.8.1"],
      ["aiCostCents, isSelected", "RouteOption", "On-device estimate for that route"],
      ["finalBillCents, status, lastLat, lastLng", "Trip", "Status from Figure 3.8.2; last GPS fix only"],
      ["provider, status, amountCents, idempotencyKey", "Payment", "Status from Figure 3.8.3"],
      ["expectedCents, pendingCents, commissionPercent", "CommissionLedger", "Commission is separate from the fare"],
      ["type, body, mediaUrl, reported", "Message", "type is TEXT, IMAGE, VOICE, or PRESET"],
      ["action, entityType, entityId", "AuditLog", "Written on review and assign"],
    ],
    [4200, 2200, 3000]
  ),
  p("Table 3.9.2: Attribute map", { align: AlignmentType.CENTER, before: 80 }),

  h2("3.10. Trace from use cases to design"),
  p("Table 3.10.1 closes the chapter. Every use case described in Chapter 2 has a system operation, a contract or sequence, and at least one persistent entity. No design class is introduced that does not trace to a shall statement or a use case."),
  table(
    ["Use case", "System operation", "Design home", "Persistent result"],
    [
      ["UI_1.1 Register", "register", "AuthController", "User"],
      ["UI_1.2 Login", "login", "AuthController", "RefreshToken"],
      ["UI_2.1 Create Dispatch", "createDispatch", "DispatchController", "DispatchRequest"],
      ["UI_2.2 Propose Fare", "selectRoute", "DispatchController, PricingService", "RouteOption"],
      ["UI_3.1 Assign Driver", "assignDriver", "AssignmentController", "Trip, AuditLog"],
      ["UI_4.1 Trip Status", "updateTripStatus", "TripController", "Trip"],
      ["UI_5.1 Pay Trip", "confirmPayment", "PaymentController", "Payment, CommissionLedger"],
      ["UI_6.1 Chat", "sendMessage", "ChatController", "Message"],
    ],
    [2200, 2000, 2800, 2400]
  ),
  p("Table 3.10.1: Trace from Chapter 2 use cases to this design", { align: AlignmentType.CENTER, before: 80 }),
  p("The design is ready for the next deliverable. Boundary classes map onto the Flutter and React clients, control classes map onto the NestJS modules, and the entities in Figures 3.9.2 and 3.9.3 map onto the relational tables. State charts in Section 3.8 are the rules those modules must enforce.")
);

const doc = new Document({
  styles: {
    default: {
      document: {
        run: { font: "Calibri", size: 24 },
        paragraph: { spacing: { after: 160, line: 276 } },
      },
      heading1: {
        run: { font: "Calibri Light", size: 40, color: NAVY },
        paragraph: { spacing: { before: 360, after: 120 }, keepNext: true },
      },
      heading2: {
        run: { font: "Calibri Light", size: 32, color: NAVY },
        paragraph: { spacing: { before: 280, after: 80 }, keepNext: true },
      },
      heading3: {
        run: { font: "Calibri Light", size: 28, color: NAVY },
        paragraph: { spacing: { before: 220, after: 80 }, keepNext: true },
      },
    },
  },
  numbering: {
    config: [
      {
        reference: "bullets",
        levels: [
          {
            level: 0,
            format: LevelFormat.BULLET,
            text: "•",
            alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 720, hanging: 360 } } },
          },
        ],
      },
    ],
  },
  sections: [
    {
      properties: {
        page: {
          size: { width: PAGE_W, height: PAGE_H },
          margin: { top: 1440, right: 1440, bottom: 1440, left: 1440, header: 720, footer: 720 },
        },
      },
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [r("Captain Truck  |  Chapter 3  |  Design Document", { size: 18, color: "595959", italics: true })],
            }),
          ],
        }),
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                r("University of Gujrat  ·  BSSE 2023  ·  Page ", { size: 18, color: "595959" }),
                new TextRun({ children: [PageNumber.CURRENT], font: "Calibri", size: 18, color: "595959" }),
              ],
            }),
          ],
        }),
      },
      children,
    },
  ],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(outPath, buf);
  console.log("wrote", outPath, buf.length);
});
