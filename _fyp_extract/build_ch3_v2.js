const fs = require("fs");
const path = require("path");
const {
  AlignmentType, BorderStyle, Document, Footer, ImageRun, LevelFormat, Packer, PageBreak, PageNumber,
  Paragraph, ShadingType, Table, TableCell, TableRow, TabStopType, TextRun, VerticalAlign, WidthType,
} = require("docx");

const figDir = path.join(__dirname, "figures2");
const meta = JSON.parse(fs.readFileSync(path.join(figDir, "meta.json"), "utf8"));
const outPath = process.argv[2] || "D:/FYP/Chapter3_Captain_Truck_Design_Document.docx";

const FONT = "Times New Roman";
const CONTENT_DXA = 9360;

function r(text, o = {}) {
  return new TextRun({ text, font: o.font || FONT, size: o.size || 24, bold: !!o.bold, italics: !!o.italics, color: o.color, superScript: o.sup });
}
function p(text, o = {}) {
  return new Paragraph({
    alignment: o.align ?? AlignmentType.JUSTIFIED,
    spacing: { after: o.after ?? 120, before: o.before ?? 0, line: 276 },
    keepNext: o.keepNext,
    pageBreakBefore: o.pageBreakBefore,
    children: Array.isArray(text) ? text : [r(text, o.run || {})],
  });
}
function h2(text, pageBreak = true) {
  return new Paragraph({
    spacing: { before: 0, after: 200 },
    keepNext: true,
    pageBreakBefore: pageBreak,
    outlineLevel: 1,
    children: [r(text, { bold: true, size: 28 })],
  });
}
function sub(text, pageBreak = false) {
  return new Paragraph({
    spacing: { before: 0, after: 160 },
    keepNext: true,
    pageBreakBefore: pageBreak,
    children: [r(text, { bold: true, size: 24 })],
  });
}
function caption(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 60, after: 240 },
    children: [r(text, { bold: true, italics: true, size: 20 })],
  });
}
function figure(id, o = {}) {
  const m = meta[id];
  const buf = fs.readFileSync(path.join(figDir, `fig_${id}.png`));
  const maxW = o.maxW || 624;
  const maxH = o.maxH || 620;
  let scale = Math.min(maxW / m.width, maxH / m.height, o.up || 1.1);
  const w = Math.round(m.width * scale);
  const h = Math.round(m.height * scale);
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 80, after: 40 },
    keepNext: true,
    children: [new ImageRun({ type: "png", data: buf, transformation: { width: w, height: h }, altText: { title: `Figure ${id}`, description: `Figure ${id}`, name: `fig-${id}` } })],
  });
}

const thin = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
const borders = { top: thin, bottom: thin, left: thin, right: thin };
function cell(text, width, header) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders,
    margins: { top: 50, bottom: 50, left: 70, right: 70 },
    verticalAlign: header ? VerticalAlign.BOTTOM : VerticalAlign.BOTTOM,
    shading: header ? { type: ShadingType.CLEAR, fill: "000000", color: "auto" } : undefined,
    children: [
      new Paragraph({
        alignment: header ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { after: 0, before: 0 },
        children: [r(text, { size: header ? 22 : 20, bold: header, color: header ? "FFFFFF" : undefined })],
      }),
    ],
  });
}
const W = [1300, 1900, 1150, 1700, 1650, 1660];
const contractRows = [
  ["Register User", "Allows customers to create an account.", "Shall Req: 1.0", "Email or phone already exists, invalid format, weak password.", "User provides full name, email, phone and password.", "User account is created with role CUSTOMER and a hashed password; tokens are issued."],
  ["Login User", "Authenticates users with secure credentials.", "Shall Req: 1.1", "Invalid credentials, account disabled, too many failed attempts.", "User provides valid email/phone and password.", "Access and refresh tokens are issued; the role dashboard opens."],
  ["Create Dispatch", "Allows a customer to request a truck for a pickup and drop-off.", "Shall Req: 4.0", "Past pickup time, identical pickup and drop-off, over-limit truck count.", "Customer is logged in and the truck type is active.", "Dispatch request is created and the current base rate is locked on it."],
  ["Select Route", "Shows up to three OSM routes and records the chosen one.", "Shall Req: 5.1", "Routing service fails, only one route returned.", "Dispatch exists and routes were requested from OSRM.", "Selected route is marked and shown with distance and duration."],
  ["Propose Fare", "Lets the customer propose an amount within the allowed band around the AI estimate.", "Shall Req: 6.2", "Amount outside the administrator band, dispatch not awaiting a route.", "A route is selected and the on-device estimate is available.", "Proposal is saved and the dispatch moves to Pending Admin; it is not yet approved."],
  ["Review Request", "Lets the admin approve or reject a pending request.", "Shall Req: 7.1", "Request not pending, rejection reason missing.", "Admin is logged in and the request is Pending Admin.", "Request is approved or rejected with a reason; the action is audited and the customer notified."],
  ["Inquire Willingness", "Asks a candidate driver whether the trip is acceptable.", "Shall Req: 7.2", "Driver unavailable, request not approved.", "Request is approved and a candidate driver is selected.", "Driver is notified; the response is stored when received."],
  ["Assign Driver", "Assigns a willing driver and truck and creates the trip.", "Shall Req: 7.2, 7.4", "No positive willingness response, driver not available.", "Driver has accepted the willingness inquiry.", "Trip is created in Assigned status, fare is locked, and both parties are notified."],
  ["Update Trip Status", "Moves the trip through its allowed statuses.", "Shall Req: 8.1", "Illegal transition, caller is not the assigned driver.", "Trip is assigned and active.", "Trip status and timestamp are saved and the customer is notified."],
  ["Publish GPS Location", "Sends the driver position over Socket.IO during a trip.", "Shall Req: 9.0", "Trip sealed, connection lost, unauthorised room.", "Trip is active and the driver is connected.", "Last known location is stored and broadcast to the customer and admin."],
  ["Pay by Stripe", "Collects the locked fare using Stripe Test Mode.", "Shall Req: 12.1", "Card declined, signature invalid, duplicate webhook.", "Trip has a locked fare and online payment is chosen.", "Payment is marked paid only after the verified webhook; commission is recorded."],
  ["Confirm Cash", "Records that the driver collected the fare in cash.", "Shall Req: 12.0, 13.1", "Amount mismatch, caller is not the assigned driver.", "Payment is Cash Pending and the trip is delivered.", "Payment becomes Cash Collected; expected commission is added to the ledger."],
  ["Send Message", "Sends a text, image or voice message in the trip chat.", "Shall Req: 10.0", "Not a participant, chat is read-only, file type not allowed.", "A chat thread exists for the trip.", "Message is saved, delivered live over Socket.IO and kept for 90 days."],
  ["Adjust Ledger", "Lets the admin confirm or adjust a commission entry.", "Shall Req: 13.3", "Reason missing, caller is not an admin.", "Ledger entry exists for a completed trip.", "Entry is updated with a reason and recorded in the audit log."],
];
const contractTable = new Table({
  width: { size: CONTENT_DXA, type: WidthType.DXA },
  columnWidths: W,
  rows: [
    new TableRow({ tableHeader: true, cantSplit: true, children: ["Operation", "Responsibility", "Cross Reference", "Exceptions", "Pre-Conditions", "Post-Conditions"].map((h, i) => cell(h, W[i], true)) }),
    ...contractRows.map((row) => new TableRow({ cantSplit: true, children: row.map((c, i) => cell(c, W[i], false)) })),
  ],
});

const children = [];
// cover page
children.push(
  new Paragraph({
    spacing: { before: 8200, after: 0 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 36, color: "000000", space: 10 } },
    children: [r("Chapter 3: Design Document (For Object Oriented Approach)", { bold: true, size: 28 })],
  })
);
// 3.1
children.push(
  h2("3.1. Introduction:"),
  p("Third deliverable is all about the software design. In the previous deliverable, analysis of the system is completed. So we understand the current situation of the problem domain. Now we are ready to strive for a solution for the problem domain by using object-oriented approach. Following artifacts must be included in the 3", { after: 120 }) // replaced below
);
children.pop();
children.push(
  p([
    r("Third deliverable is all about the software design. In the previous deliverable, analysis of the system is completed. So we understand the current situation of the problem domain. Now we are ready to strive for a solution for the problem domain by using object-oriented approach. Following artifacts must be included in the 3"),
    r("rd", { sup: true }),
    r(" deliverable."),
  ])
);
["Domain Model", "System Sequence Diagram", "Sequence Diagram", "Collaboration Diagram", "Operation Contracts", "Design Class Diagram", "State Transition Diagram", "Data Model"].forEach((t) =>
  children.push(new Paragraph({ numbering: { reference: "items", level: 0 }, spacing: { after: 0, line: 276 }, children: [r(t)] }))
);

// 3.2
children.push(h2("3.2. Domain Model"), figure("3.2.1", { maxH: 640, up: 1.3 }), caption("Figure 3.2: Domain Model Diagram"));
// 3.3
children.push(
  h2("3.3. System Sequence Diagram"),
  figure("3.3.1", { maxH: 620, up: 1.2 }),
  caption("Figure 3.3.1: System Sequence Diagram (Part 1: Registration to Willingness Inquiry)"),
  new Paragraph({ pageBreakBefore: true, spacing: { after: 0 }, keepNext: true, children: [] }),
  figure("3.3.2", { maxH: 620, up: 1.2 }),
  caption("Figure 3.3.2: System Sequence Diagram (Part 2: Willingness Response to Chat)")
);
// 3.4
const seqs = [
  ["3.4.1", "Registration Sequence Diagram"],
  ["3.4.2", "Login Sequence Diagram"],
  ["3.4.3", "Create Dispatch Request Sequence Diagram"],
  ["3.4.4", "Propose Fare Sequence Diagram"],
  ["3.4.5", "Review Dispatch Request Sequence Diagram"],
  ["3.4.6", "Assign Driver Sequence Diagram"],
  ["3.4.7", "Driver Willingness Response Sequence Diagram"],
  ["3.4.8", "Update Trip Status Sequence Diagram"],
  ["3.4.9", "Live GPS Tracking Sequence Diagram"],
  ["3.4.10", "Trip Payment Sequence Diagram"],
  ["3.4.11", "In-App Chat Sequence Diagram"],
];
seqs.forEach(([id, title], i) => {
  if (i === 0) children.push(h2("3.4. Sequence Diagram:"));
  children.push(sub(title + ":", i !== 0), figure(id, { up: 1.25, maxH: 600 }), caption(`Figure ${id}: ${title}`));
  if (i !== seqs.length - 1) {
    /* each sequence diagram starts on its own page via sub(..., true) */
  }
});
// 3.5
children.push(
  h2("3.5. Collaboration Diagram"),
  figure("3.5.1", { maxH: 330, up: 1 }), caption("Figure 3.5.1: Collaboration Diagram for Customer"),
  figure("3.5.2", { maxH: 330, up: 1 }), caption("Figure 3.5.2: Collaboration Diagram for Driver"),
  figure("3.5.3", { maxH: 330, up: 1 }), caption("Figure 3.5.3: Collaboration Diagram for Administrator")
);
// 3.6
children.push(
  h2("3.6. Operation Contracts", false),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 100 }, keepNext: true, children: [r("Table 3.6: Operation Contracts", { bold: true, italics: true, size: 22 })] }),
  contractTable
);
// 3.7
children.push(h2("3.7. Design Class Diagram"), figure("3.7.1", { maxH: 660, up: 1.3 }), caption("Figure 3.7: Design Class Diagram"));
// 3.8
children.push(
  h2("3.8. State Chart Diagram"),
  figure("3.8.1", { maxH: 330, up: 1 }), caption("Figure 3.8.1: State Chart Diagram for Customer"),
  figure("3.8.2", { maxH: 330, up: 1 }), caption("Figure 3.8.2: State Chart Diagram for Driver"),
  figure("3.8.3", { maxH: 330, up: 1 }), caption("Figure 3.8.3: State Chart Diagram for Administrator")
);
// 3.9
children.push(h2("3.9. Data Model"), figure("3.9.1", { maxH: 640, up: 1.3 }), caption("Figure 3.9: Data Model (Entity Relationship Diagram)"));

const footerPara = (t, first) =>
  new Paragraph({
    spacing: { after: 0 },
    border: first ? { top: { style: BorderStyle.SINGLE, size: 24, color: "000000", space: 1 } } : undefined,
    children: [r(t, { font: "Arial", size: 16, bold: true })],
  });

const doc = new Document({
  styles: { default: { document: { run: { font: FONT, size: 24 } } } },
  numbering: {
    config: [{
      reference: "items",
      levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 2160, hanging: 360 } } } }],
    }],
  },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440, header: 720, footer: 600 } } },
    footers: {
      default: new Footer({
        children: [
          footerPara("Department of Software Engineering", true),
          footerPara("© University of Gujrat", false),
          new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 0 }, children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 24 })] }),
        ],
      }),
    },
    children,
  }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(outPath, buf);
  console.log("wrote", outPath, buf.length);
});
