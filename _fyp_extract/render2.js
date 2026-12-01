const fs = require("fs");
const path = require("path");
const { Resvg } = require("@resvg/resvg-js");
const { seqDiagram, buildClassDiagram, flowDiagram, buildErd, stateMachine, collabDiagram, buildCrowErd } = require("./lib/ref_uml");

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

/* DSL helpers: "X->Y: label", "X-->Y: label", "|" prefix = new group,
 * "ALT: guard" / "LOOP: guard" / "ELSE: guard" / "END" = combined fragments */
const U = { C: "cust", D: "drv", A: "adm", S: "sys", B: "db", X: "ext", P: "pay" };
function seq(lines, start = 0) {
  let n = start;
  return lines.map((l) => {
    const f = l.match(/^(ALT|LOOP|ELSE|END)(?::\s*(.*))?$/);
    if (f) {
      if (f[1] === "END") return { frag: "end" };
      if (f[1] === "ELSE") return { frag: "else", guard: f[2] };
      return { frag: "start", kind: f[1].toLowerCase(), guard: f[2] };
    }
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
const countMsgs = (list) => list.filter((m) => !m.frag).length;

/* ---------------- Domain model + design class diagram ---------------- */
save("3.2.1", buildClassDiagram(false));
save("3.7.1", buildClassDiagram(true));
save("3.9.1", buildErd());
save("3.9.2", buildCrowErd());

/* ---------------- System sequence diagram ---------------- */
const ssd1 = seq([
  "C->S: Register & Login",
  "S->B: Hash Password, Verify & Save User",
  "B-->S: Success",
  "S-->C: Access Token & Role Dashboard",
  "|C->S: Create Dispatch Request",
  "S->X: Geocode Addresses (Nominatim)",
  "X-->S: Coordinates",
  "S->X: Fetch 2-3 Routes (OSRM)",
  "X-->S: Route Options",
  "S->S: Predict AI Trip Cost (TFLite)",
  "S->B: Lock Base Rate, Save Request & Routes",
  "B-->S: Saved",
  "S-->C: Routes with AI Trip Cost",
  "|C->S: Select Route",
  "S->B: Save Selected Route",
  "B-->S: Saved",
  "S-->C: Route Selected",
  "|C->S: Propose Fare",
  "S->S: Validate Fare within Allowed Band",
  "S->B: Save Fare, Status \"Pending Admin\"",
  "B-->S: Saved",
  "S-->C: Request Pending Admin",
  "|A->S: Review & Approve Request",
  "S->B: Save Decision & AuditLog",
  "B-->S: Saved",
  "S->X: Inquire Driver Willingness (FCM)",
  "X-->S: Delivered",
  "S-->A: Willingness Requested",
]);
const ssd2 = seq(
  [
    "|D->S: Respond Willingness (Accept)",
    "S->B: Save Response & AuditLog",
    "B-->S: Saved",
    "S->X: Notify Admin (FCM)",
    "X-->S: Delivered",
    "S-->A: Driver Accepted",
    "|A->S: Confirm Driver & Truck Assignment",
    "S->B: Create Trip (Lock Fare), Ledger & AuditLog",
    "B-->S: Created",
    "S->X: Notify Customer & Driver (FCM)",
    "X-->S: Delivered",
    "S-->A: Trip Assigned",
    "|D->S: Update Trip Status",
    "S->B: Save Status, Location & AuditLog",
    "B-->S: Saved",
    "S-->C: Status Update (Socket.IO)",
    "S-->D: Status Updated",
    "ALT: Pay with Stripe",
    "C->S: Pay with Stripe",
    "S->X: Create Stripe Test Checkout",
    "X-->S: Checkout URL",
    "X->S: Signed Webhook (Payment Succeeded)",
    "S->S: Verify Webhook Signature",
    "S->B: Mark Paid & Update Ledger",
    "B-->S: Updated",
    "S-->C: Payment Receipt",
    "ELSE: Pay with Cash",
    "D->S: Confirm Cash Collected",
    "S->B: Save Cash Collected & Ledger",
    "B-->S: Updated",
    "S-->D: Cash Confirmed",
    "END",
    "|C->S: Send Chat Message (Text/Image/Voice)",
    "S->X: Upload Media (Cloudinary)",
    "X-->S: Media URL",
    "S->B: Save Message",
    "B-->S: Saved",
    "S-->D: Message Delivered (Socket.IO)",
  ],
  countMsgs(ssd1)
);
const ssdOpts = { participants: S("cust", "drv", "adm", "sys", "db", "ext"), numbered: true, footer: true, font: 12, rowH: 25, sepH: 8, minGap: 80 };
save("3.3.1", seqDiagram({ ...ssdOpts, messages: ssd1 }), 2);
save("3.3.2", seqDiagram({ ...ssdOpts, messages: ssd2 }), 2);
console.log("SSD parts:", countMsgs(ssd1), countMsgs(ssd2));

/* ---------------- Sequence diagrams ---------------- */
const SEQ = {
  "3.4.1": seq([
    "C->S: Open Registration Screen",
    "S-->C: Display Registration Form",
    "|C->S: Enter Details",
    "S->S: Validate Data Format",
    "|C->S: Click \"Register\" Button",
    "S->B: Check for Existing Accounts",
    "B-->S: Account Not Found",
    "S->S: Hash Password (bcrypt)",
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
    "ALT: Invalid credentials",
    "S-->C: Display Error: Invalid Credentials",
    "ELSE: Valid credentials",
    "S->B: Store Refresh Token",
    "B-->S: Token Saved",
    "S-->C: Return Access Token & Open Role Dashboard",
    "END",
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
    "S->B: Fetch & Lock Base Rate",
    "B-->S: Base Rate Locked",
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
    "S->B: Fetch Locked Base Rate & AI Estimate",
    "B-->S: Base Rate & Estimate",
    "S-->C: Display Base Rate & AI Estimate",
    "|C->S: Enter Proposed Fare",
    "S->S: Validate Fare Amount against Band",
    "ALT: Amount within band",
    "S->B: Save Fare, Set Status \"Pending Admin\"",
    "B-->S: Status Updated",
    "S-->C: Request Sent for Admin Review",
    "ELSE: Amount out of band",
    "S-->C: Display Error: Amount out of range",
    "END",
  ]),
  "3.4.5": seq([
    "A->S: Open Pending Requests",
    "S->B: Fetch \"Pending Admin\" Requests",
    "B-->S: Request List",
    "S-->A: Display Requests",
    "|A->S: Review Request Details",
    "S-->A: Display Route, Fare and Truck Type",
    "ALT: Approve",
    "A->S: Approve Request",
    "S->B: Save Approval & AuditLog",
    "B-->S: Saved",
    "S-->A: Approved: Proceed to Willingness Inquiry",
    "ELSE: Reject",
    "A->S: Reject Request",
    "S-->A: Prompt for Rejection Reason",
    "A->S: Enter Rejection Reason",
    "S->S: Validate Reason",
    "S->B: Save \"Rejected\", Reason & AuditLog",
    "B-->S: Saved",
    "S->X: Notify Customer (FCM)",
    "X-->S: Delivered",
    "S-->A: Rejection Recorded",
    "END",
  ]),
  "3.4.6": seq([
    "A->S: Open Assignment Screen",
    "S->B: Fetch Available Drivers and Trucks",
    "B-->S: Driver List",
    "S-->A: Display Available Drivers",
    "|A->S: Inquire Driver Willingness",
    "S->B: Save Inquiry & AuditLog",
    "B-->S: Saved",
    "S->X: Notify Driver (FCM)",
    "X-->S: Delivered",
    "S-->A: Awaiting Driver Response (Fig 3.4.7)",
    "ALT: Driver accepted",
    "A->S: Confirm Assignment",
    "S->S: Check Dispatch Status Rules",
    "S->B: Create Trip (Lock Fare) & Commission Ledger",
    "B-->S: Trip Created",
    "S->B: Save AuditLog",
    "B-->S: Saved",
    "S->X: Notify Customer and Driver (FCM)",
    "X-->S: Delivered",
    "S-->A: Driver Assigned",
    "ELSE: Driver declined",
    "S-->A: Display Decline: Select Next Driver",
    "END",
  ]),
  "3.4.7": seq([
    "D->S: Open Willingness Notification",
    "S->B: Fetch Request Details",
    "B-->S: Request Details",
    "S-->D: Display Trip Summary",
    "|D->S: Accept or Decline",
    "S->B: Save Driver Response & AuditLog",
    "B-->S: Response Saved",
    "ALT: Accepted",
    "S->X: Notify Admin (FCM)",
    "X-->S: Delivered",
    "S-->A: Driver Accepted: Ready to Assign",
    "ELSE: Declined",
    "S->B: Mark Driver Unavailable for this Request",
    "B-->S: Updated",
    "S->X: Notify Admin (FCM)",
    "X-->S: Delivered",
    "S-->A: Driver Declined: Select Next Driver",
    "END",
    "S-->D: Confirm Response Recorded",
  ]),
  "3.4.8": seq([
    "D->S: Open Active Trip",
    "S->B: Fetch Trip",
    "B-->S: Trip Data",
    "S-->D: Display Trip Status Controls",
    "|D->S: Select Next Status",
    "S->S: Validate Status Transition",
    "ALT: Valid transition",
    "S->B: Save New Trip Status & Location",
    "B-->S: Status Saved",
    "S->B: Save AuditLog",
    "B-->S: Saved",
    "S->X: Push Notification (FCM)",
    "X-->S: Delivered",
    "S->C: Status Update (Socket.IO)",
    "S-->D: Display Updated Status",
    "ELSE: Invalid transition",
    "S-->D: Display Error: Invalid Status Transition",
    "END",
  ]),
  "3.4.9": seq([
    "D->S: Start Sharing Location",
    "S-->D: Confirm Tracking Active",
    "|C->S: Open Live Tracking Map",
    "S-->C: Display Truck Position on Map",
    "LOOP: Every 5-10 seconds while trip is active",
    "D->S: Send GPS Coordinates (Socket.IO)",
    "S->S: Verify Driver & Trip Room",
    "S->B: Save Last Known Location",
    "B-->S: Location Saved",
    "S->C: Broadcast Location (Socket.IO)",
    "S->A: Broadcast Location (Socket.IO)",
    "ALT: Connection lost",
    "S-->D: Reconnecting...",
    "ELSE: Connected",
    "S-->D: Acknowledge Update",
    "END",
    "END",
  ]),
  "3.4.10": seq([
    "C->S: Open Payment Screen",
    "S->B: Fetch Final Bill",
    "B-->S: Final Bill",
    "S-->C: Display Amount and Payment Methods",
    "ALT: Pay with Stripe",
    "C->S: Choose Stripe",
    "S->X: Create Stripe Test Checkout Session",
    "X-->S: Checkout URL",
    "S-->C: Redirect to Stripe Checkout",
    "X->S: Signed Webhook (Payment Succeeded)",
    "S->S: Verify Webhook Signature",
    "S->B: Save \"Paid\" & Update Commission Ledger",
    "B-->S: Saved",
    "S-->C: Display Payment Receipt",
    "ELSE: Pay with Cash",
    "C->S: Choose Cash on Pickup",
    "S->B: Save \"Cash Pending\"",
    "B-->S: Saved",
    "S-->C: Pay Driver in Cash",
    "D->S: Confirm Cash Collected",
    "S->B: Save \"Cash Collected\" & Commission Ledger",
    "B-->S: Saved",
    "S-->D: Cash Confirmed",
    "END",
  ]),
  "3.4.11": seq([
    "C->S: Open Trip Chat",
    "S->B: Fetch Chat Thread and Messages",
    "B-->S: Messages",
    "S-->C: Display Conversation",
    "|C->S: Send Text, Image or Voice Message",
    "S->S: Validate Participant, Thread & File Type",
    "ALT: Unsupported file type",
    "S-->C: Display Error: Unsupported File Type",
    "ELSE: Text or supported media",
    "S->X: Upload Media (Cloudinary, signed)",
    "X-->S: Media URL",
    "S->B: Save Message with Media URL",
    "B-->S: Message Saved",
    "S->D: Deliver Message (Socket.IO)",
    "S->X: Push Notification if Offline (FCM)",
    "X-->S: Delivered",
    "S-->C: Message Sent",
    "END",
  ]),
};
const SEQP = {
  "3.4.1": S("cust", "sys", "db"),
  "3.4.2": [{ ...P.cust, label: "User" }, P.sys, P.db],
  "3.4.3": S("cust", "sys", "db", "ext"),
  "3.4.4": S("cust", "sys", "db"),
  "3.4.5": S("adm", "sys", "db", "ext"),
  "3.4.6": S("adm", "sys", "db", "ext"),
  "3.4.7": S("drv", "sys", "db", "ext", "adm"),
  "3.4.8": S("drv", "sys", "db", "ext", "cust"),
  "3.4.9": S("drv", "sys", "db", "cust", "adm"),
  "3.4.10": S("cust", "drv", "sys", "db", "ext"),
  "3.4.11": S("cust", "sys", "db", "ext", "drv"),
};
Object.entries(SEQ).forEach(([id, msgs]) => {
  save(id, seqDiagram({ participants: SEQP[id], messages: msgs, font: 13, rowH: 34, sepH: 16, minGap: 190 }), 2);
});

/* ---------------- Collaboration + state charts ---------------- */
const customer = {
  actor: "Customer",
  items: [
    { label: "Create Dispatch", call: "CreateDispatch()", verb: "Creates", side: "up", kids: [{ label: "Select Route", call: "SelectRoute()", verb: "Selects", kids: [{ label: "Propose Fare", call: "ProposeFare()", verb: "Proposes", kids: [] }] }] },
    { label: "Track Live Trip", call: "TrackLiveTrip()", verb: "Tracks", side: "up", kids: [] },
    { label: "My Requests", call: "ViewRequests()", verb: "Views", side: "down", kids: [{ label: "Cancel Request", call: "CancelRequest()", verb: "Cancels", kids: [] }] },
    { label: "Pay Trip", call: "PayTrip()", verb: "Pays", side: "down", kids: [{ label: "Pay with Cash", call: "PayWithCash()", verb: "Chooses cash", kids: [] }, { label: "Pay with Stripe", call: "PayWithStripe()", verb: "Pays by card", kids: [] }] },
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
    { label: "Review Requests", call: "ReviewRequests()", verb: "Reviews", side: "up", kids: [{ label: "Reject Request", call: "RejectRequest()", verb: "Rejects", kids: [] }, { label: "Inquire Willingness", call: "InquireWillingness()", verb: "Inquires", kids: [{ label: "Assign Driver", call: "AssignDriver()", verb: "Assigns", kids: [] }] }] },
    { label: "Manage Rates", call: "ManageRates()", verb: "Manages", side: "up", kids: [{ label: "Add Truck Type", call: "AddTruckType()", verb: "Adds", kids: [] }, { label: "Update Base Rate", call: "UpdateRate()", verb: "Updates", kids: [] }] },
    { label: "Manage Users", call: "ManageUsers()", verb: "Manages", side: "up", kids: [{ label: "Create Driver Account", call: "CreateDriver()", verb: "Creates", kids: [] }, { label: "Enable / Disable User", call: "SetUserStatus()", verb: "Changes status", kids: [] }] },
    { label: "Monitor Trips", call: "MonitorTrips()", verb: "Monitors", side: "down", kids: [] },
    { label: "Commission Ledger", call: "ViewLedger()", verb: "Views", side: "down", kids: [{ label: "Confirm Commission", call: "ConfirmCommission()", verb: "Confirms", kids: [] }, { label: "Adjust Entry", call: "AdjustEntry()", verb: "Adjusts", kids: [] }] },
  ],
};
const clone = (o) => JSON.parse(JSON.stringify(o));
/* Collaboration diagrams: object chain with numbered messages (actor, client, API, database, external) */
const cm = (text) =>
  text
    .trim()
    .split("\n")
    .map((l) => {
      const m = l.trim().match(/^(\w+)>(\w+):\s*(.+)$/);
      if (!m) throw new Error("bad collab line " + l);
      return [m[1], m[2], m[3]];
    });
const api = { id: "S", label: "Captain Truck API\n(NestJS)" };
const pg = { id: "D", label: "PostgreSQL\n(Neon)" };
const ext = { id: "X", label: "External APIs\n(OSM / Stripe /\nCloudinary / FCM)", under: "S" };
const collab = (id, actor, client, part1, part2) => {
  const objs = [{ id: "U", label: actor }, { id: "A", label: client }, api, pg, ext];
  const m1 = cm(part1);
  const m2 = cm(part2);
  save(`${id}a`, collabDiagram({ objects: objs, messages: m1 }), 2);
  save(`${id}b`, collabDiagram({ objects: objs, messages: m2, start: m1.length }), 2);
};
collab(
  "3.5.1",
  "Customer",
  "Customer App\n(Flutter)",
  `
  U>A: OpenRegistration()
  A>S: Register(details)
  S>D: CheckExistingUser()
  D>S: NotFound()
  S>D: SaveUser(bcryptHash)
  D>S: Saved()
  S>A: IssueTokens()
  A>U: DisplayDashboard()
  U>A: EnterDispatchDetails()
  A>S: CreateDispatch()
  S>X: GeocodeAddresses(Nominatim)
  X>S: Coordinates()
  S>X: FetchRoutes(OSRM)
  X>S: RouteOptions()
  S>D: LockBaseRateSaveRequest()
  D>S: Saved()
  S>A: ReturnRoutes()
  A>U: DisplayRoutesAndAICost(TFLite)
  U>A: SelectRoute()
  A>S: SaveSelectedRoute()
  S>D: UpdateSelectedRoute()
  D>S: Updated()
  S>A: RouteSelected()
  A>U: DisplayFareScreen()
  U>A: ProposeFare(amount)
  A>S: SubmitFare()
  S>D: SaveFarePendingAdmin()
  D>S: Saved()
  S>A: PendingAdmin()
  A>U: DisplayRequestStatus()
  `,
  `
  U>A: OpenLiveTracking()
  A>S: JoinTripRoom(Socket.IO)
  S>D: FetchTrip()
  D>S: TripData()
  S>A: BroadcastLocation()
  A>U: DisplayTruckOnMap()
  U>A: PayWithStripe()
  A>S: CreateCheckout()
  S>X: CreateStripeSession()
  X>S: CheckoutURL()
  X>S: SignedWebhook()
  S>D: MarkPaidUpdateLedger()
  D>S: Updated()
  S>A: PaymentConfirmed()
  A>U: DisplayReceipt()
  U>A: PayWithCash()
  A>S: ChooseCash()
  S>D: SaveCashPending()
  D>S: Saved()
  S>A: CashPending()
  A>U: DisplayPayDriverInCash()
  U>A: SendMessage()
  A>S: SendChatMessage()
  S>X: UploadMedia(Cloudinary)
  X>S: MediaURL()
  S>D: SaveMessage()
  D>S: Saved()
  S>X: PushNotification(FCM)
  X>S: Delivered()
  S>A: MessageSent()
  A>U: DisplayMessage()
  U>A: CancelRequest()
  A>S: CancelDispatch()
  S>D: UpdateStatusCancelled()
  D>S: Updated()
  S>A: Cancelled()
  A>U: DisplayCancelled()
  `
);
collab(
  "3.5.2",
  "Driver",
  "Driver App\n(Flutter)",
  `
  U>A: OpenApp()
  A>S: Login(credentials)
  S>D: SelectUserByEmail()
  D>S: UserRecord()
  S>D: StoreRefreshToken()
  D>S: Stored()
  S>A: IssueTokens()
  A>U: DisplayDashboard()
  U>A: OpenWillingnessRequest()
  A>S: FetchRequestDetails()
  S>D: SelectRequest()
  D>S: RequestDetails()
  S>A: TripSummary()
  A>U: DisplayTripSummary()
  U>A: AcceptOrDecline()
  A>S: RespondWillingness()
  S>D: SaveResponseAuditLog()
  D>S: Saved()
  S>X: NotifyAdmin(FCM)
  X>S: Delivered()
  S>A: ResponseRecorded()
  A>U: DisplayConfirmation()
  U>A: SelectNextStatus()
  A>S: UpdateTripStatus()
  S>D: SaveStatusLocationAudit()
  D>S: Saved()
  S>X: NotifyCustomer(FCM)
  X>S: Delivered()
  S>A: StatusUpdated()
  A>U: DisplayUpdatedStatus()
  `,
  `
  U>A: StartSharingLocation()
  A>S: SendGPS(Socket.IO)
  S>D: SaveLastLocation()
  D>S: Saved()
  S>A: Acknowledge()
  A>U: DisplayTrackingActive()
  U>A: DownloadOfflineMap(area)
  A>U: DisplayMapSaved()
  U>A: ConfirmCashCollected()
  A>S: ConfirmCash()
  S>D: SaveCashCollectedLedger()
  D>S: Saved()
  S>A: CashConfirmed()
  A>U: DisplayLedger()
  U>A: SendMessage()
  A>S: SendChatMessage()
  S>X: UploadMedia(Cloudinary)
  X>S: MediaURL()
  S>D: SaveMessage()
  D>S: Saved()
  S>A: MessageSent()
  A>U: DisplayMessage()
  `
);
collab(
  "3.5.3",
  "Administrator",
  "Admin Panel\n(React)",
  `
  U>A: OpenAdminPanel()
  A>S: Login(credentials)
  S>D: SelectUserCheckRole()
  D>S: UserRecord()
  S>A: IssueTokens()
  A>U: DisplayDashboard()
  U>A: OpenPendingRequests()
  A>S: ListPendingAdmin()
  S>D: SelectPendingRequests()
  D>S: RequestList()
  S>A: Requests()
  A>U: DisplayRequests()
  U>A: RejectRequest(reason)
  A>S: RejectDispatch()
  S>D: SaveRejectedReasonAudit()
  D>S: Saved()
  S>X: NotifyCustomer(FCM)
  X>S: Delivered()
  S>A: Rejected()
  A>U: DisplayRejection()
  U>A: InquireWillingness(driver)
  A>S: SendWillingnessInquiry()
  S>D: SaveInquiryAudit()
  D>S: Saved()
  S>X: NotifyDriver(FCM)
  X>S: Delivered()
  S>A: InquirySent()
  A>U: DisplayAwaitingResponse()
  U>A: ConfirmAssignment()
  A>S: AssignDriver()
  S>D: CreateTripLedgerAudit()
  D>S: TripCreated()
  S>X: NotifyCustomerDriver(FCM)
  X>S: Delivered()
  S>A: Assigned()
  A>U: DisplayTripAssigned()
  `,
  `
  U>A: AddTruckType()
  A>S: CreateTruckType()
  S>D: InsertTruckType()
  D>S: Stored()
  S>A: Created()
  A>U: DisplayTruckTypes()
  U>A: UpdateBaseRate()
  A>S: SetBaseRate()
  S>D: InsertBaseRateAudit()
  D>S: Stored()
  S>A: Updated()
  A>U: DisplayRates()
  U>A: CreateDriverAccount()
  A>S: CreateDriver()
  S>D: InsertUserDriverProfile()
  D>S: Stored()
  S>A: Created()
  A>U: DisplayUsers()
  U>A: EnableDisableUser()
  A>S: UpdateUserStatus()
  S>D: UpdateStatusAudit()
  D>S: Updated()
  S>A: Confirmation()
  A>U: DisplayUpdatedUser()
  U>A: MonitorTrips()
  A>S: ListActiveTrips()
  S>D: SelectTrips()
  D>S: TripList()
  S>A: LiveLocations(Socket.IO)
  A>U: DisplayTripsOnMap()
  U>A: ConfirmCommission()
  A>S: ConfirmCommission()
  S>D: UpdateLedgerAudit()
  D>S: Updated()
  S>A: Confirmation()
  A>U: DisplayLedger()
  U>A: AdjustEntry(reason)
  A>S: AdjustLedger()
  S>D: UpdateLedgerAudit()
  D>S: Updated()
  S>A: Confirmation()
  A>U: DisplayLedger()
  `
);
[["3.8.1", customer], ["3.8.2", driver], ["3.8.3", admin]].forEach(([id, spec]) => save(id, flowDiagram(clone(spec), "state"), 2));

/* ---------------- Object state machines ---------------- */
save(
  "3.8.4",
  stateMachine({
    states: [
      { id: "s", kind: "start", x: -30, y: 0 },
      { id: "draft", label: "Draft", x: 130, y: 0, w: 140 },
      { id: "await", label: "Awaiting Route Selection", x: 360, y: 0, w: 140 },
      { id: "pend", label: "Pending Admin", x: 590, y: 0, w: 140 },
      { id: "rej", label: "Rejected", x: 645, y: -120, w: 240 },
      { id: "e1", kind: "end", x: 850, y: -120 },
      { id: "appr", label: "Approved & Assigned", x: 680, y: 140, w: 140 },
      { id: "prog", label: "In Progress", x: 950, y: 140, w: 140 },
      { id: "done", label: "Completed", x: 950, y: 280, w: 140 },
      { id: "e2", kind: "end", x: 1090, y: 280 },
      { id: "canc", label: "Cancelled", x: 410, y: 280, w: 700 },
      { id: "e3", kind: "end", x: 410, y: 370 },
    ],
    transitions: [
      { from: "s", to: "draft", label: "create" },
      { from: "draft", to: "await", label: "routes fetched" },
      { from: "await", to: "pend", label: "fare proposed" },
      { from: "pend", to: "rej", label: "reject", x: 560 },
      { from: "appr", to: "rej", label: "reject", x: 735 },
      { from: "rej", to: "e1" },
      { from: "pend", to: "appr", label: "approve + assign", x: 630, lx: 636, ly: 75 },
      { from: "appr", to: "prog", label: "trip started" },
      { from: "prog", to: "done", label: "trip completed" },
      { from: "done", to: "e2" },
      { from: "draft", to: "canc", label: "cancel", x: 130 },
      { from: "await", to: "canc", label: "cancel", x: 360 },
      { from: "pend", to: "canc", label: "cancel", x: 540, lx: 480, ly: 75 },
      { from: "appr", to: "canc", label: "cancel", x: 700, lx: 706, ly: 222 },
      { from: "canc", to: "e3" },
    ],
  }),
  2
);
save(
  "3.8.5",
  stateMachine({
    states: [
      { id: "s", kind: "start", x: -30, y: 0 },
      { id: "asg", label: "Assigned", x: 130, y: 0, w: 140 },
      { id: "enr", label: "En Route to Pickup", x: 360, y: 0, w: 140 },
      { id: "arr", label: "Arrived at Pickup", x: 590, y: 0, w: 140 },
      { id: "tra", label: "In Transit", x: 820, y: 0, w: 140 },
      { id: "canc", label: "Cancelled", x: 440, y: 140, w: 760 },
      { id: "e1", kind: "end", x: 440, y: 230 },
      { id: "del", label: "Delivered", x: 860, y: 280, w: 140 },
      { id: "done", label: "Completed", x: 620, y: 280, w: 140 },
      { id: "e2", kind: "end", x: 470, y: 280 },
    ],
    transitions: [
      { from: "s", to: "asg", label: "assign" },
      { from: "asg", to: "enr", label: "start trip" },
      { from: "enr", to: "arr", label: "arrived" },
      { from: "arr", to: "tra", label: "picked up" },
      { from: "tra", to: "del", label: "delivered", x: 875 },
      { from: "del", to: "done", label: "complete" },
      { from: "done", to: "e2" },
      { from: "asg", to: "canc", label: "cancel", x: 130 },
      { from: "enr", to: "canc", label: "cancel", x: 360 },
      { from: "arr", to: "canc", label: "cancel", x: 590 },
      { from: "tra", to: "canc", label: "cancel", x: 780 },
      { from: "del", to: "canc", label: "cancel", x: 805, lx: 811, ly: 230 },
      { from: "canc", to: "e1" },
    ],
  }),
  2
);
save(
  "3.8.6",
  stateMachine({
    states: [
      { id: "s", kind: "start", x: -30, y: 0 },
      { id: "pend", label: "Pending", x: 130, y: 0, w: 140 },
      { id: "req", label: "Requires Action", x: 380, y: 0, w: 140 },
      { id: "paid", label: "Paid", x: 670, y: 0, w: 140 },
      { id: "e1", kind: "end", x: 810, y: 0 },
      { id: "fail", label: "Failed", x: 380, y: 130, w: 140 },
      { id: "e2", kind: "end", x: 520, y: 130 },
      { id: "canc", label: "Cancelled", x: 130, y: -120, w: 140 },
      { id: "e3", kind: "end", x: 270, y: -120 },
      { id: "cpend", label: "Cash Pending", x: 130, y: 260, w: 140 },
      { id: "ccol", label: "Cash Collected", x: 380, y: 260, w: 140 },
      { id: "e4", kind: "end", x: 520, y: 260 },
    ],
    transitions: [
      { from: "s", to: "pend", label: "create" },
      { from: "pend", to: "cpend", label: "cash chosen" },
      { from: "pend", to: "req", label: "Stripe checkout" },
      { from: "req", to: "paid", label: "webhook: succeeded" },
      { from: "paid", to: "e1" },
      { from: "req", to: "fail", label: "card declined" },
      { from: "fail", to: "e2" },
      { from: "pend", to: "canc", label: "cancel" },
      { from: "canc", to: "e3" },
      { from: "cpend", to: "ccol", label: "driver confirms cash" },
      { from: "ccol", to: "e4" },
    ],
  }),
  2
);

fs.writeFileSync(path.join(OUT, "meta.json"), JSON.stringify(meta, null, 1));
console.log(JSON.stringify(meta));
