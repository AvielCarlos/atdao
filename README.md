# atdao.org

The home of Ascension Technologies and its public projects. GitHub Pages serves this repository as it is, from `main`.

## Change the site
- `src/projects.json`: the public projects. Adding one updates the home page, structured data, `llms.txt` and footers.
- `src/targets.json`: the one search each page aims for, with its title and description.
- `src/links.json`: music, Vitality Village and social links on `/links/`.
- `scripts/build.py`: page wording and layout. Run `python3 scripts/build.py`, then `python3 tests/test_site.py`, and commit the result.
- `assets/field.js`: the moving 3D figure. Seven projects sit on the seven chakras, in order. Vitality Village has `"view": "ground"` and stands on the Flower of Life beneath them, so a ninth needs a design choice first.

Don't edit `index.html`, `connectome/index.html`, `contribute/index.html`, `about/index.html`, `links/index.html`, `llms.txt`, `llms-full.txt`, `robots.txt` or `sitemap.xml` by hand. The next build replaces them.

## Search
Every page has one main search, a canonical link, a matching visible FAQ and schema.org data. AI assistants get `llms.txt` and `llms-full.txt`. After each deploy, the workflow tells IndexNow (Bing, Yandex and others) which pages changed.
