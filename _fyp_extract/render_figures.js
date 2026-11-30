const fs = require("fs");
const path = require("path");
const { Resvg } = require("@resvg/resvg-js");
const { figures } = require("./lib/figures");

const outDir = path.join(__dirname, "figures");
fs.mkdirSync(outDir, { recursive: true });

const fontFiles = [
  "C:/Windows/Fonts/arial.ttf",
  "C:/Windows/Fonts/arialbd.ttf",
  "C:/Windows/Fonts/ariali.ttf",
].filter((f) => fs.existsSync(f));

const meta = {};
for (const [id, fn] of Object.entries(figures)) {
  const fig = fn();
  const svgPath = path.join(outDir, `fig_${id}.svg`);
  const pngPath = path.join(outDir, `fig_${id}.png`);
  fs.writeFileSync(svgPath, fig.svg);
  const resvg = new Resvg(fig.svg, {
    fitTo: { mode: "width", value: Math.min(1600, fig.width * 1.4) },
    font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "Arial" },
    background: "white",
  });
  const rendered = resvg.render();
  fs.writeFileSync(pngPath, rendered.asPng());
  meta[id] = { width: fig.width, height: fig.height, png: pngPath, pw: rendered.width, ph: rendered.height };
  console.log(id, fig.width, fig.height, "png", rendered.width, rendered.height);
}
fs.writeFileSync(path.join(outDir, "meta.json"), JSON.stringify(meta, null, 2));
