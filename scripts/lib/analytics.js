// Visit counting with GoatCounter (no cookies, no personal data), the same account as the Hotlist lists,
// and Google Analytics (below).
// Website pages count under /site/ ("/site/news/") so they never mix with the lists' paths (2025 counts
// without a prefix). A browser with localStorage "skipgc" set (the dashboards' "don't count me" switch)
// is skipped. Dashboards don't load this.
const GOATCOUNTER = "https://nonfictionhotlist.goatcounter.com/count";
// Google Analytics too (the "Hotlist Website" stream), for Google's own reports. The dashboard's numbers
// still come from GoatCounter. Skipped by the same "don't count me" switch.
const GA = "G-2FJ3G18RCK";
const analyticsHTML = `<script>
  window.goatcounter = { path: function (p) { return "/site" + p; } };
  try { if (localStorage.getItem("skipgc") === "t") window.goatcounter.no_onload = true; } catch (e) {}
</script>
<script data-goatcounter="${GOATCOUNTER}" async src="https://gc.zgo.at/count.js"></script>
<script>
  (function () {
    try { if (localStorage.getItem("skipgc") === "t") return; } catch (e) {}
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag("js", new Date()); gtag("config", "${GA}");
    var s = document.createElement("script"); s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=${GA}";
    document.head.appendChild(s);
  })();
</script>`;
module.exports = { analyticsHTML };
