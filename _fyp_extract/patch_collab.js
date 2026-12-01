const fs = require("fs");
const f = __dirname + "/build_ch3_v3.js";
let s = fs.readFileSync(f, "utf8");
const a = s.indexOf('  P("A collaboration diagram (also called a communication diagram)');
const b = s.indexOf("\n);", a);
const block = `  P("A collaboration diagram (also called a communication diagram) shows the same interaction as a sequence diagram, but the emphasis is on the links between the objects instead of on time. Each message is written beside the link it travels along and carries a sequence number, because position alone no longer shows the order. The diagrams in this chapter are drawn for each actor and follow the messages of the sequence diagrams in Section 3.4."),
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
  P([{ t: "Administrator. ", b: true }, "Part 1 covers login (messages 1–6), listing the Pending Admin requests (7–12), rejecting a request with a reason (13–20), inquiring driver willingness (21–28) and confirming the assignment, which creates the trip, the commission ledger and the audit entry (29–36). Part 2 covers adding a truck type and updating a base rate (37–48), creating a driver account and enabling or disabling a user (49–60), monitoring active trips (61–66), and confirming commission or adjusting a ledger entry (67–78). These messages realise UI_1.2, UI_3.1, UI_4.1 and UI_5.1 and the management requirements of Chapter 2 (Shall Req 1.1, 2.0, 2.1, 11.1, 11.2 and 13.0)."])`;
s = s.slice(0, a) + block + s.slice(b);
fs.writeFileSync(f, s);
console.log("ok");
