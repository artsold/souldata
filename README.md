# Souldatov: DJ site

One static page (`index.html`, `site.css`, `app.js`, no build step) built as a record bin you dig through:

- **The crate: records for sale.** Every record listed in the Discogs shop, filed by the styles of its release, one compartment per style behind a divider tab in its own colour; the more records in a style, the taller its tab. Pressing a divider flips to the next record; the front one carries its price and opens its listing. Scrolling fans the records in every compartment. The personal collection is not shown.
- **Mixes.** The back of a sleeve: side A the club nights and specials, side B the Neringa FM radio archive. Every row plays in the Mixcloud player at the foot of the page.
- **Events.** A card file from `data/posters.json`, each card opening its mix.

## Where the data comes from

`scripts/fetch-data.mjs` writes `data/site.json`, saves the covers in `data/img/` and keeps each listed release's styles in `data/releases.json`, so a nightly run only asks Discogs about records listed since the last one. Nothing needs installing: it runs on Node 18 or newer.

```bash
DISCOGS_TOKEN=xxxx node scripts/fetch-data.mjs   # needs your Discogs key
```

The GitHub Action in `.github/workflows/data.yml` runs it every 15 minutes and commits the result.

Discogs shows a shop only to requests with a key, and a key can't sit in a public page, so the shop comes only from `data/site.json`: a record listed, sold or repriced on Discogs shows on the site within about 15 to 20 minutes (GitHub sometimes starts scheduled runs late). To refresh at once, open the Actions tab and run "Refresh Discogs and Mixcloud data".

**The key:** a personal access token from discogs.com/settings/developers, saved as the repository secret `DISCOGS_TOKEN` (Settings, Secrets and variables, Actions). The schedule runs from the default branch (`gh-pages`, the branch GitHub Pages serves) and updates it. GitHub registers a schedule only when the workflow file is pushed to the default branch: after switching the default branch, push a change to `.github/workflows/data.yml`.

While `data/site.json` is missing, `app.js` asks the Mixcloud API for the mixes; the crate stays empty until the first run.

## What to edit

- `data/config.json`: the Discogs and Mixcloud usernames, the number of dividers, and any mixes posted on other accounts (Radio Plato, Neringa FM).
- `data/posters.json`: one entry per gig: `year`, `title`, `place`, `mix` (the Mixcloud key, e.g. `/souldatov/king-of-all-kings/`), `poster` (a path such as `posters/2019-34mag.jpg`) and an optional `link`.
- Every mix on the Mixcloud account appears in `#mixes` by itself; side B collects the Neringa FM radio shows.
- The booking address: replace `booking@souldatov.example` in `index.html` (it appears three times).

## Design

The design system is written down in `DESIGN.md`: kraft board, sleeve paper, ink and divider stock; the one-colour Haze cloud logo (dots of fog and the word on one line) and its icons in `logo/` (usage rules in `logo/README.md`); Bagel Fat One for the loud parts and Bricolage Grotesque for reading, both self-hosted in `fonts/` under the SIL Open Font License. Product facts are in `PRODUCT.md`.
