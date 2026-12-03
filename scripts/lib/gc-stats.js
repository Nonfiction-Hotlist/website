// Visitor numbers for the website dashboard, from GoatCounter (the one account the website and the
// Hotlist lists share). Prints JSON on stdout: null without GOATCOUNTER_TOKEN, { error } if GoatCounter
// can't be read. The dashboard runs this once per build (scripts/build-dashboard.js).
//
// How the paths split: the website counts as /site/..., each later list as /<year>/... (2026, 2027 ...),
// and the 2025 list has no prefix (it kept its original paths). PDF downloads are events: pdf-download
// for 2025, pdf-download-<year> after that. New years show up on their own.
const GC = "https://nonfictionhotlist.goatcounter.com/api/v0";
const SINCE = "2026-10-24T00:00:00Z";       // when counting started

const token = process.env.GOATCOUNTER_TOKEN;
const wait = ms => new Promise(r => setTimeout(r, ms));

async function get(p) {
  let res;
  for (let attempt = 1; ; attempt++) {
    // A connection that fails outright (a network blip on the build machine) is tried again too.
    try { res = await fetch(GC + p, { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, signal: AbortSignal.timeout(20000) }); }
    catch (e) { if (attempt >= 4) throw e; await wait(2000 * attempt); continue; }
    if (res.ok || attempt >= 4 || ![404, 429, 500, 502, 503].includes(res.status)) break;
    await wait(1500 * attempt);
  }
  await wait(400);
  if (!res.ok) throw new Error(`GoatCounter ${p.split("?")[0]}: HTTP ${res.status} ${(await res.text()).replace(/\s+/g, " ").slice(0, 160)}`);
  return res.json();
}

// Every path's count from `start` (the top 100; the website and both lists have fewer paths than that).
async function allHits(start) {
  const r = await get(`/stats/hits?limit=100&start=${encodeURIComponent(start)}`);
  return r.hits || [];
}

const FIRST = "2025";                       // the list year with no path prefix
const site = h => h.path === "/site" || h.path.startsWith("/site/");
const yearOf = h => { const m = h.path.match(/^\/(20\d\d)(\/|$)/); return m ? m[1] : FIRST; };
const pdfYear = h => { const m = h.path.match(/^pdf-download(?:-(20\d\d))?$/); return m ? (m[1] || FIRST) : null; };

function summarize(hits) {
  const out = { site: 0, years: {}, pdf: {} };
  for (const h of hits) {
    const c = h.count || 0;
    if (h.event) { const y = pdfYear(h); if (y) out.pdf[y] = (out.pdf[y] || 0) + c; }
    else if (site(h)) out.site += c;
    else { const y = yearOf(h); out.years[y] = (out.years[y] || 0) + c; }
  }
  return out;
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
      listPages: top(h => !site(h), p => p, 12).map(p => ({ ...p, year: yearOf(p) })),
      refs: (refs.stats || []).map(r => ({ name: r.name || "(direct or unknown)", count: r.count || 0 })).sort((a, b) => b.count - a.count)
    }));
  } catch (e) {
    console.log(JSON.stringify({ error: e.message }));
    if (process.env.GITHUB_ACTIONS) console.error(`::warning title=GoatCounter::${e.message}`);
  }
})();
