# Souldatov: DJ site

One static page (`index.html`, `site.css`, `app.js`, no build step) built as a record bin you dig through:

- **The crate.** One compartment per style, each behind a divider tab in its own colour; the more records or mixes in a style, the taller its tab. Pressing a divider flips to the next record behind it, and scrolling fans the records in every compartment. While the Discogs collection is private, the styles come from the mixes' Mixcloud tags.
- **Mixes.** The back of a sleeve: side A the club nights and specials, side B the Neringa FM radio archive. Every row plays in the Mixcloud player at the foot of the page.
- **Shop.** The newest Discogs listings with price stickers; each opens its listing.
- **Events.** A card file from `data/posters.json`, each card opening its mix.

## Where the data comes from

`scripts/fetch-data.mjs` writes `data/site.json` and saves the covers in `data/img/`. Nothing needs installing: it runs on Node 18 or newer.

```bash
node scripts/fetch-data.mjs                  # public data only
DISCOGS_TOKEN=xxxx node scripts/fetch-data.mjs   # faster, and can read a private collection
```

The GitHub Action in `.github/workflows/data.yml` runs it every night and commits the result. To start it by hand, open the Actions tab and run "Refresh Discogs and Mixcloud data". If you want the token, add it as a repository secret named `DISCOGS_TOKEN` (create one at discogs.com/settings/developers).

While `data/site.json` is missing, `app.js` asks the Discogs and Mixcloud APIs straight from the browser. That works, but it is slower, and Discogs only allows 25 requests a minute without a token.

## What to edit

- `data/config.json`: the Discogs and Mixcloud usernames, the number of tags and shop items, and any mixes posted on other accounts (Radio Plato, Neringa FM).
- `data/posters.json`: one entry per gig: `year`, `title`, `place`, `mix` (the Mixcloud key, e.g. `/souldatov/king-of-all-kings/`), `poster` (a path such as `posters/2019-34mag.jpg`) and an optional `link`.
- Every mix on the Mixcloud account appears in `#mixes` by itself; side B collects the Neringa FM radio shows.
- The booking address: replace `booking@souldatov.example` in `index.html` (it appears three times).

## Design

The design system is written down in `DESIGN.md` (kraft board, sleeve paper, ink, divider stock; Bricolage Grotesque, self-hosted in `fonts/` under the SIL Open Font License). Product facts are in `PRODUCT.md`.
