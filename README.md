# Souldatov: DJ site

One static page (`index.html`) with:

- **Records:** a 3D tag cloud of the styles in the Discogs collection, sized by how many records carry each style. A click shows six records of that style.
- **Mixes:** four Mixcloud mixes. The pinned chapters change the cover as you scroll, and the play links open the Mixcloud player at the foot of the page.
- **Shop:** the newest Discogs listings. Each one links to its listing on Discogs.
- **Gigs and posters:** a list from `data/posters.json`. The frame shows the poster of the gig you hover, or its mix cover when there is no poster yet.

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
- The four mixes in `#mixes` are written in `index.html`. Change the `data-mix` keys and the titles there.
- The booking address: replace `booking@souldatov.example` in `index.html` (it appears three times).

## Design

The page is built on the design kit in `assets/` (tokens, layout, motion and the two scroll moments): the `limewash-ochre` palette, Schibsted Grotesk, the `film` hero with a wall of covers that moves in parallax as you scroll. The page's own CSS is in `site.css`.
