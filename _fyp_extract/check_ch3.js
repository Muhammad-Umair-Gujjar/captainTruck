const fs = require("fs");
const { execSync } = require("child_process");
const dest = "D:/vally/captain_truck/_fyp_extract/ch3_out";
fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(dest);
execSync(
  'tar -xf "D:/FYP/Chapter3_Captain_Truck_Design_Document.docx" -C "D:/vally/captain_truck/_fyp_extract/ch3_out"'
);
const xml = fs.readFileSync(dest + "/word/document.xml", "utf8");
const pRe = /<w:p[ >][\s\S]*?<\/w:p>/g;
let m;
const heads = [];
while ((m = pRe.exec(xml))) {
  const style = (m[0].match(/w:pStyle[^>]*w:val="([^"]+)"/) || [])[1] || "";
  if (!/^Heading/.test(style)) continue;
  const t = [...m[0].matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((x) => x[1]).join("");
  heads.push(style + " " + t);
}
console.log(heads.join("\n"));
console.log("HEADINGS", heads.length);
console.log("DRAWINGS", (xml.match(/<w:drawing/g) || []).length);
console.log("TABLES", (xml.match(/<w:tbl>/g) || []).length);
