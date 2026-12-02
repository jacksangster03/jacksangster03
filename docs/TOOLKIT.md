# Toolkit sync

The README toolkit (67 skills in 9 groups) is not edited here. The portfolio is the single source:
`site/src/data/toolkit.ts` in [jacksangster03.github.io](https://github.com/jacksangster03/jacksangster03.github.io),
published on every deploy at <https://jacksangster03.github.io/toolkit.json>. Each tool has a stable `id`, which
is also the badge file name (`assets/badges/<id>-light.svg`, `-dark.svg`).

## Change a skill

1. Edit `site/src/data/toolkit.ts` on the portfolio (and the Spanish label in `site/src/i18n/es/profile.ts`;
   its build fails if a Spanish label or expansion is missing).
2. Deploy the portfolio.
3. Here, regenerate and commit:

   ```sh
   node scripts/toolkit.mjs sync     # data/toolkit.json, logo files, badges and README.md
   node scripts/toolkit.mjs check    # must pass
   ```

To sync before the portfolio is deployed, export locally and pass the file instead of the URL:

```sh
node site/scripts/export-toolkit.mjs /tmp/tk/toolkit.json && cp site/public/logos/* /tmp/tk/logos/
node scripts/toolkit.mjs sync /tmp/tk/toolkit.json
```

## Safeguards

- `check` fails if `data/toolkit.json` differs from the published toolkit, if the README table has a different
  group, badge, order or project link, or if a badge file is missing or out of date.
- The daily "Refresh profile data" workflow runs `check` as its last step, after the data refresh is committed, so
  drift shows as a failed run rather than going unnoticed.

## Logos and abbreviations

- Brand logos come from simple-icons (`data/simple-icons.json`). Excel, Power BI, Tableau, Oracle Database and
  MySQL stay text only: their owners' terms need a licence, or an unmodified logo linked to the vendor, for this
  use. Matplotlib uses the icon shipped in the matplotlib package, under its licence
  (`assets/logos/LICENSE-matplotlib.txt`).
- Badge widths use measured glyph widths (`data/glyph-widths.json`) and the label is centred, so padding stays
  even on every system.
- Abbreviations (DCF, MILP, RAG, ETL, OLAP, CI/CD, NLP) carry their expansion in the badge alt text and tooltip,
  and in the key under the table.
