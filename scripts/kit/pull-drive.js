// Reads the website's Drive kit (the Site sheet, every page and news Doc, the Media folder) and writes
// content/. Nothing an editor does can break the site: a Doc that breaks a rule keeps its previous
// text, and every problem is listed in content/sync-problems.txt (and in the workflow summary).
//
//   node scripts/kit/pull-drive.js                 read from Google (the kit is shared by link)
//   node scripts/kit/pull-drive.js --from-dir DIR  read a saved copy (tests)
//   add --dry-run to print what would change without writing
const fs = require("fs");
const path = require("path");
const { fromExport, toMarkdown, check, MARKER } = require("./convert");
const { C, parse, format, read, pageFile, newsFile, rowsToSite, rowsToPress } = require("./site-files");
const { read: readHome } = require("../pages/home-copy");
const { encode, videoName, hasFfmpeg } = require("../lib/video");
const os = require("os");

const args = process.argv.slice(2);
const fromDir = args.includes("--from-dir") ? args[args.indexOf("--from-dir") + 1] : null;
const dryRun = args.includes("--dry-run");
const DRIVE = path.join(C, "drive.json");
const PROBLEMS = path.join(C, "sync-problems.txt");
const MEDIA_INDEX = path.join(C, "drive-media.json");   // which Drive file each image came from
const problems = [];
const warn = (where, msg) => problems.push(`${where}: ${msg}`);

async function get(url, file, binary) {
  if (fromDir) {
    const f = path.join(fromDir, file);
    if (!fs.existsSync(f)) throw new Error(`missing ${file}`);
    return binary ? fs.readFileSync(f) : fs.readFileSync(f, "utf8");
  }
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { redirect: "follow" });
      const type = res.headers.get("content-type") || "";
      if (res.ok && !type.includes("text/html")) return binary ? Buffer.from(await res.arrayBuffer()) : await res.text();
      if (type.includes("text/html")) throw new Error("Google returned a sign-in page. Is the NFH Website folder shared as 'anyone with the link can view'?");
      throw new Error(`HTTP ${res.status}`);
    } catch (e) {
      if (attempt >= 3) throw e;
      await new Promise(r => setTimeout(r, 1500 * attempt));
    }
  }
}
const sheetCsv = (id, gid) => get(`https://docs.google.com/spreadsheets/d/${id}/export?format=csv&gid=${gid}`, `${id}__${gid}.csv`);
const docMd = id => get(`https://docs.google.com/document/d/${id}/export?format=md`, `${id}.md`);
const fileBytes = id => get(`https://drive.google.com/uc?export=download&id=${id}`, `media__${id}`, true);
// Videos can be large; this address serves big files without Google's "can't scan for viruses" page.
const bigFileBytes = id => get(`https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`, `media__${id}`, true);

function parseCsv(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
const clean = s => String(s == null ? "" : s).replace(/\r/g, "").replace(/ /g, " ").trim();
// Rows under a tab's header row (the 4th row), up to the first empty one... but empty rows in the
// middle are allowed, so every non-empty row is kept.
const body = (rows, first) => {
  const h = rows.findIndex(r => clean(r[0]) === first);
  if (h < 0) throw new Error(`header row "${first}" not found`);
  return rows.slice(h + 1).map(r => r.map(clean)).filter(r => r.some(Boolean));
};
const docId = url => (String(url).match(/\/d\/([\w-]{20,})/) || [])[1] || "";
// Image file names on the site: lower case, letters, numbers, dots and dashes.
const siteName = n => n.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

(async () => {
  if (!fs.existsSync(DRIVE) && !fromDir) { console.log("Drive kit not connected yet (no content/drive.json). Nothing to pull."); return; }
  const drive = fromDir ? { manifestId: "manifest" } : JSON.parse(fs.readFileSync(DRIVE, "utf8"));
  const site = JSON.parse(fs.readFileSync(path.join(C, "site.json"), "utf8"));
  const manifest = parseCsv(await sheetCsv(drive.manifestId, 0)).slice(1).filter(r => clean(r[0]))
    .map(r => ({ kind: clean(r[0]), key: clean(r[1]), fileId: clean(r[3]), tabs: JSON.parse(clean(r[4]) || "{}"), folder: clean(r[5]), updated: clean(r[6]) }));
  const S = manifest.find(m => m.kind === "site");
  if (!S) throw new Error("the manifest lists no Site sheet");
  const tab = async name => body(parseCsv(await sheetCsv(S.fileId, S.tabs[name])), { Pages: "Title", News: "Title", Press: "Date", Menu: "Label", Footer: "Column", Settings: "Setting" }[name]);
  // The Press tab was added to the live sheet after the kit was built, so its tab id is kept here.
  if (S.tabs.Press == null && !fromDir) S.tabs = { ...S.tabs, Press: 731045 };
  const isVideo = m => /^video\//.test(m.tabs.mime || "");
  const mediaRows = manifest.filter(m => m.kind === "media" && !isVideo(m));
  const videoRows = manifest.filter(m => m.kind === "media" && isVideo(m));
  const mediaNames = mediaRows.map(m => m.key);
  const VIDEO_DIR = path.join(C, "video");
  const videoNames = [...new Set([...videoRows.map(m => videoName(m.key)),
    ...(fs.existsSync(VIDEO_DIR) ? fs.readdirSync(VIDEO_DIR).filter(f => f.endsWith("-1080.mp4")).map(f => f.replace(/-1080\.mp4$/, "")) : [])])];
  let videosPending = false;
  const toSite = siteName;

  const changed = [], writes = [], removes = [];
  // Where everything lives in Drive, kept in drive.json for the team dashboard's links.
  const folderOf = key => (manifest.find(m => m.kind === "folder" && m.key === key) || {}).folder || "";
  const ids = { pages: {}, news: {} };
  const fromDoc = async (where, id) => {
    // One Doc that can't be read (deleted, moved out of the kit, link sharing turned off) is skipped on its own.
    let md;
    try { md = await docMd(id); } catch (e) { warn(where, `its Doc couldn't be read (${e.message}); kept the previous text`); return null; }
    const model = fromExport(md).map(p => ({ ...p, runs: p.runs.map(r => r.href && r.href.startsWith(site.origin + "/") ? { ...r, href: r.href.slice(site.origin.length) } : r) }));
    const issues = check(model, mediaNames, videoNames);
    if (issues.length) { issues.forEach(i => warn(where, i + "; kept the previous text")); return null; }
    // Images are named on the site the way they're saved there.
    return toMarkdown(model.map(p => {
      const m = p.style === "MARKER" && p.runs[0].t.match(/^\[image:\s*(.+?)\]$/);
      return m ? { ...p, runs: [{ t: `[image: ${toSite(m[1])}]` }] } : p;
    }));
  };

  // Pages
  const oldPages = Object.fromEntries(read("pages").map(p => [p.file, p]));
  const seenPages = new Set();
  // A tab that can't be read leaves its pages (or posts) as they were.
  const readTab = async name => { try { return await tab(name); } catch (e) { warn(`${name} tab`, `${e.message}; kept the previous ${name.toLowerCase()}`); return null; } };
  const pageRows = await readTab("Pages");
  for (const [title, address, description, doc] of pageRows || []) {
    const where = `Pages tab, "${title || address}"`;
    if (!title || !address) { warn(where, "needs a Title and an Address"); continue; }
    if (!/^\/([a-z0-9-]+\/)*$/.test(address)) { warn(where, `address "${address}" should look like /about/ (lower case, starting and ending with /)`); continue; }
    const id = docId(doc);
    if (!id) continue;                                  // the kit makes its Doc within 10 minutes
    const file = pageFile(address);
    seenPages.add(file);
    ids.pages[file] = id;
    const prev = oldPages[file];
    let text = await fromDoc(`Page "${title}"`, id);
    // The homepage's Doc fills fixed spots in the design, so it has its own rules (home-copy.js).
    if (text != null && address === "/") {
      const { issues } = readHome(text);
      if (issues.length) { issues.forEach(i => warn(`Page "${title}"`, i + "; kept the previous text")); text = null; }
    }
    const next = format({ title, path: address, description, source: prev && prev.meta.source }, text ?? (prev ? prev.body : ""));
    if (!prev || format(prev.meta, prev.body) !== next) { writes.push([path.join(C, "pages", file + ".md"), next]); changed.push(title); }
  }
  if (pageRows) for (const f of Object.keys(oldPages)) if (!seenPages.has(f)) warn(`Page "${oldPages[f].meta.title}"`, "is not in the Pages tab; kept it on the site");

  // News
  const oldNews = read("news");
  const seenNews = new Set();
  const newsRows = await readTab("News");
  for (const [title, date, address, image, excerpt, doc] of newsRows || []) {
    const where = `News tab, "${title || address}"`;
    if (!title || !address || !date) { warn(where, "needs a Title, Date and Address"); continue; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { warn(where, `date "${date}" should look like 2026-05-28`); continue; }
    if (!/^\/news\/[a-z0-9-]+\/$/.test(address)) { warn(where, `address "${address}" should look like /news/indiewire/`); continue; }
    if (image && !mediaNames.includes(image)) { warn(where, `listing image "${image}" is not in the Media folder`); continue; }
    const id = docId(doc);
    if (!id) continue;
    const file = newsFile(date, address);
    seenNews.add(file);
    ids.news[file] = id;
    const prev = oldNews.find(n => n.meta.path === address);
    if (prev && prev.file !== file) removes.push(path.join(C, "news", prev.file + ".md"));   // date changed
    const text = await fromDoc(`News "${title}"`, id);
    const next = format({ title, date, path: address, image: image ? "/media/" + toSite(image) : "", excerpt, source: prev && prev.meta.source }, text ?? (prev ? prev.body : ""));
    if (!prev || prev.file !== file || format(prev.meta, prev.body) !== next) { writes.push([path.join(C, "news", file + ".md"), next]); changed.push(title); }
  }
  if (newsRows) for (const n of oldNews) if (!seenNews.has(n.file) && !removes.includes(path.join(C, "news", n.file + ".md"))) warn(`News "${n.meta.title}"`, "is not in the News tab; kept it on the site");

  // Press: links to coverage elsewhere, listed on the News page.
  const pressRows = await readTab("Press");
  if (pressRows) {
    const PRESS = path.join(C, "press.json");
    const a = JSON.stringify(rowsToPress(pressRows, warn), null, 1) + "\n";
    if (!fs.existsSync(PRESS) || a !== fs.readFileSync(PRESS, "utf8")) { writes.push([PRESS, a]); changed.push("Press"); }
  }

  // Menu, footer, settings
  try {
    const nextSite = rowsToSite({ menu: await tab("Menu"), footer: await tab("Footer"), settings: await tab("Settings") }, site);
    const a = JSON.stringify(nextSite, null, 2) + "\n";
    if (a !== JSON.stringify(site, null, 2) + "\n") { writes.push([path.join(C, "site.json"), a]); changed.push("Menu, footer or settings"); }
  } catch (e) { warn("Menu, Footer or Settings tab", `${e.message}; kept the previous ones`); }

  // Images: fetch the ones that are new or changed since the last sync.
  // A test copy (--from-dir) has its own made-up file IDs, so it starts from no record.
  const index = !fromDir && fs.existsSync(MEDIA_INDEX) ? JSON.parse(fs.readFileSync(MEDIA_INDEX, "utf8")) : {};
  const nextIndex = {};
  for (const m of mediaRows) {
    const name = toSite(m.key), had = index[name];
    nextIndex[name] = { id: m.fileId, updated: m.updated };
    const onDisk = fs.existsSync(path.join(C, "media", name));
    // An image already on the site that the kit copied in is taken as it is (same picture).
    if (onDisk && (!had || (had.id === m.fileId && had.updated === m.updated))) continue;
    if (fromDir) { changed.push(`image ${name}`); continue; }
    try { writes.push([path.join(C, "media", name), await fileBytes(m.fileId)]); changed.push(`image ${name}`); }
    catch (e) { warn(`Image "${m.key}"`, e.message); delete nextIndex[name]; }
  }
  // Videos: a new or replaced original is downloaded and turned into the web versions (scripts/lib/video.js).
  for (const m of videoRows) {
    const name = videoName(m.key), key = "video:" + name, had = index[key];
    nextIndex[key] = { id: m.fileId, updated: m.updated };
    const onDisk = fs.existsSync(path.join(VIDEO_DIR, `${name}-1080.mp4`));
    if (onDisk && (!had || (had.id === m.fileId && had.updated === m.updated))) continue;
    if (fromDir || dryRun) { changed.push(`video ${name}`); continue; }
    // Without ffmpeg here, the workflow installs it and runs the sync again.
    if (!hasFfmpeg()) { videosPending = true; if (had) nextIndex[key] = had; else delete nextIndex[key]; continue; }
    const tmp = path.join(os.tmpdir(), `nfh-video-${m.fileId}`);
    try {
      fs.writeFileSync(tmp, await bigFileBytes(m.fileId));
      const r = encode(tmp, name);
      if (r.problems.length) { r.problems.forEach(p => warn(`Video "${m.key}"`, p + "; kept the previous version")); if (had) nextIndex[key] = had; else delete nextIndex[key]; }
      else changed.push(`video ${name}`);
    } catch (e) { warn(`Video "${m.key}"`, e.message); if (had) nextIndex[key] = had; else delete nextIndex[key]; }
    finally { fs.rmSync(tmp, { force: true }); }
  }
  if (!fromDir && JSON.stringify(nextIndex) !== JSON.stringify(index)) writes.push([MEDIA_INDEX, JSON.stringify(nextIndex, null, 1) + "\n"]);

  if (!fromDir) {
    const nextDrive = { _about: drive._about, manifestId: drive.manifestId, site: { sheet: S.fileId, tabs: S.tabs },
      folders: { root: folderOf("root"), pages: folderOf("pages"), news: folderOf("news"), media: folderOf("media") },
      guide: (manifest.find(m => m.kind === "guide") || {}).fileId || "", pages: ids.pages, news: ids.news };
    const a = JSON.stringify(nextDrive, null, 2) + "\n";
    if (a !== fs.readFileSync(DRIVE, "utf8")) writes.push([DRIVE, a]);
  }

  console.log(changed.length ? `Changed: ${changed.join("; ")}` : "No changes in Drive.");
  if (problems.length) console.log(`\nProblems (${problems.length}):\n- ` + problems.join("\n- "));
  // Tests: a kit freshly built from the repo must read back with nothing changed and no problems.
  if (args.includes("--expect-no-changes") && (changed.length || problems.length)) {
    for (const [f, data] of writes) {
      if (typeof data !== "string" || !fs.existsSync(f)) continue;
      const a = fs.readFileSync(f, "utf8").split("\n"), b = data.split("\n"), i = a.findIndex((l, k) => l !== b[k]);
      if (i > -1) console.error(`${path.relative(C, f)}, line ${i + 1}:\n  repo:  ${a[i]}\n  drive: ${b[i]}`);
    }
    console.error("Expected no changes."); process.exit(1);
  }
  if (dryRun) return;
  for (const f of removes) fs.rmSync(f, { force: true });
  for (const [f, data] of writes) fs.writeFileSync(f, data);
  const listed = problems.length ? problems.join("\n") + "\n" : "";
  const before = fs.existsSync(PROBLEMS) ? fs.readFileSync(PROBLEMS, "utf8") : "";
  if (listed !== before) fs.writeFileSync(PROBLEMS, listed);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT,
    `videos_pending=${videosPending}\nchanged=${changed.length ? "true" : "false"}\nproblems_changed=${listed !== before ? "true" : "false"}\nproblems=${problems.length}\nsummary=${(changed.join("; ") || (listed !== before ? "skipped edits list" : "Drive links")).slice(0, 300)}\n`);
})().catch(e => { console.error(`Could not read the Drive kit: ${e.message}`); process.exit(1); });
