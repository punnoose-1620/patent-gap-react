# Redesign parity backlog

Static comparison of the old app at `main` (`b765a58`) and the replacement at `new_design` (`d53181f`). The paths below refer to the merged app at the repository root unless noted otherwise. No app, browser, or UI tests were run. These gaps are recorded for later work, not fixed as part of the merge.

## Patent details and reports

- **Missing: inline PDF preview.** The old document modal revealed the iframe on load. The redesign leaves the iframe `hidden` after loading, so inline viewing and its zoom/rotate controls are ineffective. Download and opening the PDF separately remain available. See [`DocumentModal.jsx`](src/components/dashboard/DocumentModal.jsx).
- **Missing on small screens: structured claim editing and labels.** The only Edit claims control for paired original/market-language claims is inside a header hidden on small screens. That header also holds the labels; the stacked layout does not replace them. Desktop editing and flat-list editing remain. See [`ClaimsEditor.jsx`](src/components/dashboard/ClaimsEditor.jsx).
- **Partial: product claim coverage on legacy or incomplete data.** The old matrix rendered claim-level `similar_claims` scores, including market-language coverage and original-wording matches. The redesign renders feature-derived rows and averages instead. Without `feature_matrix` the product matrix shows an unavailable message, and partial feature data can omit products or claims. The unused claim-level renderer remains available in the source commit `d53181f` for reference. See [`ClaimsMatrix.jsx`](src/components/dashboard/ClaimsMatrix.jsx).
- **Partial: excluding a product may leave it visible in coverage.** The old matrix took columns from current infringements. The redesign removes the product from `infringements` but can recreate its column from stale `feature_matrix` rows. Both product matrix views can be affected. See [`PatentDetailPage.jsx`](src/pages/dashboard/PatentDetailPage.jsx) and [`ClaimsMatrix.jsx`](src/components/dashboard/ClaimsMatrix.jsx).
- **Partial: stored matrices are blocked by chart refresh.** The old detail page returned when stored rows sufficed. The redesign still requests the chart and hides the entire matrix, including the Patent tab, behind a loading state during refresh. Its chart request now allows up to five minutes instead of 60 seconds. See [`PatentDetailPage.jsx`](src/pages/dashboard/PatentDetailPage.jsx) and [`patentApi.js`](src/api/patentApi.js).

## Dashboard and folders

- **Hidden: one-click filter reset.** The View All control cleared search and status in the current folder. Its handler remains, but the redesign hides the button. The filters can still be cleared individually. See [`DashboardPage.jsx`](src/pages/dashboard/DashboardPage.jsx).
- **Missing: sticky dashboard toolbar.** Search, notifications, logout, and the narrow-screen sidebar opener scroll out of reach on long lists. Compare old `src/styles/patent-gap.css` with `.topnav` in [`app.css`](src/styles/app.css).
- **Potential narrow-screen regression: clipped notifications.** The panel is right-aligned to the bell while Home and Logout sit to its right. The declared widths can place the left side of the panel off-screen at phone widths. Confirm in a browser before closing this item. See [`NotificationBell.jsx`](src/components/dashboard/NotificationBell.jsx) and [`app.css`](src/styles/app.css).
- **Accessibility regression: icon-only logout.** When the new breakpoint hides the text, the logout button has no replacement accessible name. This affects widths such as 640px, where the old button had visible text. See [`DashboardPage.jsx`](src/pages/dashboard/DashboardPage.jsx) and `.tn-btn > span` in [`app.css`](src/styles/app.css).
- **Changed meaning: “Last finding” isn't a finding date.** The new column displays the case's update timestamp, falling back to its creation date, and can show a date for cases with no findings. The old card displayed this as case activity. See [`DashboardPage.jsx`](src/pages/dashboard/DashboardPage.jsx) and [`ProjectCard.jsx`](src/components/dashboard/ProjectCard.jsx).

## Public site and account navigation

- **Missing: dedicated Early Access entry points and beta details.** The landing menu now links to Platform instead of Early Access. The `#early-access` anchor still reaches the partner section, but the beta-status cards and dedicated Request Early Access CTA were removed. The `/forgot` page also lost its Early Access shortcut. Demo and contact paths are still present. See [`Navbar.jsx`](src/components/layout/Navbar.jsx), [`PartnerSection.jsx`](src/components/landing/PartnerSection.jsx), and [`ForgotPasswordPage.jsx`](src/pages/auth/ForgotPasswordPage.jsx).
- **Missing: two legacy landing deep links.** The redesign has no elements for `/#ai-infra` or `/#cta`. See [`HomePage.jsx`](src/pages/public/HomePage.jsx) and [`components/landing`](src/components/landing).
- **Partial: fewer direct links from sign-in.** Removing the shared navbar/footer removed site-section links, Contact Us and LinkedIn from sign-in. Home, registration, demo and support email are still available there. See [`LoginPage.jsx`](src/pages/auth/LoginPage.jsx).
- **Replaced: animated claim-analysis hero.** The old canvas demonstration is absent from the hero. The redesign has a paced document-to-report walkthrough under How it works, so the educational flow isn't entirely missing. See [`HeroSection.jsx`](src/components/layout/HeroSection.jsx) and [`PatentFlow.jsx`](src/components/landing/PatentFlow.jsx).

## Not parity losses

- The route set is unchanged. The source still wires sign-in, registration, profile editing, avatar changes, password changes, folder management, patent fetch/upload, per-case analysis/run/retry, and case and single-match PDF report exports. This is a source-level observation, not a runtime guarantee.
- The old Settings sidebar entry did not open a settings view, and its Monitoring, Findings, Reports and History entries were placeholders. Weekly monitoring was a read-only summary on both versions. Standalone About, Services and Testimonials pages and older dashboard/landing drafts were not part of the routed UI. The landing testimonial carousel is retained.
- Contact and demo forms already showed local confirmation without sending. Self-service reset already lacked a hook implementation and a completion route. Profile notification preferences, Delete Account, profile search/bell, and privacy links were already unwired. Some off-home landing links already failed to scroll after navigation. These are existing limitations, not removed features.
- **Redesign-only caveat:** the Portfolio Analysis confirmation can show the number of loaded rows, not the full folder count, before pagination finishes. See [`PortfolioAnalysis.jsx`](src/components/dashboard/PortfolioAnalysis.jsx).

## Build and environment

The redesign is now the root Vite app. The root package manifest, lockfile, ignore rules, ESLint config, Vite proxy, and Axios settings are unchanged. No environment files were edited or copied. Like the old app, the redesign defaults to the absolute production API URL; `VITE_API_BASE_URL` is commented out and `VITE_BUG_REPORT_URL` is still read.
