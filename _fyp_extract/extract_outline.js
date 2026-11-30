const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

function unzip(docx, dest) {
  if (fs.existsSync(dest)) fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(dest, { recursive: true });
  execSync(`tar -xf "${docx}" -C "${dest}"`, { stdio: "inherit" });
}

function localName(tag) {
  return tag.replace(/^.*:/, "");
}

// Very small XML walker for w:p / w:r / w:t / w:pStyle
function extractParagraphs(xml) {
  const paras = [];
  const pRe = /<w:p[\s>][\s\S]*?<\/w:p>/g;
  let m;
  while ((m = pRe.exec(xml))) {
    const p = m[0];
    const styleM = p.match(/<w:pStyle[^>]*w:val="([^"]+)"/);
    const style = styleM ? styleM[1] : "";
    const texts = [];
    const tRe = /<w:t[^>]*>([\s\S]*?)<\/w:t>/g;
    let t;
    while ((t = tRe.exec(p))) {
      texts.push(
        t[1]
          .replace(/&amp;/g, "&")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"')
          .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
      );
    }
    const text = texts.join("").replace(/\s+/g, " ").trim();
    if (text) paras.push({ style, text });
  }
  return paras;
}

const which = process.argv[2];
const docx = process.argv[3];
const dest = process.argv[4];
unzip(docx, dest);
const xmlPath = path.join(dest, "word", "document.xml");
const xml = fs.readFileSync(xmlPath, "utf8");
const paras = extractParagraphs(xml);
const out = path.join(path.dirname(docx), which + "_paras.json");
fs.writeFileSync(out, JSON.stringify(paras, null, 0));
console.log(which, "paragraphs", paras.length, "xmlBytes", xml.length);

// Print headings-like
const headingStyles = /heading|title|toc|caption|figure/i;
for (const p of paras) {
  if (headingStyles.test(p.style) || /^(chapter|table of|list of|\d+(\.\d+)*\s)/i.test(p.text)) {
    console.log(`[${p.style}] ${p.text.slice(0, 220)}`);
  }
}
