# NineCafe Management System V1 — UI/UX Demo (No Backend)

Static frontend copy of **NineCafeManagementSystemV1** designed to run completely in the browser and deploy directly to **GitHub Pages** without any API or database.

## Features (Client-Side)
- **Login Screen**: Demo login (`admin` / `Abcd1234%`) stored in `localStorage`
- **POS & AI Inference Lab**: Single-Level POS matching, Forward Chaining, and Backward Chaining with full evaluation and proof traces
- **Rules Management**: Search, filter, create, edit, enable/disable, and delete IF–THEN rules
- **Products Catalog**: Search, filter, create, edit, enable/disable, and delete products (with SKU reference protection)
- **Accounting & Financial Report**: Dual-currency USD/KHR (`1 USD = 4,000 KHR`) ledger, KPI cards, daily bar chart, category/payment breakdowns, printable P&L report, and Excel-friendly UTF-8 CSV export
- **Reset Demo**: Restore seeded products, rules, and current-month accounting entries at any time

> All changes persist locally in your browser's `localStorage`.

## Run Locally
```bash
npm install
npm run dev
```

## Build for Production
```bash
npm run build
npm run preview
```

## Host on GitHub Pages
1. Create a GitHub repository and push this folder to the `main` branch.
2. Go to **Repository Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. The included `.github/workflows/deploy.yml` builds with Vite (`base: './'`) and publishes `./dist` automatically on every push to `main`.
