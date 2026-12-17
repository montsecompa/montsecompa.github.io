# Montserrat Compa Ferrer: personal academic website

Live at **https://montsecompa.github.io**, in English (site root), Spanish (`/es/`) and Catalan (`/ca/`). The language switch in the header opens the same page in the other language, and the site remembers the visitor's choice.

It is a static site with no framework, hosted on GitHub Pages.

| File | What it holds |
|---|---|
| `data.js` | All lists: publications, projects, grants, students, talks, research themes and the headline numbers. Text written as `{en:…, es:…, ca:…}` is shown in the page's language. |
| `build.py` | All page text in the three languages (About, Career, Outreach…). Running it writes the 30 HTML pages and the network data. |
| `site.js` | Draws the lists and holds the short interface labels in each language. |
| `style.css` | Styling. |
| `network.py` | Builds the co-author network (`network.js`) from the publications in `data.js`. `build.py` runs it, so the Network page updates whenever a paper is added. Needs `pip install networkx`. |
| `netpage.js` | Draws the Network page. |
| `assets/sea.svg` | The home-page illustration (labels are filled in per language). |

## Update it

**A new publication, project, talk, grant or student:** add a row to the matching array in `data.js`, run `python3 build.py`, and commit. Publication and talk titles stay in the language they were published in, so they are written once.

| What | Array |
|---|---|
| Publications | `PUBS` (year, theme, title, authors, journal, DOI, role `f`/`l`) |
| Projects and budgets | `FUND` (years, name, funder and PI, led by me true/false, budget) |
| Fellowships and grants | `GRANTS` |
| Students | `STUDENTS` |
| Conference presentations | `TALKS` (year, title, venue, format, `i` international / `n` national) |
| Home-page numbers | `FACTS` |

**Page text (biography, career timeline, education, contact…):** edit it in `build.py` for each language, then run `python3 build.py` and commit everything. Also rerun it after changing `data.js`, `site.js` or `style.css`, so visitors' browsers pick up the new files straight away.

## Children's book page: `conte-microplastics/`

Live at **https://montsecompa.github.io/conte-microplastics/**, a standalone page (in Catalan) for the book *Na Marina, en Toni i el misteri del confeti de la mar*. It does not use `build.py`; edit `conte-microplastics/index.html` directly.

| File | What it holds |
|---|---|
| `index.html` | The whole page: text, styles and scripts |
| `Na-Marina-en-Toni-i-el-misteri-del-confeti-de-la-mar.pdf` | The downloadable book (web-compressed, printer marks trimmed). Replace it with the final version under the same name |
| `pagines/pagina-01.jpg` … `pagina-28.jpg` | Page images for the in-page reader |
| `escenes/` | Illustration crops used in the science cards |

**Counters.** Visits and downloads are counted with the free [Abacus](https://abacus.jasoncameron.dev) service (namespace `montsecompa-conte-microplastics`, keys `visites` and `descarregues`). A visit is counted once per browser session; a download is counted on each click of a download link. To check the numbers directly: `https://abacus.jasoncameron.dev/get/montsecompa-conte-microplastics/visites`. Counters expire if nobody visits for 6 months.
