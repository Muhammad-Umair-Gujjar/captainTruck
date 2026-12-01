import * as mupdf from "mupdf";
import fs from "fs";

const from = parseInt(process.argv[2], 10);
const to = parseInt(process.argv[3], 10);
const scale = parseFloat(process.argv[4] || "1.3");
const doc = mupdf.Document.openDocument(
  fs.readFileSync(process.argv[5] || "D:/FYP/Chapter3_Captain_Truck_Design_Document_Updated.pdf"),
  "application/pdf"
);
fs.mkdirSync("D:/vally/captain_truck/_fyp_extract/out2", { recursive: true });
for (let i = from; i <= to; i++) {
  const page = doc.loadPage(i - 1);
  const pix = page.toPixmap(mupdf.Matrix.scale(scale, scale), mupdf.ColorSpace.DeviceRGB, false, true);
  fs.writeFileSync(`D:/vally/captain_truck/_fyp_extract/out2/p${i}.png`, pix.asPNG());
}
console.log("pages", doc.countPages(), "rendered", from, to);


