# Notes for working in this repo

nonfictionhotlist.com, the Nonfiction Hotlist website. GitHub: Nonfiction-Hotlist/website (remote `origin`), served by GitHub Pages. The yearly lists are a separate repo (~/projects/nonfictionhotlist, Nonfiction-Hotlist/list, remote `org`) at list.nonfictionhotlist.com; it has its own CLAUDE.md and OPERATIONS.md.

## Working with Matthew (creative director)
- Copy: understated and direct. No em dashes. Offer options rather than a single answer, with a recommendation.
- Follow-up questions are welcome, asked with selectable options (the question picker) when there is a real choice to make.
- Commit and push only when he says "push" for that change. Never cancel runs or change things outside the repo without asking.
- Show work as local links, not screenshots: http://localhost:8765/ serves this repo's `site/`, http://localhost:8766/ the list repo's `site/`. Screenshots for your own checks are fine.
- Run checks, traces and deploy-watching only when asked. Keep turns short; don't loop on fixes. If a change takes more than two tries, stop and say what's going on.
- DNS is at Squarespace; he adds records himself.
- He pastes tokens and keys himself; don't handle them. Keep the Apps Script Secrets files private.
- Project contacts belong to the filmmakers. Never add a laurel or award a source doesn't confirm.
- Don't get around bot protection on outside sites; use the links he gives.

## How the site works
- Text and images come from the "NFH Website" Drive kit (a Doc per page; the Site sheet with Pages, News, Press, Menu, Footer, Settings tabs; Media folder). `npm run pull` mirrors it into `content/`. Fix text in Drive, not in `content/`, or the next sync overwrites it.
- Build: `npm run build` (site, dashboard previews, dashboard). `npm run release` adds the checks.
- Homepage: scripts/pages/home.js + src/home.css. Other pages: scripts/pages/page.js + src/page.css. Shared bar and footer: scripts/lib/chrome.js. Brand kit in brand/, published at /brand/v1/ and copied into the list site.
- Homepage dot animation: brand/nfh.js (route of stops and MOVES). Changes to the dot are visual; describe them and give the local link.
- News page: Press tab rows (content/press.json) with thumbnails from scripts/press-images.js (content/press-img/).
- Analytics: GoatCounter (cookie-free, feeds the dashboard) and Google Analytics G-2FJ3G18RCK behind consent (brand/consent.js; card only for Europe; Cookie settings in the footer).
- Team dashboard /dashboard/ (password-locked): scripts/build-dashboard.js. Visitor numbers from scripts/lib/gc-stats.js; last good numbers kept in the workflow cache.

## Publishing
- .github/workflows/publish.yml runs on push, every 15 minutes for Drive edits, and every morning. Usually live 2 to 3 minutes after a push (list site: 15 to 25).
- It uses the build machine's Chrome (CHROMIUM_PATH) and has a 25-minute limit. If a run hangs, `gh run cancel`, or the force-cancel API if that doesn't take, after asking.
