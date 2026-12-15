# HOLE IN ONE

An incremental game about buying Grandma’s house back. Made by Tirannical Games.

Hit a 650-yard hole in one to win $1,000,000,000,000. Grandpa’s club has seen better days.

## Play locally

Run `python3 -m http.server 8000 --directory public` from the checkout and open [localhost](http://localhost:8000/). There is no bundler or runtime dependency. Use HTTP on localhost or HTTPS on a device for the service worker. Loading index.html as a local file skips required browser features.

- Turn your phone sideways. Tap SWING or press Space. The introduction always pays one dollar. After that, the displayed marker decides the shot. Aim for green.
- Each attempt starts at the tee. During flight, Space toggles 2× speed. After landing it returns to the tee. No passive or offline income accrues.
- Open Upgrades to buy levels. Open Skill tree and scroll, swipe or drag to inspect future requirements. A green button means a purchase is affordable.
- The perfect-shot target appears at 600 yards of potential distance. Adjust it in one- or ten-yard increments. Aim for 650 and hit green. The cup accepts a perfect finish within half a yard. Shot endpoints use whole yards.
- Settings exports or replaces all three local slots and sound preferences. Back up before clearing browser data or changing domains. Use one active tab per save. A completed slot opens its statistics. Start again in another slot or confirm deletion.
- On iPhone, open the HTTPS site in Safari and use Share → Add to Home Screen. In supporting desktop or Android browsers use Install. Load once online before playing offline. Online requests revalidate assets and refresh the offline cache.

## Implementation

The build copies only the contents of `public/` into `dist/`. The model module holds the tree, pricing, meter thresholds, world-space trajectory, timing constants, rewards and version-one state. The game module handles input, menus, saves, frame updates and the story. Course art and sprites are drawn procedurally on Canvas. Web Audio synthesizes the music and effects after interaction. Pixelify Sans is bundled under the SIL Open Font License in public/OFL.txt.

The best distance may exceed the hole. A perfect shot uses full carry, bounce and roll less the player's strength adjustment. An overshoot never awards the prize. Lifetime earnings include the trillion-dollar prize, which goes toward the house. The ordinary golf balance stays available in the save. Active time pauses in settings, outside play, when hidden, in portrait or after 30 seconds without interaction.

## Tests and development

Use Node as pinned in .node-version. Run `npm ci` to install the locked Wrangler development toolchain.

- `npm test` checks scoring, purchases, prerequisites, caps, power-only progression, sampled trajectories, near misses and the cup.
- `npm run simulate` runs six deterministic strategies. Columns show profile, swings, golf dollars, levels bought, hours, then cumulative minutes to 10/25/50/100/200/300/400/500/600/650 yards.
- For the integration run, install Python Playwright with `python3 -m pip install playwright` and install Chromium on PATH or run `python3 -m playwright install chromium`. Run `python3 tests/browser.py`. It serves temporary root and project-path copies on loopback, switches offline, exercises touch input, imports a backup, checks slot isolation and purchases, times a perfect keyboard swing and checks the ending after reload.
- For development only, run `node tests/dev.mjs 650 > test-save.json`. Import in a separate browser profile. It **replaces all slots** with a new save, a funded shop test and a fully upgraded final shot. Try 649 or 651 for near misses. The generator lives outside the published directory.
- Before release, test installation, safe areas, backgrounding, audio and touch on physical iPhones and check for failed network requests on each live host.

## Balance estimates

| Strategy | Swings | Golf earnings | Purchases | Hours |
|---|---:|---:|---:|---:|
| Casual | 5,747 | $44,611,221 | 719 | 9.96 |
| Average | 5,078 | $44,599,534 | 719 | 8.48 |
| Highly skilled | 4,608 | $44,593,776 | 719 | 7.43 |
| Earnings first | 4,322 | $45,723,369 | 724 | 7.25 |
| Power first | 7,733 | $45,307,824 | 694 | 12.64 |
| Always fast-forward | 5,078 | $44,599,534 | 719 | 6.11 |

The average run reaches the ten milestones at 5, 21, 32, 58, 122, 204, 285, 369, 462 and 509 minutes. The 100-yard mark is slightly early. Power-first exceeds ten hours because it delays per-yard raises.

These are single seeded simulations, not measured human playtimes. Casual, average and expert profiles start at 19%, 42% and 78% perfect with 23%, 9% and 2% bad respectively. Zone upgrades change the probabilities. Preparation takes 1.6, 1.2 or 0.85 seconds in the model. The simulation adds the actual windup and trajectory durations, 0.85 seconds for reset, two seconds per purchase and 12 seconds for the opening. It buys the cheapest unlocked level when affordable. Prioritized branches get a fourfold preference in selection only. Neither the selection policy nor these assumed interaction times restrict gameplay.

## Deploy

Keep development in [misrodjimenez2004-dotcom/hole-in-one](https://github.com/misrodjimenez2004-dotcom/hole-in-one). Open feature branches against main.

**GitHub Pages** — In Settings → Pages choose GitHub Actions as the source. Merge to main or run Test and publish golf on main. The workflow tests and publishes dist/ at https://misrodjimenez2004-dotcom.github.io/hole-in-one/. Pull requests run checks without publishing.

**Cloudflare Workers** — The existing Worker is `hole-in-one`. The connected build runs at the repository root with `npm run build` followed by `npx wrangler deploy`. Wrangler serves static assets from `dist/` at the Worker root, including the service worker at `/sw.js`. The deployment needs Cloudflare's existing build credentials. Never put tokens in the repository.

To reproduce the build before publishing, run the following from the repository root.

```sh
npm ci
npm run build
npx wrangler deploy --dry-run
npx wrangler dev --local
```

Open the localhost address printed by Wrangler. A dry run validates packaging without uploading or deploying. After merging, check the Workers build log for the merged revision and open the existing workers.dev address in Safari. Saves are local to the exact browser origin.

For **Cloudflare Pages** compatibility, the same static output can also be served using build command `npm run build` and output directory `dist`. The existing deployment uses Workers.

Keep paths relative, add new offline assets to public/sw.js and retain save migrations when changing the schema.
