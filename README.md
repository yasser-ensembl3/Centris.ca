# Scraping Centris.ca

Real estate property scraping tools for centris.ca. Three approaches: an n8n workflow for automated detail extraction from property URLs, a debug/development Puppeteer script for condo search, and a stealth-optimized Puppeteer script for commercial property link collection with pagination.

## Scripts Overview

| Script | Purpose | Property Type | Output | Mode |
|--------|---------|---------------|--------|------|
| `Scraping centris.ca.json` | n8n workflow — fetch detail pages from URL list, extract full property data | Commercial (from Google Sheets input) | Google Sheets (upsert) | Scheduled (hourly) |
| `Scraping_centris.js` | Debug/dev script — search, filter, extract listing data with verbose logging | Condo (Montreal Rive-Nord) | JSON + HTML + screenshots | Manual (visible browser) |
| `centris_scraper.js` | Stealth scraper — search, filter, paginate, collect property links | Commercial Multi-Family (Saint-Leonard, Montreal-Nord) | Console output (URLs) | Manual (headless) |

---

## 1. n8n Workflow — Scraping centris.ca.json

Automated workflow that reads property URLs from a Google Sheet, fetches each page, extracts structured data via CSS selectors, and writes the results back.

### Workflow Chain

```
Schedule Trigger (hourly)
    → Get rows from Google Sheets (filter by Statut column)
    → Limit (max 20 items per run)
    → Loop Over Items
        → HTTP Request (fetch property page by URL)
        → HTML Extractor (CSS selectors)
        → Code (parse image URLs from JavaScript)
        → Append/Update row in Google Sheets
```

### Data Extracted

| Field | CSS Selector | Description |
|-------|-------------|-------------|
| Titre | `[data-id="PageTitle"]` | Property title |
| Address | `[itemprop="address"]` | Structured address |
| Price | `#BuyPrice` | Listed price |
| Caracteristiques | `.row.teaser > div[class*="col-"]` | Property features (array) |
| Details | `.carac-container` | Detailed specifications (array) |
| Evaluation financiere | `.financial-details-table table` | Municipal assessment values |
| Images | `script:contains('window.MosaicPhotoUrls')` | Photo URLs parsed from JS variable |

### Image Extraction

The Code node extracts photo URLs from the JavaScript variable `window.MosaicPhotoUrls` embedded in the page:
```javascript
const match = imageScript.match(/window\.MosaicPhotoUrls\s*=\s*(\[.*?\]);/);
imageUrls = JSON.parse(match[1]);
```

### Google Sheets Columns

Links, Titre, Addresse, Prix, Details, Evaluation municipale, Images, Statut

The workflow uses `appendOrUpdate` mode with `Links` as the matching column (upsert logic). Sets `Statut = "OK"` after processing.

### Credentials

- Google Sheets OAuth2 (yasser@ensembl3.xyz)
- Notion API (disabled node — was used for writing to Notion database)

---

## 2. Scraping_centris.js — Debug/Development Script

Visual Puppeteer script with comprehensive logging. Opens a visible browser window, searches for condos in Montreal Rive-Nord, and extracts listing data with screenshots at every step.

### What It Does

1. Launch browser (visible, 1400x900 viewport, slowMo: 250ms)
2. Navigate to `centris.ca/fr/`
3. Search for location: "Montreal Rive-Nord" via `.select2-search__field`
4. Open filters → select property type: **Condo** (`#PropertyType-SellCondo-input`)
5. Click search, wait for results
6. Extract property data from `.property-thumbnail-item` elements
7. Save HTML + JSON + 11 screenshots

### Data Extracted Per Property

- Price (`.price span`)
- Address (`.address`)
- Category (`.category`)
- MLS number (`[id^="MlsNumberNoStealth"] p`)
- Bedrooms (`.features .cac`)
- Bathrooms (`.features .sdb`)
- Detail link (`.a-more-detail` href)

### Output Files

- `centris_results_[timestamp].html` — full page HTML
- `centris_properties_[timestamp].json` — structured property data
- `screenshot_[step]_[timestamp].png` — 11 screenshots during execution

### n8n Compatibility

Exports `runForN8n()` function that returns first 10 properties in n8n-compatible format.

```bash
# Standalone
node Scraping_centris.js

# Or import in n8n via require
```

---

## 3. centris_scraper.js — Stealth Production Script

Headless Puppeteer script optimized for anti-detection. Searches for commercial multi-family properties in specific Montreal areas with full pagination support.

### What It Does

1. Launch headless browser with anti-detection
2. Navigate to `centris.ca/fr/propriete-commerciale~a-vendre`
3. Accept cookie consent (`#didomi-notice-agree-button`)
4. Search for locations: "Montreal (Saint-Leonard)" + "Montreal (Montreal-Nord)"
5. Open filters → select property type: **Multi-Family** (`#MultiFamily-input`)
6. Click search, wait for results
7. **Paginate** through all result pages (`li.next a`)
8. Collect all property detail links (`a.a-more-detail`)
9. Output deduplicated URLs to console

### Anti-Detection Features

**Human-like behavior functions:**
- `randomDelay(min, max)` — random waits between actions
- `humanScroll(page)` — variable speed/distance scrolling
- `humanMouseMovement(page)` — random mouse movements with steps
- `humanClick(page, selector)` — natural click with position variance
- `humanType(page, selector, text)` — typing with delays and occasional typos + backspace
- `readingPause()` — simulates human reading time (1.5-4s)
- `exploratoryScroll(page)` — multi-step scrolling with pauses
- `occasionalScroll(page)` — random scrolls during navigation

**Browser fingerprint spoofing:**
- `navigator.webdriver` removed
- Chrome runtime simulated
- French User-Agent + language headers (`fr-FR`)
- Puppeteer flags: `--disable-blink-features=AutomationControlled`

### Pagination

Follows `li.next a` button across all result pages. Stops when no active "next" button is found. Extra delay every 3 pages to avoid rate limiting.

### Output

URLs printed to console (one per line). Returns `{ links: [], totalPages: n }`.

```bash
node centris_scraper.js
```

---

## Setup

### Prerequisites

- Node.js 18+
- Puppeteer (`npm install puppeteer`)
- n8n (for the workflow)

### Installation

```bash
npm init -y
npm install puppeteer
```

For the n8n workflow:
1. Import `Scraping centris.ca.json` into n8n
2. Configure Google Sheets OAuth2 credentials
3. Create a Google Sheet with columns: Links, Titre, Addresse, Prix, Details, Evaluation municipale, Images, Statut
4. Add property URLs to the Links column
5. Activate the workflow

### Credentials Required

| Service | Type | Used By |
|---------|------|---------|
| Google Sheets | OAuth2 (n8n credential) | n8n workflow |
| Notion | API token (n8n credential) | n8n workflow (disabled) |
| Centris.ca | None (anonymous scraping) | All scripts |

## Tech Stack

| Component | Technology |
|-----------|------------|
| Workflow | n8n (schedule trigger, HTTP request, HTML extract, Google Sheets) |
| Scraping | Puppeteer (headless Chrome) |
| Runtime | Node.js |
| Storage | Google Sheets API (OAuth2) |
| Target | centris.ca |
