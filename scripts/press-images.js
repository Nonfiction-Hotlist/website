// Thumbnails for the News page's press links (content/press.json). For each article without one, it
// takes the article's own share image (og:image), or else its biggest photo, or else a screenshot, and
// saves an 800x500 JPEG as content/press-img/<id>.jpg. The publish workflow runs it, so a new row in the
// Press tab gets its picture on the next run. To use a different picture, replace the file.
// Run: node scripts/press-images.js   (needs Playwright's Chromium, or CHROMIUM_PATH)
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { pressId } = require("./lib/press");

const C = path.join(__dirname, "..", "content");
const DIR = path.join(C, "press-img");
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const W = 800, H = 500;

const attr = (html, re) => { const m = html.match(re); return m ? m[1].replace(/&amp;/g, "&") : ""; };
async function shareImage(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "text/html" }, redirect: "follow", signal: AbortSignal.timeout(20000) });
  if (!res.ok) return "";
  const html = await res.text();
  const src = attr(html, /<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)/i)
    || attr(html, /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/i);
  return src ? new URL(src, res.url).href : "";
}

(async () => {
  const press = JSON.parse(fs.readFileSync(path.join(C, "press.json"), "utf8")).filter(p => /^https?:/.test(p.link));
  const todo = press.filter(p => !fs.existsSync(path.join(DIR, pressId(p.link) + ".jpg")));
  if (!todo.length) return console.log("press images: all present");
  let browser;
  try { browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}); }
  catch (e) { return console.log("press images skipped: no browser (run npx playwright install chromium, or set CHROMIUM_PATH)"); }
  fs.mkdirSync(DIR, { recursive: true });
  const page = await browser.newPage({ userAgent: UA });
  let made = 0;
  for (const p of todo) {
    const out = path.join(DIR, pressId(p.link) + ".jpg");
    try {
      let img = await shareImage(p.link).catch(() => ""), how = "share image";
      if (!img) {
        // No share image: the article's biggest photo, or failing that a screenshot of its top.
        await page.setViewportSize({ width: 1280, height: 800 });
        const res = await page.goto(p.link, { waitUntil: "domcontentloaded", timeout: 30000 });
        // A site that blocks visits like this one (a 403, or a "checking your browser" page) gets no picture.
        if (!res || !res.ok()) throw new Error(`the page answered ${res ? res.status() : "nothing"}`);
        await page.waitForTimeout(2500);
        if (/just a moment|attention required|access denied|are you a robot/i.test(await page.title())) throw new Error("the site blocked the visit");
        img = await page.evaluate(() => [...document.images].filter(i => i.naturalWidth >= 400 && i.naturalHeight >= 250 && !i.closest("header, nav, footer, aside, [class*=ad-], [id*=ad-]"))
          .sort((a, b) => b.naturalWidth * b.naturalHeight - a.naturalWidth * a.naturalHeight).map(i => i.currentSrc || i.src)[0]
          // or a large picture set as a CSS background
          || [...document.querySelectorAll("main *, article *, body > div *")].filter(el => { const r = el.getBoundingClientRect(); return r.width >= 400 && r.height >= 250 && !el.closest("header, nav, footer"); })
            .map(el => (getComputedStyle(el).backgroundImage.match(/url\("?([^")]+)"?\)/) || [])[1]).find(Boolean) || "");
        how = "photo from the page";
        if (!img) { img = "data:image/jpeg;base64," + (await page.screenshot({ type: "jpeg", quality: 85 })).toString("base64"); how = "screenshot"; }
      }
      await page.setViewportSize({ width: W, height: H });
      await page.setContent(`<body style="margin:0;background:#eee"><img src="${img.replace(/"/g, "&quot;")}" style="width:${W}px;height:${H}px;object-fit:cover;object-position:${how === "screenshot" ? "top" : "center"};display:block"></body>`);
      const ok = await page.waitForFunction(() => { const i = document.images[0]; return i.complete && i.naturalWidth > 0 ? true : i.complete ? "broken" : false; }, null, { timeout: 15000 });
      if (await ok.jsonValue() === "broken") throw new Error("image didn't load");
      await page.screenshot({ path: out, type: "jpeg", quality: 78 });
      made++;
      console.log(`press image: ${p.outlet}, ${how}`);
    } catch (e) { console.log(`press image skipped: ${p.outlet} "${p.headline.slice(0, 50)}" (${e.message.split("\n")[0]})`); }
  }
  await browser.close();
  console.log(`press images: ${made} new`);
})();
