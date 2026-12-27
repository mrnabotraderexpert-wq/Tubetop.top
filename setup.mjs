import fs from "node:fs";
fs.rmSync("app", { recursive: true, force: true });
fs.mkdirSync("app");
for (const [from, to] of [["layout.tsx","layout.tsx"],["studio.tsx","page.tsx"],["style.css","style.css"]]) fs.copyFileSync(from, "app/" + to);
