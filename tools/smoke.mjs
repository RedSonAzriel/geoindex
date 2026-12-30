// Opens every page at phone and desktop width and fails on a script error, an empty page or sideways scrolling.
// Needs a build in dist/ and Playwright: npm install --no-save playwright && npx playwright install chromium
import { spawn } from "node:child_process";
import { PATHS } from "../src/route.js";

const { chromium } = await import("playwright");
const PORT = 5091, base = "http://localhost:" + PORT;
const server = spawn(process.execPath, ["server.js"], { env: { ...process.env, PORT, DATABASE_URL: "" }, stdio: "ignore" });
const LAB = ["Well planner", "Cross-section", "Midland in 3D", "Marcellus and Utica", "Porosity from logs", "Development plans", "Plan outlines", "Log correlation"];
const pages = Object.values(PATHS).map((p) => [p]).concat([["/map?basin=rovuma_off"], ["/map?city=nairobi"], ["/map?city=lagos"], ["/map?city=cape_town"], ["/map?city=dangote"], ["/map?basin=niger_delta"], ["/brief/tz_deep"], ["/report?country=Nigeria"], ["/report?basins=lamu,anza"], ["/compare?basins=niger_delta,sirte,lamu,lokichar"], ["/brief/lokichar"]], LAB.map((t) => ["/lab", t]));
let bad = 0;
try {
  for (let i = 0; i < 50; i++) { try { await fetch(base); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }
  const browser = await chromium.launch();
  for (const [width, height] of [[390, 844], [1360, 900]]) for (const [path, tab] of pages) {
    const page = await browser.newPage({ viewport: { width, height } }), errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(base + path, { waitUntil: "load" });
    if (tab) await page.getByRole("button", { name: tab }).first().click();
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, text: document.body.innerText, }));
    if (r.wide > 0) errors.push("scrolls sideways by " + r.wide + " px");
    if (r.text.length < 200) errors.push("page is nearly empty");
    if (/^Loading [^\n]*\.$/m.test(r.text)) errors.push("still loading");
    if (/something went wrong/i.test(r.text)) errors.push("error screen shown");
    if (errors.length) bad++;
    console.log((errors.length ? "FAIL " : "ok   ") + width + " " + path + (tab ? " > " + tab : "") + (errors.length ? ": " + errors.join("; ") : ""));
    await page.close();
  }
  await browser.close();
} finally { server.kill(); }
process.exit(bad ? 1 : 0);
