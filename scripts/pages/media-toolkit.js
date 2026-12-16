// The media toolkit page (/media-toolkit/): approved text, facts, logos, colors, photos, video, motion
// graphics, social and press, for anyone writing about the Hotlist. Drafted as a Claude artifact
// (NFH Media Toolkit) and kept in code like the homepage. Styles in src/media-toolkit.css (mk- classes).
// Reels, bumpers and their stills are in content/video/; logo PNGs sit next to the SVGs in brand/.
const { ARROW, esc } = require("../lib/chrome");

function mk(site, press) {
const LIVE = "https://nonfictionhotlist.com", LIST = "https://list.nonfictionhotlist.com/2025/";
const copyBtn = what => `<button type="button" class="nfh-btn nfh-btn--ghost nfh-btn--sm mk-copy" data-copy aria-label="Copy ${esc(what)}">copy</button>`;
const text = (title, body, words = true) => `<article class="mk-text"><div class="mk-text__top"><h3 class="nfh-h mk-h3">${title}${words ? `<span>${body.split(/\s+/).length} words</span>` : ""}</h3>${copyBtn(title)}</div><p data-text>${body}</p></article>`;
const head = (id, h, p = "") => `<div class="mk-head"><h2 class="nfh-h nfh-h--l" id="${id}-h">${h}</h2>${p ? `<p>${p}</p>` : ""}</div>`;
const sec = (id, cls, html) => `<section id="${id}" class="mk-sec ${cls}" aria-labelledby="${id}-h"><div class="nfh-wrap">${html}</div></section>`;

const line = "The Nonfiction Hotlist is a discovery platform for exceptional nonfiction storytelling.";
const short = line + " Each year it publishes a curated list of standout works in progress, spanning documentary features, shorts, series, podcasts and reality, and connects their makers with audiences, industry opportunities and partners who can move a project forward.";
const long = short + " Every submission is read by several reviewers from across the nonfiction industry and scored on storytelling, originality, emotional impact, crowd appeal and cultural relevance. The first list, published in March 2025, selected 23 projects from 639 submissions. Over the last two years, 2,377 projects have come through its open calls. The Hotlist also curated 20 documentary shorts for distribution by Yahoo, holds live events, and hosts a three-week retreat with the Atlantic Center for the Arts in February 2027. Submitting is free, and the Hotlist takes no stake in the projects it selects.";

const nums = [["2,377", "projects have come through our open calls over the last two years"], ["4,800+", "reviews by working industry reviewers"], ["23", "projects on the first list, chosen from 639 submissions"], ["20", "short films curated for Yahoo, from nearly 1,000 entries"], ["6,000+", "newsletter readers"]];
const facts = [["Founders", "Adam Neuhaus, Andrew Jacobs, Isis Masoud, Carol Paik and Matthew Smaglik"], ["First list", "March 2025"], ["Formats", "Documentary features, shorts, series, podcasts and reality"], ["Who can submit", "Anyone with a nonfiction work in progress. Submitting is free."], ["Who decides", "A paid cohort of producers, directors, editors, executives, journalists and programmers"], ["What selected teams keep", "100% of their IP"], ["Website", `<a href="${LIVE}">nonfictionhotlist.com</a>`], ["The lists", `<a href="${LIST}">list.nonfictionhotlist.com</a>`], ["Press contact", site.email]];
const programs = [
  ["the hotlist", "A yearly list of 23 nonfiction works in progress, chosen from an open call. Each project gets a showcase page, a feature in the newsletter and introductions to people who can help it."],
  ["yahoo x nonfiction hotlist", "Yahoo Media Group asked the Nonfiction Hotlist to find documentary shorts for global distribution. An international open call drew nearly 1,000 films. The 20 selected were paid for and distributed by Yahoo."],
  ["the retreat", "Three weeks for nonfiction storytellers at the Atlantic Center for the Arts in New Smyrna Beach, Florida, February 7 to 27, 2027. Residents get time, mentorship and housing on a 68-acre ecological preserve."],
  ["nonfiction hotpicks", "Nonfiction Hotpicks is the Hotlist's channel for viewers, on Instagram and TikTok. The team and community recommend nonfiction films, series and podcasts you can watch now. Follow along at @nonfictionhotpicks on Instagram and @nonfictionhotpick on TikTok."],
  ["events", "The Nonfiction Hotlist brings filmmakers, industry and audiences together at live showcases and festivals, including DOC NYC, Sundance and HIFF."]];
const time = [["march 2025", "The first Nonfiction Hotlist is published, with 23 projects."], ["january 2026", "Yahoo and the Nonfiction Hotlist announce a partnership on documentary shorts."], ["april 2026", `<em class="nfh-title">When We All Get to Heaven</em>, from the 2025 list, wins a Peabody Award.`], ["august 2026", "Yahoo releases the 20 selected shorts, with a free two-day festival at American Dream."], ["september 2026", "The open call for the second list closes."], ["february 2027", "The first Nonfiction Hotlist Retreat, in Florida."]];
const logo = (file, name, ground, sm) => `<figure class="mk-logo${sm ? " mk-logo--sm" : ""}"><div class="mk-logo__art ${ground}"><img src="/brand/v1/${file}" alt="${name}"></div><figcaption class="mk-file"><span>${name}</span><span class="mk-get"><a href="/brand/v1/${file}" target="_blank" rel="noopener" aria-label="${name}, SVG">SVG</a><a href="/brand/v1/${file.replace(".svg", ".png")}" target="_blank" rel="noopener" aria-label="${name}, PNG">PNG</a></span></figcaption></figure>`;
const colors = [["Green", "#588257", "#fff"], ["Forest", "#3a5a40", "#fff"], ["Pine", "#1a2821", "#fff"], ["Black", "#000000", "#fff"], ["Spark", "#fcb100", "#000"], ["White", "#ffffff", "#000"]];
const photos = [
  ["values-group-1800", "Filmmakers from the Hotlist at Nonfiction Hotlist Live, DCTV Firehouse, New York", 1, "50% 40%"], ["about-firehouse-1200", "On stage at Nonfiction Hotlist Live, DCTV Firehouse, New York", 1],
  ["wwd-community-1000", "The audience at a Nonfiction Hotlist screening"], ["wwd-curate-1000", "A filmmaker panel at Nonfiction Hotlist Live"], ["events-crowd-1000", "Guests at a Nonfiction Hotlist event"],
  ["wwd-partners-1000", "Filmmakers at the Yahoo x Nonfiction Hotlist screening, American Dream", 1], ["wwd-content-1000", "Yahoo x Nonfiction Hotlist screens at American Dream", 1]];
const videos = [["showcase-16x9", "16x9", "16 / 9", "15-P5DJjhoqzOQzd3ZUvai1MN-2veOp2j", "showcase-16x9"], ["showcase-9x16", "9x16", "9 / 16", "13ny5GqUdP0HmsFrqJMUJvqRu2Ek86COF", "showcase-9x16"]];
const founder = ["We’re not carrying a scarcity mindset into this. We want to be part of the soil.", "Adam Neuhaus, founder, to IndieWire"];
const quotes = [["The Hotlist exposure in our early development stage of MOVEMENT helped to launch us into meaningful conversations with financiers and potential production partners.", "Caryn Capotosto, Producer", "Movement"], ["The Nonfiction Hotlist is an incredible community that represents the best of the documentary world – open, collaborative, non-competitive.", "Daniel Lombroso", "Manhood"], ["We call them the best friends we never knew we needed.", "Lynne Gerber", "When We All Get to Heaven"]];
const day = d => new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const row = p => `<li><a href="${esc(p.link)}" target="_blank" rel="noopener"><b>${esc(p.outlet)}</b><span>${esc(p.headline)}</span><time datetime="${p.date}">${day(p.date)}</time></a></li>`;
const releases = press.filter(p => p.outlet === "Yahoo Inc").sort((a, b) => a.date < b.date ? 1 : -1);
const cover = press.filter(p => p.outlet !== "Yahoo Inc" && p.groups.some(g => g === "About the Hotlist" || g === "Partnerships") && /IndieWire|Realscreen|Deadline|C21|No Film|^Pure/.test(p.outlet)).sort((a, b) => a.date < b.date ? 1 : -1);
const motion = [["Logo bumper", "About 4 seconds", "1eIhO1auZuKh43FN8_RDURRnacplp1tbM", "29.5", "1KsnwzSIm12QpK0Tz_qam2h9YtQB3XpuD", "30.5"], ["DCTV bumper", "About 6 seconds", "1DeM3SInmnVK1248DGJJumoopKLGemBv6", "53.5", "16LvIO0HJIVE59yGaZIrWgbbmZ1QxkolY", "55.1"], ["Hotpicks bumper", "About 3 seconds", "12eU85r5RvBJ5YCsKVSAqdxvBWdyg7UY0", "28.1", "1Spi4GIKR2PDcZbE6rW3MQMlH_CXQfiMB", "28.9"]];
const dl = (id, label, mb) => `<a href="https://drive.google.com/uc?export=download&amp;id=${id}" target="_blank" rel="noopener">${label}</a>${mb ? ` <small>${mb} MB</small>` : ""}`;

const body = site => `
<section id="top" class="mk-hero nfh-ground-green nfh-ground-green--text nfh-dark" aria-label="Media toolkit">
  <div class="mk-hero__text">
    <h1 class="nfh-h">media<br>toolkit<i>.</i></h1>
    <p>Logos, photos, facts and approved text for anyone writing or talking about the Nonfiction Hotlist.</p>
    <div class="nfh-btns"><a class="nfh-btn nfh-btn--light" href="#contact-press">press contact${ARROW}</a><a class="nfh-btn nfh-btn--ghost" href="#logos">get the logos</a></div>
  </div>
  <div class="mk-hero__photo"><img src="/img/values-group-1800.jpg" alt="Hotlist filmmakers together on stage at Nonfiction Hotlist Live"></div>
</section>
<nav class="mk-jump" aria-label="On this page"><div class="nfh-wrap"><ul>${[["about", "about"], ["logos", "logos"], ["colors", "color and type"], ["photos", "photos"], ["video", "video"], ["motion", "motion"], ["social", "social"], ["press", "press"], ["contact-press", "contact"]].map(([h, l]) => `<li><a href="#${h}">${l}</a></li>`).join("")}</ul></div></nav>
${sec("numbers", "nfh-ground-black nfh-dark", `<h2 class="nfh-sr" id="numbers-h">By the numbers</h2><dl class="mk-nums">${nums.map(([n, t]) => `<div><dt>${t}</dt><dd>${n}</dd></div>`).join("")}</dl>`)}
${sec("about", "nfh-ground-white", head("about", "about the hotlist", "Approved text. Use it as it is, at whatever length fits.") + `
<div class="mk-about"><div>${text("one line", line)}${text("short", short)}${text("long", long)}</div>
<aside class="mk-facts nfh-ground-green nfh-ground-green--text nfh-dark"><h3 class="nfh-h mk-h3">fact sheet</h3><dl>${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl></aside></div>`)}
${sec("programs", "nfh-ground-white", head("programs", "what we run") + `<div class="mk-four">${programs.map(([t, b]) => text(t, b, false)).join("")}</div>`)}
${sec("timeline", "nfh-ground-forest nfh-dark", head("timeline", "so far") + `<ol class="mk-time">${time.map(([d, t]) => `<li><b>${d}</b>${t}</li>`).join("")}</ol>`)}
${sec("logos", "nfh-ground-white", head("logos", "logos", "SVG files scale to any size. PNGs are 3000 pixels wide with a transparent background.") + `<div class="mk-logos">
${logo("logos/wordmark-black.svg", "Wordmark, black", "is-line")}${logo("logos/wordmark-white.svg", "Wordmark, white", "nfh-ground-green")}
${logo("logos/wordmark-stacked-black.svg", "Stacked, black", "is-paper")}${logo("logos/wordmark-stacked-white.svg", "Stacked, white", "nfh-ground-forest")}
${logo("marks/nfh-a-type-black.svg", "Short mark", "is-line", 1)}${logo("marks/nfh-b-disc-black.svg", "Disc mark", "is-line", 1)}${logo("marks/nfh-c-square-black.svg", "Square mark", "is-line", 1)}</div>
<div class="mk-rules"><div><h3 class="nfh-h mk-h3">in writing</h3><p>The Nonfiction Hotlist. Hotlist is one word. Lowercase with a period is for the logo only.</p></div><div><h3 class="nfh-h mk-h3">on a background</h3><p>Black on white or light grounds. White on green, dark grounds or a dark photo.</p></div><div><h3 class="nfh-h mk-h3">as it is</h3><p>Please don't redraw, recolor, stretch or add effects. Leave space around it at least the height of the n.</p></div></div>`)}
${sec("colors", "nfh-ground-white", head("colors", "color and type", "Select a color to copy its hex value.") + `<div class="mk-colors">${colors.map(([n, h, c]) => `<button type="button" data-hex="${h}" style="background:${h};color:${c}${h === "#ffffff" ? ";box-shadow:inset 0 0 0 1px var(--rule)" : ""}"><b>${n}</b><span>${h}</span></button>`).join("")}</div>
<div class="mk-types"><div><p style="font-family:var(--font-display);font-weight:700">league spartan</p><p>Headlines. Bold, lowercase, set tight. <a href="https://fonts.google.com/specimen/League+Spartan" target="_blank" rel="noopener">Free from Google Fonts</a></p></div><div><p>Roboto Serif</p><p>Everything you read. Film titles are in italics. <a href="https://fonts.google.com/specimen/Roboto+Serif" target="_blank" rel="noopener">Free from Google Fonts</a></p></div></div>`)}
${sec("photos", "nfh-ground-white", head("photos", "photos", "For editorial use in coverage of the Nonfiction Hotlist.") + `<div class="mk-photos">${photos.map(([f, c, big, pos]) => `<figure${big ? ' class="is-big"' : ""}><div class="nfh-frame"><img src="/img/${f}.jpg" alt="${c}" loading="lazy"${pos ? ` style="object-position:${pos}"` : ""}></div><figcaption>${c}</figcaption></figure>`).join("")}</div>
<p style="margin-top:36px;max-width:40em">Writing about a project on the list? Its stills belong to the filmmakers. <a href="${LIST}">Find the project on the 2025 list</a> and contact the team directly.</p>`)}
${sec("video", "nfh-ground-green nfh-ground-green--text nfh-dark", head("video", "video", "The showcase reel from the first Hotlist: about 45 seconds of the projects, with sound.") + `<div class="mk-video">${videos.map(([f, t, r, id, v]) => `<figure><div class="nfh-frame mk-player" style="aspect-ratio:${r}">${v ? `<video controls playsinline preload="none" poster="/video/${f}.jpg" aria-label="Nonfiction Hotlist showcase reel, ${t}"><source src="/video/${v}.mp4" type="video/mp4"></video>` : `<img src="/img/${f}.jpg" alt="Title card of the Nonfiction Hotlist showcase reel, ${t}" loading="lazy">`}</div><figcaption class="mk-file"><span><strong>Showcase reel</strong><br>${t}</span><span class="mk-get">${dl(id, "download", "")}</span></figcaption></figure>`).join("")}</div>`)}
${sec("motion", "nfh-ground-white", head("motion", "motion graphics", "Bumpers to drop on top of any edit. 4K, 30 fps, ProRes 4444 with a transparent background. Sound effects included, no music. Previews here play on dark green; the files themselves are transparent.") + `<div class="mk-motion">${motion.map(([t, d, w, wm, v, vm]) => `<figure><div class="nfh-frame mk-player mk-bumper" style="aspect-ratio:16 / 9"><video controls muted loop playsinline preload="metadata" poster="/video/bumper-${t.split(" ")[0].toLowerCase()}.jpg" aria-label="${t}, shown on dark green"><source src="/video/bumper-${t.split(" ")[0].toLowerCase()}.mp4" type="video/mp4"></video></div><figcaption class="mk-file"><span><strong>${t}</strong>${d ? `<br>${d}` : ""}</span><span class="mk-get">${dl(w, "16x9", wm)}${dl(v, "9x16", vm)}</span></figcaption></figure>`).join("")}</div><p class="mk-tip">If soft edges look dark over your footage, set the clip's alpha to premultiplied (black).</p>`)}
${sec("social", "nfh-ground-white", head("social", "social") + `<div class="mk-social"><div>
<p class="nfh-lead">Tag us and we'll see it: <a href="https://www.instagram.com/nonfictionhotlist/">@nonfictionhotlist on Instagram</a> and <a href="https://www.linkedin.com/company/nonfictionhotlist">Nonfiction Hotlist on LinkedIn</a>. For recommendations, follow Nonfiction Hotpicks: <a href="https://www.instagram.com/nonfictionhotpicks/">@nonfictionhotpicks on Instagram</a> and <a href="https://www.tiktok.com/@nonfictionhotpick">@nonfictionhotpick on TikTok</a>.</p><br>
${text("for press and partners", "The Nonfiction Hotlist is a yearly list of standout documentary features, shorts, series, podcasts and reality, all works in progress. See the list at nonfictionhotlist.com. @nonfictionhotlist", false)}
${text("for selected filmmakers", "Our project is on the Nonfiction Hotlist, a yearly list of standout nonfiction works in progress. See all 23 projects at list.nonfictionhotlist.com. @nonfictionhotlist", false)}</div>
</div>`)}
${sec("quotes", "nfh-ground-forest nfh-dark", head("quotes", "quotes") + `<figure class="mk-founder"><blockquote>“${founder[0]}”</blockquote><figcaption>${founder[1]}</figcaption></figure><h3 class="nfh-h mk-h3 mk-quotes__h">from the filmmakers</h3><div class="mk-quotes">${quotes.map(([q, b, t]) => `<figure><blockquote>“${q}”</blockquote><figcaption>${b}<br><em class="nfh-title">${t}</em></figcaption></figure>`).join("")}</div>`)}
${sec("press", "nfh-ground-white", head("press", "press releases") + `<ul class="mk-press"><li><div><b>Nonfiction Hotlist</b><span>The 2026 Nonfiction Hotlist</span><time>Coming soon</time></div></li>${releases.map(row).join("")}</ul>
<div class="mk-head" style="margin-top:72px"><h2 class="nfh-h nfh-h--l">selected coverage</h2><a class="nfh-link" href="/news/">see all news</a></div><ul class="mk-press">${cover.map(row).join("")}</ul>`)}
<section id="contact-press" class="mk-sec mk-contact nfh-ground-green nfh-ground-green--text nfh-dark" aria-labelledby="cp-h"><div class="nfh-wrap"><h2 class="nfh-h nfh-h--m" id="cp-h">press contact</h2><p class="nfh-lead">For interviews, images or anything you can't find here.</p><a class="mk-mail" href="mailto:${site.email}" data-text>${site.email}</a><button type="button" class="nfh-btn nfh-btn--light" data-copy>copy address</button></div></section>`;


return body(site) + SCRIPT;
}

// Copy buttons, color swatches, and bumpers that play (muted) while they're on screen.
const SCRIPT = `<script>{
const all = s => document.querySelectorAll(s);
const copy = async (t, el) => { const old = el.dataset.was || (el.dataset.was = el.textContent); try { await navigator.clipboard.writeText(t); el.textContent = "copied"; } catch { el.textContent = "select the text to copy"; } setTimeout(() => el.textContent = old, 1600); };
all("[data-copy]").forEach(b => b.addEventListener("click", () => copy(b.closest("article, section").querySelector("[data-text]").textContent, b)));
all("[data-hex]").forEach(b => b.addEventListener("click", () => copy(b.dataset.hex, b.querySelector("span"))));
if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause(); }), { threshold: .5 }); all(".mk-bumper video").forEach(v => io.observe(v)); }
}</script>`;

module.exports = { toolkitBody: mk };
