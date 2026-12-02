# Souldatov: DJ site

One static page (`index.html`, `site.css`, `app.js`, no build step) built as a record bin you dig through:

- **The crate: records for sale.** Every record listed in the Discogs shop, filed by the styles of its release, one compartment per style behind a divider tab in its own colour; the more records in a style, the taller its tab. Pressing a divider flips to the next record; the front one carries its price and opens its listing. Scrolling fans the records in every compartment. The personal collection is not shown.
- **Mixes.** The back of a sleeve: side A the club nights and specials, side B the Neringa FM radio archive. Every row plays in the Mixcloud player at the foot of the page.
- **Events.** A card file from `data/posters.json`, each card opening its mix.

## Where the data comes from

`scripts/fetch-data.mjs` writes `data/site.json`, saves the covers in `data/img/` and keeps each listed release's styles in `data/releases.json`, so a nightly run only asks Discogs about records listed since the last one. Nothing needs installing: it runs on Node 18 or newer.

```bash
node scripts/fetch-data.mjs                  # the shop through the Worker
DISCOGS_TOKEN=xxxx node scripts/fetch-data.mjs   # straight to Discogs with your own key instead of the Worker
```

The GitHub Action in `.github/workflows/data.yml` runs it every 15 minutes and commits the result. To start it by hand, open the Actions tab and run "Refresh Discogs and Mixcloud data". If you want the token, add it as a repository secret named `DISCOGS_TOKEN` (create one at discogs.com/settings/developers).

The page draws the crate from `data/site.json` at once, then asks for the shop as it is now and redraws it if anything changed: a record listed, sold or repriced on Discogs shows on the next visit (within two minutes). Discogs shows a shop only to requests with a key, and a key can't sit in a public page, so the page asks a small Cloudflare Worker that holds it: `worker/discogs.js`, deployed as `souldatov-discogs` at `https://souldatov-discogs.artiom-soldatov.workers.dev`. It answers only for this shop, only with what a buyer sees on Discogs, and keeps answers for two minutes. Styles come from the snapshot and `data/releases.json`; only a release neither knows is looked up (at most six per visit), and its cover loads from Discogs until the nightly run saves it. If the Worker doesn't answer, the snapshot stays.

**The key:** create a personal access token at discogs.com/settings/developers, then in the Cloudflare dashboard open Workers & Pages, `souldatov-discogs`, Settings, Variables and Secrets, and add a **Secret** named `DISCOGS_TOKEN`. The nightly script uses the same Worker when the repository has no `DISCOGS_TOKEN` secret of its own.

While `data/site.json` is missing, `app.js` asks the Discogs and Mixcloud APIs for everything. That works, but it is slower, and Discogs only allows 25 requests a minute without a token.

## What to edit

- `data/config.json`: the Discogs and Mixcloud usernames, the number of dividers, and any mixes posted on other accounts (Radio Plato, Neringa FM).
- `data/posters.json`: one entry per gig: `year`, `title`, `place`, `mix` (the Mixcloud key, e.g. `/souldatov/king-of-all-kings/`), `poster` (a path such as `posters/2019-34mag.jpg`) and an optional `link`.
- Every mix on the Mixcloud account appears in `#mixes` by itself; side B collects the Neringa FM radio shows.
- The booking address: replace `booking@souldatov.example` in `index.html` (it appears three times).

## Design

The design system is written down in `DESIGN.md`: kraft board, sleeve paper, ink and divider stock; the one-colour Haze cloud logo (dots of fog and the word on one line) and its icons in `logo/` (usage rules in `logo/README.md`); Bagel Fat One for the loud parts and Bricolage Grotesque for reading, both self-hosted in `fonts/` under the SIL Open Font License. Product facts are in `PRODUCT.md`.
