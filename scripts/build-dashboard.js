// Writes site/dashboard/index.html: the website's team dashboard. Unlisted (nothing links to it, search
// engines are told to skip it). One-click links to every page's and post's Google Doc, the Site sheet's
// tabs and the kit's folders; when each page last changed; edits the sync skipped; recent changes.
// Run: npm run build (after scripts/build.js)
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { read } = require("./kit/site-files");
// Each Hotlist is named by its edition ("2nd list"), as on the list site (years.json "ordinal" there).
const ORDS = { 2025: "1st", 2026: "2nd", 2027: "3rd" }, ORD = y => ORDS[y] || y;

const ROOT = path.resolve(__dirname, "..");
const C = path.join(ROOT, "content");
const site = JSON.parse(fs.readFileSync(path.join(C, "site.json"), "utf8"));
const drive = fs.existsSync(path.join(C, "drive.json")) ? JSON.parse(fs.readFileSync(path.join(C, "drive.json"), "utf8")) : {};
const problems = fs.existsSync(path.join(C, "sync-problems.txt")) ? fs.readFileSync(path.join(C, "sync-problems.txt"), "utf8").split("\n").filter(Boolean) : [];
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const git = (...a) => { try { return execFileSync("git", a, { cwd: ROOT, encoding: "utf8" }).trim(); } catch (e) { return ""; } };
const changedAt = f => git("log", "-1", "--format=%cI", "--", f);
const ago = iso => {
  if (!iso) return "–";
  const d = (Date.now() - new Date(iso)) / 864e5;
  return d < 1 / 24 ? "just now" : d < 1 ? `${Math.round(d * 24)} h ago` : d < 1.5 ? "1 day ago" : d < 60 ? `${Math.round(d)} days ago` : new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};
const doc = id => id ? `https://docs.google.com/document/d/${id}/edit` : "";
const folder = id => id ? `https://drive.google.com/drive/folders/${id}` : "";
const sheet = gid => drive.site ? `https://docs.google.com/spreadsheets/d/${drive.site.sheet}/edit#gid=${gid ?? 0}` : "";
const PREVIEW = require("./lib/address").PUBLIC;

const pages = read("pages").map(p => ({ ...p, docId: (drive.pages || {})[p.file], changed: changedAt(`content/pages/${p.file}.md`) }))
  .sort((a, b) => a.meta.path.localeCompare(b.meta.path));
const news = read("news").map(n => ({ ...n, docId: (drive.news || {})[n.file], changed: changedAt(`content/news/${n.file}.md`) }))
  .sort((a, b) => b.meta.date.localeCompare(a.meta.date));
const log = git("log", "-15", "--format=%cI\t%s", "--", "content").split("\n").filter(Boolean).map(l => { const [d, s] = l.split("\t"); return { d, s }; });
const lastDrive = (log.find(l => l.s.startsWith("Update from Google Drive")) || {}).d;
const videos = fs.existsSync(path.join(C, "video")) ? fs.readdirSync(path.join(C, "video")).filter(f => f.endsWith("-1080.mp4")).length : 0;
const pageProblems = title => problems.filter(p => p.includes(`"${title}"`));

// Visitor numbers from GoatCounter (scripts/lib/gc-stats.js); null without GOATCOUNTER_TOKEN.
// The last good numbers are kept in .cache/gc-stats.json (carried between publish runs by the workflow's
// cache), so if GoatCounter can't be reached, the dashboard shows those, marked with when they're from.
const STATS_CACHE = path.join(ROOT, ".cache", "gc-stats.json");
let st = (() => { try { return JSON.parse(execFileSync("node", [path.join(__dirname, "lib", "gc-stats.js")], { encoding: "utf8", env: process.env })); } catch (e) { return { error: e.message }; } })();
if (st && !st.error) {
  st.fetchedAt = new Date().toISOString();
  try { fs.mkdirSync(path.dirname(STATS_CACHE), { recursive: true }); fs.writeFileSync(STATS_CACHE, JSON.stringify(st)); } catch (e) {}
} else if (st && st.error) {
  try { const old = JSON.parse(fs.readFileSync(STATS_CACHE, "utf8")); if (old && old.all) st = { ...old, stale: st.error }; } catch (e) {}
}
if (st) console.log(st.error ? `visitor numbers unavailable: ${st.error}` : `visitor numbers: website ${st.all.site}, lists ${JSON.stringify(st.all.years)}, pdf ${JSON.stringify(st.all.pdf)}`);
const n = v => Number(v || 0).toLocaleString("en-US");

const link = (href, label, cls = "") => href ? `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener">${label}</a>` : `<span class="none">–</span>`;
const quick = [
  ["Pages tab", sheet(drive.site && drive.site.tabs.Pages)], ["News tab", sheet(drive.site && drive.site.tabs.News)],
  ["Menu", sheet(drive.site && drive.site.tabs.Menu)], ["Footer", sheet(drive.site && drive.site.tabs.Footer)],
  ["Settings", sheet(drive.site && drive.site.tabs.Settings)], ["Pages folder", folder((drive.folders || {}).pages)],
  ["News folder", folder((drive.folders || {}).news)], ["Media folder", folder((drive.folders || {}).media)], ["Editors' guide", doc(drive.guide)]
].filter(([, u]) => u);

// A folding section. Open or closed is remembered in this browser (the script at the end).
const fold = (id, title, note, body, open = true) => `<details class="fold" id="${id}"${open ? " open" : ""}>
  <summary><span class="ttl">${title}</span>${note ? `<span class="note">${note}</span>` : ""}<span class="chev" aria-hidden="true"></span></summary>
  <div class="fold-body">${body}</div>
</details>`;

// Bars: each row's count as a share of the largest in its list.
const bars = (rows, label) => {
  if (!rows.length) return `<p class="none">None yet.</p>`;
  const max = Math.max(...rows.map(r => r.count), 1);
  return `<ol class="bars">${rows.map(r => `<li><span class="bl">${label(r)}</span><span class="bn">${n(r.count)}</span><span class="bt"><i style="width:${Math.max(2, Math.round(100 * r.count / max))}%"></i></span></li>`).join("")}</ol>`;
};

// Every list up to this year gets a tile, even before it has visits (a draft list counts nothing until it goes live).
const known = Object.keys(ORDS).filter(y => +y <= new Date().getUTCFullYear());
const listYears = st && !st.error ? [...new Set([...known, ...Object.keys(st.all.years), ...Object.keys(st.all.pdf)])].sort() : [];
const notYet = y => !st.all.years[y] && !st.all.pdf[y];
const pdfYears = listYears;
const visitors = !st ? "" : st.error
  ? fold("visitors", "Visitors", "", `<p class="issue">GoatCounter couldn't be read this time (${esc(st.error)}). The numbers come back on the next build.</p>`)
  : fold("visitors", "Visitors", "the website and both lists, from GoatCounter", `<div class="vis">
    <div class="vnums">
      <div class="vnum"><div class="k">Website</div><div class="v">${n(st.all.site)}</div><div class="s"><b>${n(st.month.site)}</b> in the last 30 days</div></div>
      ${listYears.map(y => `<div class="vnum"><div class="k">${ORD(y)} list</div><div class="v">${n(st.all.years[y])}</div><div class="s">${notYet(y) ? "Counting starts when it goes live" : `<b>${n(st.month.years[y])}</b> in the last 30 days`}</div></div>`).join("")}
      <div class="vnum pdf"><div class="k">PDF downloads</div><div class="pdfs">${pdfYears.map(y => `<div><div class="v">${n(st.all.pdf[y])}</div><div class="s">${ORD(y)} list · <b>${n(st.month.pdf[y])}</b> in 30 days</div></div>`).join("") || `<div class="s">None yet.</div>`}</div></div>
    </div>
    <details class="subfold" id="visitors-detail"><summary>Top pages and where visitors came from <span class="chev" aria-hidden="true"></span></summary>
    <div class="vcols">
      <div><h3>Website pages</h3>${bars(st.sitePages, r => `<code>${esc(r.path)}</code>`)}</div>
      <div><h3>List pages</h3>${bars(st.listPages, r => `${esc(r.title || r.path)} <em>${r.year}</em>`)}</div>
      <div><h3>Where visitors came from <em>30 days</em></h3>${bars(st.refs, r => esc(r.name))}</div>
    </div>
    </details>
    <p class="vfoot">Totals since ${new Date(st.since).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" })}. ${st.stale ? `<b>GoatCounter couldn't be reached this time (${esc(st.stale)}), so these are the numbers from ` : "Updated "}${new Date(st.fetchedAt || Date.now()).toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} New York time${st.stale ? ".</b> They refresh on the next build. Normally they update" : ","} every morning and whenever the site publishes. No cookies, no personal data. Google Analytics counts separately (only visitors who allow it); see its reports at <a href="https://analytics.google.com/" target="_blank" rel="noopener">analytics.google.com</a>.</p>
  </div>`);

// One card per page or post: its preview (opens the live page), title, address, when it changed, and Edit.
const preview = (dir, file) => fs.existsSync(path.join(ROOT, "site", "dashboard", "previews", `${dir}-${file}.jpg`)) ? `previews/${dir}-${file}.jpg` : "";
const card = (dir, p, extra) => {
  const issues = pageProblems(p.meta.title), img = preview(dir, p.file), live = PREVIEW + p.meta.path;
  return `<li class="card${issues.length ? " warn" : ""}">
    <a class="shot" href="${esc(live)}" target="_blank" rel="noopener" aria-label="Open ${esc(p.meta.title)}">${img ? `<img src="${img}" alt="" loading="lazy">` : `<span>${esc(p.meta.title)}</span>`}</a>
    <div class="body">
      <h3>${esc(p.meta.title)}</h3>
      <a class="addr" href="${esc(live)}" target="_blank" rel="noopener"><code>${esc(p.meta.path)}</code></a>
      <div class="meta">${extra}<span>Changed ${ago(p.changed)}</span></div>
      ${issues.map(i => `<div class="issue">${esc(i.replace(/^[^:]+:\s*/, ""))}</div>`).join("")}
      <div class="acts">${link(doc(p.docId), "Edit", "pill solid")}<a class="pill" href="${esc(live)}" target="_blank" rel="noopener">View</a></div>
    </div>
  </li>`;
};

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive">
<meta name="referrer" content="no-referrer">
<title>Website · Team dashboard · Nonfiction Hotlist</title>
<link rel="stylesheet" href="/brand/v1/nfh.css">
<link rel="icon" href="/brand/v1/favicon.svg" type="image/svg+xml">
<style>
  /* Brand kit look on a light paper ground. Every block is a folding section; Visitors is the one dark
     panel, pine with spark (yellow) numbers and bars, so it reads apart from the editing tools. */
  :root { --muted: #4d5a50; --warn: #8a5a00; }
  body { font: 15px/1.5 var(--font-body); background: var(--paper); }
  .wrap { max-width: 1200px; margin: 0 auto; padding-inline: max(16px, var(--gutter)); }
  header { background: var(--white); border-bottom: 1px solid var(--rule); }
  header .wrap { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding-block: 18px; flex-wrap: wrap; }
  .mark { font: 700 26px/1 var(--font-display); letter-spacing: -0.02em; text-transform: lowercase; color: var(--forest); }
  .mark small { font: 700 13px/1 var(--font-display); letter-spacing: .12em; color: var(--muted); margin-left: 10px; }
  .hlinks { display: flex; gap: 8px; flex-wrap: wrap; }
  .pill { display: inline-flex; align-items: center; min-height: 36px; padding: 0 14px; border-radius: var(--radius-sm); border: 1.5px solid var(--forest); color: var(--forest); background: transparent;
    font: 700 14px/1 var(--font-display); text-transform: lowercase; text-decoration: none; white-space: nowrap; }
  .pill:hover { background: var(--forest); color: var(--white); }
  .pill.solid { background: var(--forest); color: var(--white); }
  .pill.solid:hover { background: var(--pine-deep); border-color: var(--pine-deep); }
  main { padding-block: 24px 56px; display: grid; gap: 16px; }

  /* status strip */
  .status { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); background: var(--white); border: 1px solid var(--rule); border-radius: var(--radius-md); }
  .status > div { padding: 14px 18px; border-left: 1px solid var(--rule); min-width: 0; }
  .status > div:first-child { border-left: 0; }
  .k { font: 700 12px/16px var(--font-display); letter-spacing: .12em; text-transform: lowercase; color: var(--forest); }
  .status .v { font: 700 24px/1.1 var(--font-display); letter-spacing: -0.01em; margin-top: 4px; }
  .status .s { color: var(--muted); font-size: 13px; }
  .dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; background: var(--green); margin-right: 8px; vertical-align: 3px; }
  .dot.warn { background: var(--spark); }
  .quick { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .quick .k { margin-right: 6px; }
  .chip { display: inline-flex; align-items: center; min-height: 32px; padding: 0 12px; border-radius: var(--radius-pill); border: 1px solid var(--rule); background: var(--white); color: var(--forest);
    font: 700 13px/1 var(--font-display); text-transform: lowercase; text-decoration: none; }
  .chip:hover { border-color: var(--forest); background: var(--forest); color: var(--white); }

  /* folding sections */
  .fold { background: var(--white); border: 1px solid var(--rule); border-radius: var(--radius-md); }
  .fold > summary { list-style: none; cursor: pointer; display: flex; align-items: baseline; gap: 12px; padding: 18px 20px; flex-wrap: wrap; }
  .fold > summary::-webkit-details-marker { display: none; }
  .fold > summary:focus-visible { outline: 3px solid var(--forest); outline-offset: -3px; border-radius: var(--radius-md); }
  .ttl { font: 700 26px/1 var(--font-display); letter-spacing: -0.02em; text-transform: lowercase; color: var(--forest); }
  .note { color: var(--muted); font-size: 14px; }
  .chev { margin-left: auto; align-self: center; width: 12px; height: 12px; border-right: 2.5px solid currentColor; border-bottom: 2.5px solid currentColor; transform: rotate(45deg); transition: transform .2s; color: var(--forest); }
  .fold[open] > summary .chev { transform: rotate(-135deg); }
  .fold-body { padding: 0 20px 20px; }
  .fold.warn { border: 2px solid var(--spark); }

  /* visitors: the dark panel */
  #visitors { background: var(--pine-deep); border-color: var(--pine-deep); color: var(--white); }
  #visitors .ttl, #visitors .chev { color: var(--spark); }
  #visitors .note { color: var(--mint); }
  #visitors > summary:focus-visible { outline-color: var(--spark); }
  .vnums { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1px; background: var(--rule-dark); border: 1px solid var(--rule-dark); border-radius: 10px; overflow: hidden; }
  .vnum { background: var(--pine-deep); padding: 16px 18px; min-width: 0; }
  .vnum .k { color: var(--mint); }
  .vnum .v { font: 700 44px/1 var(--font-display); letter-spacing: -0.02em; color: var(--spark); margin-top: 8px; }
  .vnum .s { color: var(--muted-on-black); font-size: 13px; margin-top: 6px; }
  .vnum.pdf { grid-column: span 2; }
  .pdfs { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 16px; }
  .vnum .s b { color: var(--white); font-weight: 600; }
  .subfold { margin-top: 24px; border-top: 1px solid rgba(255,255,255,.14); }
  .subfold > summary { list-style: none; cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 0 4px; font: 700 15px/1.2 var(--font-display); letter-spacing: .08em; text-transform: lowercase; color: var(--mint); }
  .subfold > summary::-webkit-details-marker { display: none; }
  .subfold > summary:focus-visible { outline: 3px solid var(--spark); outline-offset: 4px; }
  .subfold .chev { color: var(--spark); }
  .subfold[open] > summary .chev { transform: rotate(-135deg); }
  .vfoot a { color: inherit; }
  .vcols { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 28px; margin-top: 24px; }
  .vcols > div { min-width: 0; }
  .vcols h3 { font: 700 15px/1 var(--font-display); letter-spacing: .08em; text-transform: lowercase; color: var(--mint); margin: 0 0 10px; }
  .vcols em, .bars em { font-style: normal; color: var(--green-label); font-size: 12px; }
  .bars { list-style: none; margin: 0; padding: 0; display: grid; gap: 9px; }
  .bars li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 3px 10px; }
  .bl { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14px; }
  .bl code { font-size: 13px; color: var(--white); }
  .bn { font: 700 14px/1.4 var(--font-display); color: var(--white); }
  .bt { grid-column: 1 / -1; height: 4px; background: rgba(255,255,255,.08); border-radius: 2px; overflow: hidden; }
  .bt i { display: block; height: 100%; background: linear-gradient(90deg, var(--ember), var(--spark)); border-radius: 2px; }
  .vfoot { color: var(--muted-on-black); font-size: 12px; margin: 22px 0 0; }
  #visitors .none { color: var(--muted-on-black); }

  /* pages */
  .cards { list-style: none; padding: 0; margin: 0; display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); }
  .card { border: 1px solid var(--rule); border-radius: 10px; overflow: hidden; display: flex; flex-direction: column; padding: 8px; background: var(--white); }
  .card.warn { border: 2px solid var(--spark); }
  .shot { display: block; aspect-ratio: 16 / 9; background: var(--gradient-forest); overflow: hidden; border-radius: 6px; }
  .shot img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; transition: transform .25s; }
  .shot:hover img { transform: scale(1.03); }
  .shot span { display: grid; place-items: center; height: 100%; color: var(--white); font: 700 18px/1 var(--font-display); text-transform: lowercase; padding: 12px; text-align: center; }
  .card .body { padding: 10px 4px 2px; display: flex; flex-direction: column; gap: 4px; flex: 1; }
  .card h3 { font: 700 18px/1.1 var(--font-display); text-transform: lowercase; margin: 0; }
  .addr { text-decoration: none; color: var(--muted); }
  .addr:hover { text-decoration: underline; }
  .addr code { font-size: 12px; }
  .meta { display: flex; flex-wrap: wrap; gap: 2px 10px; color: var(--muted); font-size: 12px; }
  .flag { color: var(--warn); }
  .acts { display: flex; gap: 6px; margin-top: auto; padding-top: 10px; }
  .acts .pill { min-height: 32px; padding: 0 12px; font-size: 13px; }
  .bandacts { display: flex; gap: 8px; margin-bottom: 14px; flex-wrap: wrap; }
  .issue { color: var(--warn); font-size: 13px; }
  .none { color: var(--muted); }
  .changes { list-style: none; padding: 0; margin: 0; }
  .changes li { display: flex; gap: 16px; padding: 10px 0; border-bottom: 1px solid var(--rule); font-size: 14px; }
  .changes li:last-child { border-bottom: 0; }
  .changes time { font: 700 13px/22px var(--font-display); letter-spacing: .06em; text-transform: lowercase; color: var(--forest); white-space: nowrap; min-width: 96px; }
  footer { color: var(--muted); font-size: 12px; }
  @media (max-width: 900px) { .status { grid-template-columns: repeat(2, minmax(0, 1fr)); } .status > div:nth-child(3) { border-left: 0; } .status > div:nth-child(n+3) { border-top: 1px solid var(--rule); } .vcols { grid-template-columns: minmax(0, 1fr); } }
  @media (max-width: 420px) { .vnum.pdf { grid-column: auto; } }
  @media (max-width: 480px) { .vnum .v { font-size: 32px; } .ttl { font-size: 22px; } }
  @media (prefers-reduced-motion: reduce) { .chev, .shot img { transition: none; } }
</style>
</head>
<body>
<header><div class="wrap">
  <div class="mark">website<small>team dashboard</small></div>
  <nav class="hlinks">
    <a class="pill" href="https://list.nonfictionhotlist.com/dashboard/" target="_blank" rel="noopener">List Dashboard</a>
    ${drive.folders ? `<a class="pill" href="${esc(folder(drive.folders.root))}" target="_blank" rel="noopener">Drive folder</a>` : ""}
    <a class="pill solid" href="${PREVIEW}/" target="_blank" rel="noopener">Open site</a>
  </nav>
</div></header>
<main class="wrap">
  <section class="status" aria-label="At a glance">
    <div><div class="k">Pages</div><div class="v">${pages.length}</div><div class="s">on the website</div></div>
    <div><div class="k">Sync</div><div class="v"><span class="dot${problems.length ? " warn" : ""}"></span>${problems.length ? `${problems.length} skipped` : "All live"}</div><div class="s">${problems.length ? "see Edits skipped below" : "every Drive edit is on the site"}</div></div>
    <div><div class="k">Last change from Drive</div><div class="v">${ago(lastDrive)}</div><div class="s">checked every 15 minutes</div></div>
    <div><div class="k">Media</div><div class="v">${fs.readdirSync(path.join(C, "media")).length}</div><div class="s">images${videos ? `, plus ${videos} video${videos > 1 ? "s" : ""}` : ""}</div></div>
  </section>
  ${quick.length ? `<nav class="quick" aria-label="Site sheet and folders"><span class="k">Edit in Drive</span>${quick.map(([l, u]) => `<a class="chip" href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join("")}</nav>` : ""}

  ${problems.length ? fold("skipped", "Edits skipped", "the site kept the previous text; fix these in Drive", `<ul class="changes">${problems.map(p => `<li>${esc(p)}</li>`).join("")}</ul>`).replace('class="fold"', 'class="fold warn"') : ""}

  ${visitors}

  ${fold("pages", "Pages", `${pages.length} pages · add one with a new row in the Pages tab`, `<ul class="cards">${pages.map(p => card("pages", p, p.meta.description ? "" : '<span class="flag">No description</span>')).join("")}</ul>`)}

  ${fold("changes", "Recent changes", `last ${log.length}`, `<ul class="changes">${log.map(l => `<li><time>${ago(l.d)}</time><span>${esc(l.s)}</span></li>`).join("") || "<li>None yet.</li>"}</ul>`, false)}

  <footer>Built ${new Date().toUTCString()}.</footer>
</main>
<script>
  // Remember which sections are open, in this browser only.
  document.querySelectorAll("details.fold, details.subfold").forEach(d => {
    const key = "nfh-dash-fold-" + d.id;
    try { const v = localStorage.getItem(key); if (v !== null) d.open = v === "1"; } catch (e) {}
    d.addEventListener("toggle", () => { try { localStorage.setItem(key, d.open ? "1" : "0"); } catch (e) {} });
  });
</script>
</body>
</html>
`;
fs.mkdirSync(path.join(ROOT, "site", "dashboard"), { recursive: true });
// Encrypted behind the team password when DASHBOARD_PASSWORD is set (the Publish workflow).
fs.writeFileSync(path.join(ROOT, "site", "dashboard", "index.html"), require("./lib/lock").lockPage(html, "website dashboard"));
console.log(`dashboard written: ${pages.length} pages, ${news.length} news posts, ${problems.length} skipped edits`);
