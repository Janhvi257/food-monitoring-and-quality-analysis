# Food Price Monitor – Project Website

Interactive website for the DSV project **Food Price Monitoring and Data Quality Analysis**.
It presents how grocery prices from three sources were cleaned, and what the cleaned data shows.

**Author:** Janhavi P · USN ENG24CT0050 · B.Tech CST, Dayananda Sagar University

## What the site shows
| Section | What you can do |
|---|---|
| Price board | October 2026 price of 10 items, year-on-year change and a 95-week sparkline; click a tile to explore it |
| Raw vs Cleaned | Switch between real messy rows from the 3 sources and their cleaned version |
| Pipeline | The 5 stages and the median-ratio outlier rule |
| Data quality | Before vs after scorecard for each source |
| Trends explorer | Weekly price per item, with each source's line; hover for exact values |
| Seasonality | Month-by-month price index (100 = yearly average) |
| Cities | Each city vs the 5-city average for the chosen item |
| Food basket | Monthly cost for a family of four in each city |

## Folder structure
```
food-price-monitor-website/
├── index.html                  # page layout and text
├── css/style.css               # design: colours, fonts, layout (light + dark theme)
├── js/app.js                   # all charts and interactions (plain JavaScript + SVG)
├── data/site_data.js           # chart data exported from the cleaned dataset
└── scripts/export_site_data.py # Python script that rebuilds data/site_data.js
```

## Run it
- **Locally:** double-click `index.html` (works offline, no server needed).
- **In VS Code:** open the folder, right-click `index.html` → *Reveal in File Explorer* → double-click it.

## Publish it free with GitHub Pages
1. Upload this folder to a GitHub repository (all files at the top level of the repo).
2. On GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**.
3. Choose **Branch: main** and **/(root)**, then **Save**.
4. After about a minute the site is live at `https://<your-username>.github.io/<repository-name>/`.

## Update the data
If the notebook is re-run, rebuild the chart data:
```
python scripts/export_site_data.py ../food_price_project
```

## Tech
HTML, CSS and plain JavaScript (SVG charts, no libraries) · data prepared with Python and pandas.
The price data is simulated to mimic Indian retail prices; the same pipeline runs on real data from data.gov.in or AGMARKNET.
