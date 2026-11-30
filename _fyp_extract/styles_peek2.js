const fs = require("fs");
const xml = fs.readFileSync(
  "D:/vally/captain_truck/_fyp_extract/ch12_unpacked/word/styles.xml",
  "utf8"
);
function grab(id) {
  const re = new RegExp(`<w:style[^>]*w:styleId="${id}"[\\s\\S]*?</w:style>`);
  const m = xml.match(re);
  return m ? m[0] : "MISSING " + id;
}
const d = xml.match(/<w:docDefaults>[\s\S]*?<\/w:docDefaults>/);
console.log(d && d[0]);
console.log("\n\n==== NORMAL ====\n");
console.log(grab("Normal"));
console.log("\n\n==== H1 ====\n");
console.log(grab("Heading1"));
