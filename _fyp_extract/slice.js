const fs = require("fs");
const path = require("path");

function slice(file, from, to, out) {
  const lines = fs.readFileSync(file, "utf8").split(/\n/);
  const picked = lines.filter((line) => {
    const n = parseInt(line.slice(0, 4), 10);
    return n >= from && n <= to;
  });
  fs.writeFileSync(out, picked.join("\n"), "utf8");
  console.log(out, picked.length);
}

const base = "D:/vally/captain_truck/_fyp_extract";
slice(path.join(base, "template_clean.txt"), 1394, 1945, path.join(base, "tpl_ch3.txt"));
slice(path.join(base, "ch12_clean.txt"), 1660, 1858, path.join(base, "ch12_usecases.txt"));
slice(path.join(base, "ch12_clean.txt"), 905, 1100, path.join(base, "ch12_ch2_intro.txt"));
