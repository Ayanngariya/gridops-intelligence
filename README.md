# GridOps Intelligence

An independent manufacturing IT prototype that checks whether records agree across sales, production, shipping, and billing systems. It also includes a separate inventory risk simulator.

## The problem

A manufacturer can record a single order in several systems. For example, a sales order requests 120 connectors, production completes 120, the warehouse ships 120, but the invoice records only 12. Finding and investigating mismatched records can help teams improve data quality and process visibility.

## Demo

Open `index.html` through a local static HTTP server or host the repository on GitHub Pages. The primary workflow is the **Order Integrity Lab**; the secondary **Inventory Simulator** models component shortages under demand and supply disruptions.

### Order Integrity Lab

- Reconciles eight fictional orders across four sample datasets by sales order ID.
- Flags product-code discrepancies, shipment confirmation gaps, potential duplicate invoices, and invoice quantity mismatches.
- Displays the underlying records side by side and identifies an appropriate team to review each discrepancy.
- Simulates human-verified corrections and reruns the checks.
- Exports the current review results as CSV.

### Inventory Simulator

- Projects daily inventory balances over a 14-day window.
- Models demand changes, supplier delays, and receipt expediting.
- Calculates unfilled demand, projected fill rate, and illustrative order value at risk.

## Architecture

```mermaid
flowchart LR
  A[Sales / ERP records] --> E[Reconciliation engine]
  B[Factory / MES records] --> E
  C[Warehouse records] --> E
  D[Billing records] --> E
  E --> F[Flag discrepancies]
  F --> G[Human review]
  G --> H[Simulated correction]
  H --> E
```

The application uses plain HTML, CSS, and JavaScript ES modules. It uses deterministic business rules and a browser-local data model rather than a generative AI model or a database. No account, API key, server framework, or external package is required to use the demo.

| File | Purpose |
| --- | --- |
| `index.html`, `integrity.css` | Order integrity interface |
| `integrity.mjs` | Synthetic order records, reconciliation rules, and example corrections |
| `integrity-app.mjs` | Order inspection, filtering, review history, and CSV export |
| `inventory.html`, `styles.css` | Inventory simulation interface |
| `model.mjs`, `app.mjs` | Inventory forecast calculations and interactions |
| `tests/project.test.mjs` | Automated tests for both analytical engines |

## Run locally

From the project folder, start a static server with Python 3:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000 in a browser. Use Control-C to stop the server. A static server is recommended because browsers may restrict ES modules when files are opened directly from disk.

## Run tests

With Node.js 20 or newer:

```sh
node --test tests/project.test.mjs
```

## Deploy to GitHub Pages

1. Create a new public repository named `gridops-intelligence`.
2. Copy or upload the contents of the extracted project folder to the repository root. Ensure `index.html` is at the root, not inside an extra folder.
3. In the repository, open **Settings → Pages**.
4. Select **Deploy from a branch**, then branch **main** and folder **/(root)**. Save.
5. After the deployment completes, GitHub Pages provides the site's public URL.

No build step is required. The included `.nojekyll` file tells GitHub Pages to serve the static files directly.

## Business inspiration

This independent concept was informed by public sources about Hubbell's focus on enterprise system utilization, process standardization, and manufacturing IT:

- [Hubbell 2025 Form 10-K](https://investor.hubbell.com/ar2025/docs/HUBB031_2026_Form_10-K_Bookmarked.pdf#page=10)
- [Business Systems Analyst — December 2026](https://careers.hubbell.com/job/Cuba-Business-Systems-Analyst-MO-65453/1451356600/)
- [2027 Summer Intern: IT — Greenville, SC](https://careers.hubbell.com/job/Greenville-2027-Summer-Intern-IT-SC-29615/1442704100/)

These sources inspired the problem selection. The demo does not represent a verified defect in Hubbell's real systems.

## Scope and limitations

All records are synthetic. This project does not connect to SAP, ShopVue, Hubbell, or other live business systems. It models a simplified one-order/one-invoice workflow; production use would require approved read-only data access, configurable reconciliation rules, unit conversion handling, legitimate partial shipments and split invoices, durable audit logging, authorization, and validation with business owners. Browser-local changes are not persisted across page reloads. Inventory estimates are illustrative, not financial or operational guarantees.

Built as an AI-assisted interview concept for exploring manufacturing IT. It is independent and not affiliated with or endorsed by Hubbell.
