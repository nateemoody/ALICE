# ALICE Benefits Advisor v3.0

**Lebel & Harriman Retirement Advisors**
A companion tool to the ALICE Employer Toolkit | United Way of Southern Maine

## Deploy to Vercel

### Option 1: One-Click Deploy
1. Push this folder to a GitHub repository
2. Go to https://vercel.com/new
3. Import your GitHub repository
4. Vercel auto-detects Vite — click Deploy
5. Your site will be live in ~60 seconds

### Option 2: Vercel CLI
```bash
npm install -g vercel
cd alice-vercel
npm install
vercel
```

## Local Development
```bash
npm install
npm run dev
```

## Tech Stack
- React 18
- Vite 5
- Tailwind CSS 3
- Recharts (charts/visualizations)
- localStorage (save/load packages)

## What's Included
- **Package Builder**: 3-step wizard with 26 tax-advantaged benefits
- **Cohort Guide**: 10 employee cohorts with multi-select radar comparison
- **Benefits Library**: Detailed descriptions, clickable vendor/resource links
- **Compliance Guide**: 6 areas, 31 pitfalls, clickable resources
- **Feedback**: Structured collection with admin dashboard
- **Lead Capture**: Talk to an Advisor with package context

## Notes
- Storage uses localStorage (persists in the user's browser)
- No backend required — fully static site
- For informational purposes only. Not tax, legal, or benefits advice.
