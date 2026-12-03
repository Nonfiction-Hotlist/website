// Visit counting with GoatCounter (no cookies, no personal data), the same account as the Hotlist lists,
// and Google Analytics (below).
// Website pages count under /site/ ("/site/news/") so they never mix with the lists' paths (2025 counts
// without a prefix). A browser with localStorage "skipgc" set (the dashboards' "don't count me" switch)
// is skipped. Dashboards don't load this.
const GOATCOUNTER = "https://nonfictionhotlist.goatcounter.com/count";
// Google Analytics too (the "Hotlist Website" stream), for Google's own reports; the dashboard's numbers
// still come from GoatCounter. The tag is set up here with everything denied and ads features off;
// /brand/v1/consent.js decides whether Google's script loads (and asks visitors in Europe first).
const GA = "G-2FJ3G18RCK";
const gaHTML = (cfg = "") => `<script>
  window.nfhGA = "${GA}"; window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
  gtag("consent", "default", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
  gtag("js", new Date()); gtag("config", "${GA}", { allow_google_signals: false, allow_ad_personalization_signals: false${cfg} });
</script>
<script src="/brand/v1/consent.js" defer></script>`;
const analyticsHTML = `<script>
  window.goatcounter = { path: function (p) { return "/site" + p; } };
  try { if (localStorage.getItem("skipgc") === "t") window.goatcounter.no_onload = true; } catch (e) {}
</script>
<script data-goatcounter="${GOATCOUNTER}" async src="https://gc.zgo.at/count.js"></script>
${gaHTML()}`;
module.exports = { analyticsHTML, gaHTML, GA };
