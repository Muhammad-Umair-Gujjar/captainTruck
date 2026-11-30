import * as mupdf from "mupdf";
import fs from "fs";
const doc = mupdf.Document.openDocument(
  fs.readFileSync("D:/FYP/AcademyBridge Documentation.pdf"),
  "application/pdf"
);
for (const i of [59, 61, 62, 66, 67, 68, 69, 70, 71, 72, 81]) {
  const t = doc.loadPage(i - 1).toStructuredText("preserve-whitespace").asText();
  console.log(`\n=== PAGE ${i} ===\n` + t.slice(0, 700));
}
