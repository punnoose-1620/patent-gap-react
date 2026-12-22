# Patent Gap AI — Frontend

The web app for **Patent Gap AI**. Patent attorneys use it to monitor patents and find products and patents that may infringe them. They can review the similarity findings claim by claim and export reports.

Built with **React 19**, **Vite 7**, **Tailwind CSS 4**, **Redux Toolkit** and **React Router 7**.

---

## Requirements

| Tool | Version |
|---|---|
| Node.js | 20.19 or newer (tested with 22.x) |
| npm | 10 or newer |
| Browser | A current Chrome, Edge, Firefox or Safari |

The package versions are listed in `requirements.txt` and `package.json`.

---

## Getting started

```bash
# 1. Install the packages
npm install

# 2. Start the development server (http://localhost:5173)
npm run dev

# 3. Build for production (output goes to dist/)
npm run build

# 4. Preview the production build locally
npm run preview

# 5. Check the code
npm run lint
```

---

## Configuration

### Backend address

The API address is set in `src/api/axiosConfig.js`:

```js
baseURL: 'https://backend.patentgap.ai/api',
```

Other addresses (dev server, local network) are already there as comments. Swap the comment to switch.

Every request sends the signed-in user's id in the `X-User-ID` header. `axiosConfig.js` adds it automatically.

### Environment variables (optional)

Create a `.env` file in the project root if you need these:

| Variable | Used for |
|---|---|
| `VITE_BUG_REPORT_URL` | Link behind **Report a bug** in the menu |
| `VITE_API_BASE_URL` | Ready for use. The line in `axiosConfig.js` that reads it is commented out |

### Dev proxy

`vite.config.js` forwards `/api` to `https://patent-gap-backend.onrender.com` while running `npm run dev`.

---

## Pages

| Route | Page |
|---|---|
| `/` | Landing page (hero carousel, how it works, testimonials) |
| `/login`, `/register`, `/forgot` | Sign in, three-step registration, password reset |
| `/request-demo`, `/contact` | Demo request and contact forms |
| `/dashboard` | Patent monitoring dashboard (signed-in users) |
| `/patent-detail?id=<case_id>` | Patent detail page (signed-in users) |
| `/profile` | Profile and security settings (signed-in users) |

### Dashboard
- Totals: active scans, patents analysed, high-similarity matches, cleared patents.
- Folders: in the left menu and as tabs. You can create, rename, delete and share them.
- A patent list where each card has a coloured left edge:
  - **red**: high similarity (90% and up)
  - **gold**: medium similarity (70% and up)
  - **blue-grey**: low similarity
  - **navy**: analysis running
  - **grey**: no findings yet
- **Portfolio analysis**: starts the analysis for every patent in the open folder (see below).
- Patent fetch progress, error ids, export, and adding a patent.

### Patent detail page
Tabs:
- **Overview**: context, case information, highest matches, related IDs and search limitations.
- **Claims**: original and market-language claims, grouped by type.
- **Potential matches**: product and patent matches. Clicking one opens the infringement popup.
- **Claim matrix**:
  - Product matrix and Feature matrix, built from `feature_matrix`.
  - Patent matrix.
- **Documents**.

When an analysis is running, a loader shows next to the buttons.

### Infringement popup
Shows the product or patent record, the overlap score and a side-by-side claim chart, and lets you export a report.

---

## Portfolio analysis

The **Portfolio analysis** button on the dashboard starts the analysis for every patent in the open folder.

```
POST /api/portfolio-analysis/<folder_id>      # a real folder (its _id)
POST /api/portfolio-analysis/unsorted         # patents that are in no folder
```

- The backend starts the same live analysis as **Run analysis** on the patent page (`POST /api/similarity-analysis-live/<case_id>`) for each patent. These analyses run in the background.
- The dashboard shows a loader while the request is sent. Afterwards it shows how many patents were started or skipped, and any errors, with a list of reasons.
- Each patent then shows **Analysis running** until it is done. The dashboard checks for updates every 15 seconds.

Code:
- `src/utils/portfolioAnalysis.js`
- `src/components/dashboard/PortfolioAnalysis.jsx`
- `patentApi.startPortfolioAnalysis` in `src/api/patentApi.js`

---

## Claim matrix and feature matrix

When a patent has product matches, the page calls `GET /api/infringement-chart/<case_id>` after it loads (5 minute timeout). It then loads the case again so `caseData.feature_matrix` is available.

- **Product matrix**:
  - one row per claim, using its documented claim
  - one column per product
  - each cell shows the average % of that claim's features
  - hovering a claim shows every feature and its result per product
- **Feature matrix**: every feature of every claim, with ✓ or ✗ and the % for each product.
- A feature result is shown only if the feature is in that claim's `features` list in `caseData.claims`.
- Every block with a % gets its colour from the %:
  - **red**: below 45%
  - **orange**: 45% to 75%
  - **green**: above 75%
  - The colour is set by `pctTone` in `ClaimsMatrix.jsx`, and the colours are in `app.css`.
- If the chart API fails or times out, both tabs show a message instead of the matrix.

Code: `src/components/dashboard/ClaimsMatrix.jsx`

---

## Project structure

```
public/                 Logos and images (logo-white.png has a transparent background)
src/
  api/                  axios setup and API calls (authApi.js, patentApi.js)
  components/
    dashboard/          Dashboard and patent page parts (cards, matrix, popup, portfolio analysis)
    landing/            Landing page sections
    layout/             Menu, folder list, navbar, footer, hero
  hooks/                useAuth, useFolders, usePatents, useStore, useUI, useUser
  pages/
    auth/               Login, register, forgot password
    dashboard/          Dashboard, patent detail, profile
    public/             Home, contact, request demo, testimonials
  store/                Redux store and slices (auth, patent, ui, user)
  styles/
    theme.css           Colour and font tokens (each token is also a Tailwind class)
    app.css             Dashboard and patent page styles
    modals.css          Popups
    public.css          Landing and public pages
    navy.css            Navy rail design (loaded last, so it wins)
  utils/                Analysis status helpers, portfolio analysis
  index.css             Loads Tailwind and the style files
```

---

## Design

- **Colours:**
  - ink `#0f1f3a`, navy `#16305c`, gold `#a87a25`
  - danger `#8c2b35`, ok `#1f5e46`
  - menu `#0c1a30`
  - All tokens are in `src/styles/theme.css`.
- **Fonts:** Cormorant Garamond for titles, Public Sans for text.
- **Wording:** the interface says **similarity**, never "risk".
- **Screen sizes:** works from 320 px phones to 2560 px screens.
  - On phones the menu opens from ☰ and long lists turn into cards.

---

## Main API endpoints used

| Method | Path | Used for |
|---|---|---|
| POST | `/login`, `/logout`, `/forgot-password`, `/create-attorney` | Sign in, sign out, password reset, register |
| GET | `/profile`, POST `/update-attorney`, `/update-password` | Profile |
| GET | `/my-cases`, `/all-cases`, `/cases/<id>`, `/stats` | Dashboard and patent data |
| POST | `/create-patent`, `/fetch-patent-from-uspto`, `/check-same-patent` | Adding patents |
| POST | `/update-patent`, DELETE `/cases/<id>` | Editing and deleting a case |
| POST | `/similarity-analysis-live/<case_id>` | Run analysis for one patent |
| POST | `/portfolio-analysis/<folder_id or unsorted>` | Run analysis for a whole folder |
| GET | `/infringement-chart/<case_id>` | Claim chart and feature matrix |
| GET | `/get-claims/<case_id>`, POST `/generate-patent-description/<case_id>` | Claims and description |
| GET | `/folders/list`, POST `/folders/create`, `/folders/rename/<id>`, `/folders/delete/<id>` | Folders |
| POST | `/folders/add-case/<id>`, `/folders/remove-case/<id>`, `/folders/add-viewer/<id>`, `/folders/add-editor/<id>` (and remove) | Folder content and sharing |
| GET | `/document/<id>` | Documents |

---

## Troubleshooting

- **Claim matrix shows "not available yet":** the infringement-chart API did not answer within 5 minutes, or did not save `feature_matrix`. Look for `Chart load skipped` in the browser console.
- **The 🟡 chart log shows twice in development:** React runs the page load twice in `npm run dev`. The live site runs it once.
- **Network tab is empty:** open the Network tab first, tick **Keep log**, then reload the page.
