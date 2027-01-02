// Opens every page at phone and desktop width and fails on a script error, an empty page or sideways scrolling.
// Needs a build in dist/ and Playwright: npm install --no-save playwright && npx playwright install chromium
import { spawn } from "node:child_process";
import { PATHS } from "../src/route.js";

const kind = process.argv[2] || "chromium", engine = (await import("playwright"))[kind]; // chromium, firefox or webkit (the engine inside Safari)
const PORT = 5091, base = "http://localhost:" + PORT;
const server = spawn(process.execPath, ["server.js"], { env: { ...process.env, PORT, DATABASE_URL: "" }, stdio: "ignore" });
const LAB = ["Well planner", "Well diagram", "Cross-section", "Midland in 3D", "Marcellus and Utica", "Porosity from logs", "Development plans", "Plan outlines", "Log correlation"];
const pages = Object.values(PATHS).map((p) => [p]).concat([["/map?basin=rovuma_off"], ["/map", "Earthquakes"], ["/site/project-venus"], ["/site/basin-lokichar"], ["/site/basin-gabon", "Roll in a storm"], ["/site/basin-walvis", "Drawing"], ["/site/basin-walvis", "Take a valve apart"], ["/site/basin-walvis", "Control room", "tab"], ["/site/basin-walvis", "Replay your data"], ["/map?city=nairobi"], ["/map?city=lagos"], ["/map?city=cape_town"], ["/map?city=dangote"], ["/map?basin=niger_delta"], ["/country/kenya"], ["/country/nigeria"], ["/country/gambia"], ["/country/lesotho", "Farming"], ["/country/ghana", "Industry and mining"], ["/country/kenya", "Districts"], ["/country/kenya", "Oil and gas"], ["/country/atlantis"], ["/connections/company-saipem"], ["/connections/basin-lower_congo"], ["/connections", "What goes together"], ["/connections", "Basins nobody has sized"], ["/tools", "Plant in 3D"], ...[1, 3, 5, 9].map((n) => ["/tour/nigeria/" + n]), ["/tour/angola/6"], ["/brief/tz_deep"], ["/report?country=Nigeria"], ["/report?basins=lamu,anza"], ["/compare?basins=niger_delta,sirte,lamu,lokichar"], ["/brief/lokichar"]], LAB.map((t) => ["/lab", t]), [["/ask", "New venture screen"], ["/tools", "Well diagram"]]);
let bad = 0;
try {
  for (let i = 0; i < 50; i++) { try { await fetch(base); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }
  let browser = await engine.launch();
  for (const [width, height] of [[390, 844], [1360, 900]]) for (const [path, tab, role] of pages) {
    let page, errors;
    for (let go = 0; go < 2; go++) { // Firefox under test sometimes stalls on a page that opens at once the next time. The mouse is moved off the menu, which it would hold open over the page.
      page = await browser.newPage({ viewport: { width, height } }); await page.addInitScript(() => { try { sessionStorage.setItem("geoindex-opened", "1"); } catch { /* blocked */ } }); errors = []; page.on("pageerror", (e) => errors.push(e.message));
      try { await page.goto(base + path, { waitUntil: "domcontentloaded", timeout: 12000 }); await page.mouse.move(width - 5, height - 5); break; } catch (e) { if (go) throw e; console.log("     retry " + path); await browser.close(); browser = await engine.launch(); }
    }
    if (tab) await (role ? page.getByRole(role, { name: tab }) : page.getByRole("button", { name: tab }).or(page.getByRole("switch", { name: tab })).or(page.getByRole("tab", { name: tab }))).first().click();
    await page.waitForTimeout(2200);
    const r = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, text: document.body.innerText, }));
    if (r.wide > 0) errors.push("scrolls sideways by " + r.wide + " px");
    if (r.text.length < 120) errors.push("page is nearly empty");
    if (/^Loading [^\n]*\.$/m.test(r.text)) errors.push("still loading");
    if (/something went wrong/i.test(r.text)) errors.push("error screen shown");
    if (errors.length) bad++;
    console.log((errors.length ? "FAIL " : "ok   ") + width + " " + path + (tab ? " > " + tab : "") + (errors.length ? ": " + errors.join("; ") : ""));
    await page.close();
  }
  await browser.close();
} finally { server.kill(); }
process.exit(bad ? 1 : 0);
