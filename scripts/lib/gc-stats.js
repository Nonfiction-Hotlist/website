// Visitor numbers for the website dashboard, from GoatCounter (the one account the website and the
// Hotlist lists share). Prints JSON on stdout: null without GOATCOUNTER_TOKEN, { error } if GoatCounter
// can't be read. The dashboard runs this once per build (scripts/build-dashboard.js).
//
// How the paths split: the website counts as /site/..., the 2026 list as /2026/..., the 2025 list has no
// prefix (it kept its original paths). PDF downloads are events: pdf-download (2025), pdf-download-2026.
const GC = "https://nonfictionhotlist.goatcounter.com/api/v0";
const SINCE = "2026-10-24T00:00:00Z";       // when counting started

const token = process.env.GOATCOUNTER_TOKEN;
const wait = ms => new Promise(r => setTimeout(r, ms));

async function get(p) {
  let res;
  for (let attempt = 1; ; attempt++) {
    res = await fetch(GC + p, { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } });
    if (res.ok || attempt >= 4 || ![404, 429, 500, 502, 503].includes(res.status)) break;
    await wait(1500 * attempt);
  }
  await wait(400);
  if (!res.ok) throw new Error(`GoatCounter ${p.split("?")[0]}: HTTP ${res.status}`);
  return res.json();
}

// Every path's count from `start`, a page of 100 at a time.
async function allHits(start) {
  const out = [], seen = [];
  for (let page = 0; page < 8; page++) {
    const q = `/stats/hits?limit=100&start=${encodeURIComponent(start)}${seen.length ? "&exclude_paths=" + seen.join(",") : ""}`;
    const r = await get(q);
    for (const h of r.hits || []) { out.push(h); seen.push(h.path_id); }
    if (!r.more) break;
  }
  return out;
}

const site = h => h.path === "/site" || h.path.startsWith("/site/");
const y2026 = h => h.path === "/2026" || h.path.startsWith("/2026/");
const y2025 = h => !h.event && !site(h) && !y2026(h);

function summarize(hits) {
  const sum = f => hits.filter(h => !h.event && f(h)).reduce((n, h) => n + (h.count || 0), 0);
  const ev = name => hits.filter(h => h.event && h.path === name).reduce((n, h) => n + (h.count || 0), 0);
  return { site: sum(site), y2025: sum(y2025), y2026: sum(y2026), pdf2025: ev("pdf-download"), pdf2026: ev("pdf-download-2026") };
}

(async () => {
  if (!token) return console.log("null");
  try {
    const month = new Date(Date.now() - 30 * 864e5).toISOString().replace(/\.\d+Z$/, "Z");
    const all = await allHits(SINCE), recent = await allHits(month);
    const refs = await get(`/stats/toprefs?limit=10&start=${encodeURIComponent(month)}`);
    const top = (f, strip, n) => all.filter(h => !h.event && f(h)).sort((a, b) => b.count - a.count).slice(0, n)
      .map(h => ({ path: strip(h.path) || "/", title: h.title || "", count: h.count }));
    console.log(JSON.stringify({
      since: SINCE, all: summarize(all), month: summarize(recent),
      sitePages: top(site, p => p.slice(5), 10),
      listPages: top(h => y2025(h) || y2026(h), p => p, 12).map(p => ({ ...p, year: p.path.startsWith("/2026") ? "2026" : "2025" })),
      refs: (refs.stats || []).map(r => ({ name: r.name || "(direct or unknown)", count: r.count || 0 }))
    }));
  } catch (e) {
    console.log(JSON.stringify({ error: e.message }));
  }
})();
