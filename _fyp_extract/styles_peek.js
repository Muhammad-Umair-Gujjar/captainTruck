const fs = require("fs");
const xml = fs.readFileSync(
  "D:/vally/captain_truck/_fyp_extract/ch12_unpacked/word/styles.xml",
  "utf8"
);
const ids = ["Normal", "Heading1", "Heading2", "Heading3", "Heading4", "Title", "Caption", "BodyText"];
for (const id of ids) {
  const re = new RegExp(`<w:style[^>]*w:styleId="${id}"[\\s\\S]*?</w:style>`);
  const m = xml.match(re);
  if (!m) {
    console.log("\nMISSING", id);
    continue;
  }
  const s = m[0];
  const fonts = s.match(/w:ascii="([^"]+)"/);
  const sz = [...s.matchAll(/<w:sz w:val="(\d+)"/g)].map((x) => x[1]);
  const bold = /<w:b[ /]/.test(s);
  const before = s.match(/w:before="(\d+)"/);
  const after = s.match(/w:after="(\d+)"/);
  const jc = s.match(/<w:jc w:val="([^"]+)"/);
  console.log(
    id,
    "font",
    fonts && fonts[1],
    "sz",
    sz.join(","),
    "bold",
    bold,
    "before",
    before && before[1],
    "after",
    after && after[1],
    "jc",
    jc && jc[1]
  );
}
const doc = fs.readFileSync(
  "D:/vally/captain_truck/_fyp_extract/ch12_unpacked/word/document.xml",
  "utf8"
);
const sect = doc.match(/<w:sectPr[\s\S]*?<\/w:sectPr>/);
if (sect) {
  const pgSz = sect[0].match(/<w:pgSz[^/]*\/>/);
  const pgMar = sect[0].match(/<w:pgMar[^/]*\/>/);
  console.log("\nPG", pgSz && pgSz[0]);
  console.log("MAR", pgMar && pgMar[0]);
}
