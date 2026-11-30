const fs = require("fs");
const path = require("path");

function parasFromXml(xml) {
  const paras = [];
  const pRe = /<w:p\b[\s\S]*?<\/w:p>/g;
  let m;
  let i = 0;
  while ((m = pRe.exec(xml))) {
    const p = m[0];
    const styleM = p.match(/<w:pStyle[^>]*w:val="([^"]+)"/);
    const style = styleM ? styleM[1] : "Normal";
    const texts = [];
    const tRe = /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g;
    let t;
    while ((t = tRe.exec(p))) {
      texts.push(
        t[1]
          .replace(/&amp;/g, "&")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"')
          .replace(/&apos;/g, "'")
      );
    }
    const text = texts.join("").replace(/\s+/g, " ").trim();
    const hasDrawing = /<w:drawing|<w:pict|<v:imagedata/.test(p);
    paras.push({ i: i++, style, text, hasDrawing });
  }
  return paras;
}

function dump(label, xmlPath, outPath) {
  const xml = fs.readFileSync(xmlPath, "utf8");
  const paras = parasFromXml(xml);
  const lines = paras.map(
    (p) => `${String(p.i).padStart(4, "0")}\t${p.style}\t${p.hasDrawing ? "[IMG] " : ""}${p.text}`
  );
  fs.writeFileSync(outPath, lines.join("\n"), "utf8");
  console.log(label, "paras", paras.length, "->", outPath);
  return paras;
}

const base = "D:/vally/captain_truck/_fyp_extract";
const tpl = dump(
  "template",
  path.join(base, "template_unpacked/word/document.xml"),
  path.join(base, "template_clean.txt")
);
const ch = dump(
  "ch12",
  path.join(base, "ch12_unpacked/word/document.xml"),
  path.join(base, "ch12_clean.txt")
);

function findChapter(paras, n) {
  const hits = [];
  const re = new RegExp(`chapter\\s*${n}\\b`, "i");
  paras.forEach((p) => {
    if (re.test(p.text) && p.text.length < 180) hits.push(p);
  });
  return hits;
}

console.log("\n=== TEMPLATE chapter-like headings ===");
for (const p of tpl) {
  if (/^Heading|^Title|^Caption/i.test(p.style) && p.text) {
    console.log(`${p.i}\t${p.style}\t${p.text.slice(0, 200)}`);
  }
}

console.log("\n=== CH12 headings ===");
for (const p of ch) {
  if (/^Heading|^Title|^Caption/i.test(p.style) && p.text) {
    console.log(`${p.i}\t${p.style}\t${p.text.slice(0, 200)}`);
  }
}
