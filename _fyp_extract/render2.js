const fs = require("fs");
const path = require("path");
const { Resvg } = require("@resvg/resvg-js");
const { seqDiagram, buildClassDiagram, flowDiagram, buildErd } = require("./lib/ref_uml");

const OUT = path.join(__dirname, "figures2");
fs.mkdirSync(OUT, { recursive: true });
const meta = {};

function save(id, fig, scale = 2) {
  fs.writeFileSync(path.join(OUT, `fig_${id}.svg`), fig.svg);
  const r = new Resvg(fig.svg, {
    fitTo: { mode: "zoom", value: scale },
    font: { loadSystemFonts: false, fontFiles: ["C:/Windows/Fonts/arial.ttf", "C:/Windows/Fonts/arialbd.ttf", "C:/Windows/Fonts/ariali.ttf"], defaultFontFamily: "Arial" },
  });
  const png = r.render();
  fs.writeFileSync(path.join(OUT, `fig_${id}.png`), png.asPng());
  meta[id] = { width: fig.width, height: fig.height, pw: png.width, ph: png.height };
}

/* DSL helpers */
const U = { C: "cust", D: "drv", A: "adm", S: "sys", B: "db", X: "ext", P: "pay" };
function seq(lines, numbered) {
  let n = 0;
  return lines.map((l) => {
    const sep = l.startsWith("|");
    const t = sep ? l.slice(1) : l;
    const m = t.match(/^([A-Z])(-->|->)([A-Z]):\s*(.*)$/);
    if (!m) throw new Error("bad line " + l);
    n += 1;
    return { from: U[m[1]], to: U[m[3]], type: m[2] === "-->" ? "ret" : "call", label: m[4], sep, n };
  });
}
const P = {
  cust: { id: "cust", kind: "actor", label: "Customer" },
  drv: { id: "drv", kind: "actor", label: "Driver" },
  adm: { id: "adm", kind: "actor", label: "Administrator" },
  sys: { id: "sys", kind: "box", label: "System" },
  db: { id: "db", kind: "box", label: "Database" },
  ext: { id: "ext", kind: "box", label: "External APIs" },
  pay: { id: "pay", kind: "box", label: "Stripe (Test)" },
};
const S = (...ids) => ids.map((i) => P[i]);

/* ---------------- Domain model + design class diagram ---------------- */
save("3.2.1", buildClassDiagram(false));
save("3.7.1", buildClassDiagram(true));
save("3.9.1", buildErd());

/* ---------------- System sequence diagram ---------------- */
const ssd = seq(
  [
    "C->S: Register & Login",
    "S->B: Verify & Save User",
    "B-->S: Success",
    "S-->C: Dashboard Access",
    "|C->S: Create Dispatch Request",
    "S->X: Geocode Addresses (Nominatim)",
    "X-->S: Coordinates",
    "S->X: Fetch 2-3 Routes (OSRM)",
    "X-->S: Route Options",
    "S->B: Save Request & Routes",
    "B-->S: Saved",
    "S-->C: Routes with AI Trip Cost",
    "|C->S: Select Route & Propose Fare",
    "S->B: Lock Base Rate & Submit",
    "B-->S: Saved",
    "S-->C: Request Pending Review",
    "|A->S: Review Request & Inquire Driver Willingness",
    "S->B: Save Review Decision",
    "B-->S: Saved",
    "S->X: Send Push Notification (FCM)",
    "X-->S: Delivered",
    "S-->A: Willingness Requested",
    "|D->S: Respond Willingness",
    "S->B: Save Response",
    "B-->S: Saved",
    "S-->D: Response Recorded",
    "|A->S: Assign Driver & Truck",
    "S->B: Create Trip & Commission Ledger",
    "B-->S: Created",
    "S->X: Notify Customer & Driver (FCM)",
    "X-->S: Delivered",
    "S-->A: Trip Assigned",
    "|D->S: Update Trip Status",
    "S->B: Save Status & Location",
    "B-->S: Saved",
    "S-->D: Status Updated",
    "|C->S: Pay Trip (Cash / Stripe)",
    "S->X: Create Stripe Test Checkout",
    "X-->S: Payment Confirmed",
    "S->B: Update Payment & Ledger",
    "B-->S: Updated",
    "S-->C: Payment Receipt",
    "|C->S: Send Chat Message",
    "S->B: Save Message",
    "B-->S: Saved",
    "S-->D: Message Delivered (Socket.IO)",
  ],
  true
);
// map External APIs/ Database column naming
const ssdOpts = { participants: S("cust", "drv", "adm", "sys", "db", "ext"), numbered: true, footer: true, font: 12, rowH: 25, sepH: 8, minGap: 80 };
save("3.3.1", seqDiagram({ ...ssdOpts, messages: ssd.slice(0, 22) }), 2);
save("3.3.2", seqDiagram({ ...ssdOpts, messages: ssd.slice(22) }), 2);

/* ---------------- Sequence diagrams ---------------- */
const SEQ = {
  "3.4.1": seq([
    "C->S: Open Registration Screen",
    "S-->C: Display Registration Form",
    "|C->S: Select Role and Enter Details",
    "S->S: Validate Data Format",
    "|C->S: Click \"Register\" Button",
    "S->B: Check for Existing Accounts",
    "B-->S: Account Not Found",
    "S->B: Store User Information",
    "B-->S: Information Saved",
    "S-->C: Issue Access & Refresh Tokens",
  ]),
  "3.4.2": seq([
    "C->S: Open Login Screen",
    "S-->C: Display Login Form",
    "|C->S: Enter Email/Phone and Password",
    "S->S: Validate Data Format",
    "S->B: Fetch User by Credentials",
    "B-->S: User Record",
    "S->S: Verify Password Hash",
    "S->B: Store Refresh Token",
    "B-->S: Token Saved",
    "S-->C: Open Role Dashboard",
  ]),
  "3.4.3": seq([
    "C->S: Open New Dispatch Screen",
    "S-->C: Display Dispatch Form",
    "|C->S: Enter Pickup, Drop-off and Truck Type",
    "S->S: Validate Dispatch Details",
    "S->X: Geocode Addresses (Nominatim/Photon)",
    "X-->S: Coordinates",
    "S->X: Request Route Options (OSRM)",
    "X-->S: 2-3 Route Options",
    "S->S: Predict AI Trip Cost (TFLite)",
    "S->B: Save Dispatch Request and Routes",
    "B-->S: Request Saved",
    "S-->C: Display Routes with Trip Cost",
    "|C->S: Select Preferred Route",
    "S->B: Mark Route Selected",
    "B-->S: Selection Saved",
    "S-->C: Confirm Route Selection",
  ]),
  "3.4.4": seq([
    "C->S: Open Fare Screen",
    "S-->C: Display Locked Base Rate",
    "|C->S: Enter Proposed Fare",
    "S->S: Validate Fare Amount",
    "S->B: Save Proposed Fare",
    "B-->S: Fare Saved",
    "S->B: Set Status \"Pending Review\"",
    "B-->S: Status Updated",
    "S-->C: Request Sent for Admin Review",
  ]),
  "3.4.5": seq([
    "A->S: Open Pending Requests",
    "S->B: Fetch Pending Requests",
    "B-->S: Request List",
    "S-->A: Display Requests",
    "|A->S: Review Request Details",
    "S-->A: Display Route, Fare and Truck Type",
    "|A->S: Approve or Reject Request",
    "S->B: Update Request Status",
    "B-->S: Status Updated",
    "S->X: Notify Customer (FCM)",
    "X-->S: Delivered",
    "S-->A: Decision Recorded",
  ]),
  "3.4.6": seq([
    "A->S: Open Assignment Screen",
    "S->B: Fetch Available Drivers and Trucks",
    "B-->S: Driver List",
    "S-->A: Display Available Drivers",
    "|A->S: Inquire Driver Willingness",
    "S->X: Notify Driver (FCM)",
    "X-->S: Delivered",
    "S-->A: Inquiry Sent",
    "|A->S: Select Driver and Confirm Assignment",
    "S->S: Check Trip Status Rules",
    "S->B: Create Trip and Commission Ledger",
    "B-->S: Trip Created",
    "S->X: Notify Customer and Driver (FCM)",
    "X-->S: Delivered",
    "S-->A: Driver Assigned",
  ]),
  "3.4.7": seq([
    "D->S: Open Assignment Notification",
    "S->B: Fetch Assignment Details",
    "B-->S: Assignment Details",
    "S-->D: Display Trip Summary",
    "|D->S: Accept or Decline Willingness",
    "S->B: Save Driver Response",
    "B-->S: Response Saved",
    "S-->D: Confirm Response Recorded",
  ]),
  "3.4.8": seq([
    "D->S: Open Active Trip",
    "S->B: Fetch Trip",
    "B-->S: Trip Data",
    "S-->D: Display Trip Status Controls",
    "|D->S: Select Next Status",
    "S->S: Validate Status Transition",
    "S->B: Save New Trip Status",
    "B-->S: Status Saved",
    "S->X: Notify Customer (Socket.IO / FCM)",
    "X-->S: Delivered",
    "S-->D: Display Updated Status",
  ]),
  "3.4.9": seq([
    "D->S: Start Sharing Location",
    "S-->D: Confirm Tracking Active",
    "|D->S: Send GPS Coordinates",
    "S->B: Save Last Known Location",
    "B-->S: Location Saved",
    "S->X: Broadcast Location (Socket.IO)",
    "X-->S: Delivered",
    "S-->D: Acknowledge Update",
    "|C->S: Open Live Tracking Map",
    "S-->C: Display Truck Position on Map",
  ]),
  "3.4.10": seq([
    "C->S: Open Payment Screen",
    "S->B: Fetch Final Bill",
    "B-->S: Final Bill",
    "S-->C: Display Amount and Payment Methods",
    "|C->S: Choose Cash-on-Pickup or Stripe",
    "S->X: Create Stripe Test Checkout Session",
    "X-->S: Session Confirmed",
    "S->B: Save Payment and Update Commission Ledger",
    "B-->S: Payment Saved",
    "S-->C: Display Payment Receipt",
  ]),
  "3.4.11": seq([
    "C->S: Open Trip Chat",
    "S->B: Fetch Chat Thread and Messages",
    "B-->S: Messages",
    "S-->C: Display Conversation",
    "|C->S: Send Text, Image or Voice Message",
    "S->S: Validate Participant and Thread State",
    "S->B: Save Message",
    "B-->S: Message Saved",
    "S->X: Deliver via Socket.IO / FCM",
    "X-->S: Delivered",
    "S-->C: Message Sent",
  ]),
};
const SEQP = {
  "3.4.1": S("cust", "sys", "db"),
  "3.4.2": S("cust", "sys", "db"),
  "3.4.3": S("cust", "sys", "db", "ext"),
  "3.4.4": S("cust", "sys", "db"),
  "3.4.5": S("adm", "sys", "db", "ext"),
  "3.4.6": S("adm", "sys", "db", "ext"),
  "3.4.7": S("drv", "sys", "db"),
  "3.4.8": S("drv", "sys", "db", "ext"),
  "3.4.9": [P.drv, P.cust, P.sys, P.db, P.ext],
  "3.4.10": S("cust", "sys", "db", "ext"),
  "3.4.11": S("cust", "sys", "db", "ext"),
};
// fix 3.4.9: customer lane messages are to/from sys; keep order drv, cust, sys
Object.entries(SEQ).forEach(([id, msgs]) => {
  save(id, seqDiagram({ participants: SEQP[id], messages: msgs, font: 13, rowH: 34, sepH: 16, minGap: 190 }), 2);
});

/* ---------------- Collaboration + state charts ---------------- */
const customer = {
  actor: "Customer",
  items: [
    { label: "Create Dispatch", call: "CreateDispatch()", verb: "Creates", side: "up", kids: [{ label: "Select Route", call: "SelectRoute()", verb: "Selects", kids: [{ label: "Propose Fare", call: "ProposeFare()", verb: "Proposes", kids: [] }] }] },
    { label: "Track Trip", call: "TrackTrip()", verb: "Tracks", side: "up", kids: [] },
    { label: "My Requests", call: "ViewRequests()", verb: "Views", side: "down", kids: [{ label: "Cancel Request", call: "CancelRequest()", verb: "Cancels", kids: [] }] },
    { label: "Pay Trip", call: "PayTrip()", verb: "Pays", side: "down", kids: [{ label: "Cash on Pickup", call: "ChooseCash()", verb: "Chooses cash", kids: [] }, { label: "Stripe Test", call: "PayStripe()", verb: "Pays by card", kids: [] }] },
    { label: "Chat", call: "OpenChat()", verb: "Opens", side: "down", kids: [{ label: "Send Message", call: "SendMessage()", verb: "Sends", kids: [] }] },
  ],
};
const driver = {
  actor: "Driver",
  items: [
    { label: "Assignments", call: "ViewAssignments()", verb: "Views", side: "up", kids: [{ label: "Respond Willingness", call: "RespondWillingness()", verb: "Responds", kids: [] }] },
    { label: "Update Trip Status", call: "UpdateTripStatus()", verb: "Updates", side: "up", kids: [{ label: "Share GPS Location", call: "ShareLocation()", verb: "Shares", kids: [] }] },
    { label: "Offline Map", call: "DownloadOfflineMap()", verb: "Downloads", side: "up", kids: [] },
    { label: "Chat", call: "OpenChat()", verb: "Opens", side: "down", kids: [{ label: "Send Message", call: "SendMessage()", verb: "Sends", kids: [] }] },
    { label: "Earnings & Ledger", call: "ViewLedger()", verb: "Views", side: "down", kids: [{ label: "Confirm Cash", call: "ConfirmCash()", verb: "Confirms", kids: [] }] },
  ],
};
const admin = {
  actor: "Administrator",
  items: [
    { label: "Review Requests", call: "ReviewRequests()", verb: "Reviews", side: "up", kids: [{ label: "Reject Request", call: "RejectRequest()", verb: "Rejects", kids: [] }, { label: "Assign Driver", call: "AssignDriver()", verb: "Assigns", kids: [] }] },
    { label: "Manage Rates", call: "ManageRates()", verb: "Manages", side: "up", kids: [{ label: "Add Truck Type", call: "AddTruckType()", verb: "Adds", kids: [] }, { label: "Update Base Rate", call: "UpdateRate()", verb: "Updates", kids: [] }] },
    { label: "Manage Users", call: "ManageUsers()", verb: "Manages", side: "up", kids: [{ label: "Create Driver Account", call: "CreateDriver()", verb: "Creates", kids: [] }, { label: "Enable / Disable User", call: "SetUserStatus()", verb: "Changes status", kids: [] }] },
    { label: "Monitor Trips", call: "MonitorTrips()", verb: "Monitors", side: "down", kids: [] },
    { label: "Commission Ledger", call: "ViewLedger()", verb: "Views", side: "down", kids: [{ label: "Confirm Cash", call: "ConfirmCash()", verb: "Confirms", kids: [] }, { label: "Adjust Entry", call: "AdjustEntry()", verb: "Adjusts", kids: [] }] },
    { label: "Moderate Chat", call: "ModerateChat()", verb: "Moderates", side: "down", kids: [{ label: "Review Reports", call: "ReviewReports()", verb: "Reviews", kids: [] }] },
  ],
};
const clone = (o) => JSON.parse(JSON.stringify(o));
[["3.5.1", customer], ["3.5.2", driver], ["3.5.3", admin]].forEach(([id, spec]) => save(id, flowDiagram(clone(spec), "collab"), 2));
[["3.8.1", customer], ["3.8.2", driver], ["3.8.3", admin]].forEach(([id, spec]) => save(id, flowDiagram(clone(spec), "state"), 2));

fs.writeFileSync(path.join(OUT, "meta.json"), JSON.stringify(meta, null, 1));
console.log(JSON.stringify(meta));
