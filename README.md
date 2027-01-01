# atdao.org

The home of Ascension Technologies and its public projects. GitHub Pages serves this repository as it is, from `main`.

## Change the site
- `src/projects.json`: the public projects. Adding one updates the home page, structured data, `llms.txt` and footers.
- `src/targets.json`: the one search each page aims for, with its title and description.
- `src/links.json`: music, Vitality and social links on `/links/`.
- `connectome/sites.json`: built list of every site with its current headline, for the other sites to read. They show it with a copy of `src/link.js`, which explains itself at the top. Changing the shape of the list breaks those copies.
- `src/reach.json`: how far each project reaches (now, national, global). Change a stage and rebuild to widen it. `REACH=global python3 scripts/build.py --preview DIR` tries one without changing the site.
- `src/chakras.json`: the facts on `/chakras/`. The build draws the seven lotus SVGs; `node scripts/chart.js` redraws the JPG chart.
- `scripts/build.py`: page wording and layout. Run `python3 scripts/build.py`, then `python3 tests/test_site.py`, and commit the result.
- `assets/field.js`: the moving 3D figure. It has room for seven projects, one per chakra, so an eighth needs a design choice first.

Don't edit `index.html`, `connectome/index.html`, `contribute/index.html`, `about/index.html`, `links/index.html`, `llms.txt`, `llms-full.txt`, `robots.txt` or `sitemap.xml` by hand. The next build replaces them.

## Search
Every page has one main search, a canonical link, a matching visible FAQ and schema.org data. AI assistants get `llms.txt` and `llms-full.txt`. After each deploy, the workflow tells IndexNow (Bing, Yandex and others) which pages changed.

## Vitality
[vitality.atdao.org](https://vitality.atdao.org/) is the sister site: the philosophy beneath the seven projects. It has its own repository, `AvielCarlos/vitality`. `vital.atdao.org` (repository `AvielCarlos/vital`) is a short address that opens it. The home page section, footer, About page and `llms.txt` link to it through `VITALITY` in `scripts/build.py`. It sits beneath the spine, not on it, so there are still seven projects.

## Updates from the other sites
`.github/workflows/site-watch.yml` runs `scripts/watch_sites.py` four times a day. It keeps what it last saw in `src/sites.json`; don't edit that by hand. The top of the script lists what it may publish by itself. New pages on a site with `"news"` in `src/projects.json` (the part of its address that counts) show on `/connectome/` and in `connectome/sites.json` for 30 days. It also checks that each site links back, and publishes again if the live site differs from this repository (`scripts/check_live.py`). Anything else becomes a GitHub issue assigned to the owner.

`.github/workflows/top-websites.yml` keeps `/top-websites/` up to date. `scripts/top_websites.py` writes `src/top-websites.json`; don't edit that by hand. With the repository secrets `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD`, and `"live": true` in `src/top-words.json`, it ranks by Google searches, paid once for each new month; `src/top-words.json` holds what people type for each website. Otherwise it ranks by Wikipedia look-ups, for free, every two weeks. The words on the pages follow the source. To try it without publishing, run the workflow by hand with a few country codes. What can be ranked is in `src/top-catalog.json`, and which websites belong to each level is in `src/top-topics.json`. A level's leaderboard and the three logos around its lotus appear once the level is ready in `src/levels.json`. Logos are in `assets/logos`, named by Wikidata id. Emblems protected by law, such as the Red Cross, never get one.

## Counting visits
`assets/count.js` counts time, return days, depth, touches and one optional question, "Did this help you, or help you help someone?". It is off while `"to"` in `src/measure.json` is empty. With the address of our own counter there, a build adds it to every page and the privacy page changes to match. The counter, how to switch it on and how to read its totals are in `count/README.md`. `scripts/visits.py` turns the totals into each page's measures.
