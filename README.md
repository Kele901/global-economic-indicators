# Global Interest Rate App

A comprehensive web application for tracking global interest rates, inflation data, and currency exchange rates with real-time data integration.

## Features

- **Global Interest Rates**: Real-time interest rate data from major central banks
- **Inflation Tracking**: Historical inflation data with interactive charts
- **Currency Hierarchy**: Visual representation of global currency tiers with live exchange rates
- **Economic Centre of Gravity**: The GDP-weighted centre of the world economy from 1 CE to today (`npm run data:gravity` rebuilds the data)
- **Domino Ledger** (`/domino-ledger`): How economic shocks and political events cause each other, with a cause-and-effect map, step-by-step dominoes, case studies and pressure gauges. Curated links live in `src/app/services/dominoCurated`; `npm run snapshot:domino` rebuilds the monthly measures (FAO food prices, IMF unrest index, policy uncertainty, bond yields, coups, UCDP battle deaths) into `public/data/snapshots/domino.json`. Set `FRED_API_KEY` for the FRED-backed series.
- **Watchlist & Alerts** (`/watchlist`): Annual and monthly metrics with thresholds, alerts on the homepage and browser notifications while the site is open. Everything is stored in the browser (`localStorage`); there is no account or server-side storage.
- **Correlation Lab** (`/correlation-lab`): Pearson correlations between any two metrics across 47 countries, with lags, yearly changes, likely ranges, a rolling view and 6- or 12-metric matrices.
- **Report Builder** (`/reports`): Templates, written highlights and multi-page PDF or CSV downloads. Report setups live in the URL and can be saved in the browser.
- **Data Sources** (`/data-sources`): The dataset registry in `src/app/data/dataProvenance.ts`, with licences (`src/app/data/providerInfo.ts`), live status from `/api/health`, freshness and coverage. The "Used on" links come from `src/app/data/generated/sourceUsage.json`; run `npm run sources:usage` after adding a dataset or changing which pages import one. A test fails if the committed file is out of date.
- **Embeds** (`/embed-gallery`, `/embed-builder`): Iframe charts and ledger widgets under `/embed/...`. Embed pages post their height to the host page for the responsive snippet, and `/api/oembed?url=...` returns oEmbed JSON for the site's own embed URLs only.
- **Dark/Light Mode**: User-friendly theme switching
- **Responsive Design**: Works seamlessly on desktop and mobile devices

## Live Exchange Rates

The app now features **live exchange rates** powered by multiple currency APIs:

### Primary API (Free)
- **Exchange Rate API**: 1000 requests/month free
- Automatically configured and working out of the box

### Optional Fallback APIs
For enhanced reliability, you can configure additional APIs:

#### Fixer.io
- Free tier: 100 requests/month
- Set environment variable: `NEXT_PUBLIC_FIXER_API_KEY=your_api_key`

#### Currency Layer
- Free tier: 100 requests/month  
- Set environment variable: `NEXT_PUBLIC_CURRENCY_LAYER_API_KEY=your_api_key`

### Setup Instructions

1. **No setup required** - The app works immediately with the primary API
2. **For enhanced reliability**, create a `.env.local` file in the root directory:

```bash
# Recommended: FRED key for US series and central bank rates (server-side only).
# Also set it in your hosting provider's environment variables. Without it,
# FRED requests are skipped and World Bank / BIS data is used instead.
FRED_API_KEY=your_fred_api_key_here

# Optional: Fixer.io API key
NEXT_PUBLIC_FIXER_API_KEY=your_fixer_api_key_here

# Optional: Currency Layer API key  
NEXT_PUBLIC_CURRENCY_LAYER_API_KEY=your_currency_layer_api_key_here
```

3. **Get API keys**:
   - [FRED](https://fred.stlouisfed.org/docs/api/api_key.html) - Free registration
   - [Fixer.io](https://fixer.io/) - Free registration
   - [Currency Layer](https://currencylayer.com/) - Free registration

## Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd global-interest-rate-app
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

## Data Sources

- **Interest Rates**: World Bank API
- **Inflation Data**: Numbeo.com
- **Exchange Rates**: Exchange Rate API (primary), Fixer.io, Currency Layer (fallbacks)

## Features

### Real-Time Updates
- Exchange rates refresh automatically every 1-30 minutes (configurable)
- Manual refresh button for immediate updates
- Live status indicators showing last update time

### Interactive Visualizations
- Click on any currency to see detailed exchange rates
- Hover over currencies for quick rate information
- Responsive SVG charts with smooth animations

### Currency Tiers
- **Tier 1**: Global Reserve (USD)
- **Tier 2**: Major Currencies (EUR, JPY, GBP, CNH, CHF)
- **Tier 3**: Regional Currencies (CNY, HKD, SEK, NOK, NZD, CAD, AUD, SGD)
- **Tier 4**: Local Currencies (MXN, BRL, INR, ZAR, RUB, TRY)

## Technology Stack

- **Frontend**: Next.js 14, React, TypeScript
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **APIs**: World Bank, Exchange Rate API, Numbeo
- **State Management**: React Hooks, Local Storage

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For questions or issues, please open a GitHub issue or contact the development team.