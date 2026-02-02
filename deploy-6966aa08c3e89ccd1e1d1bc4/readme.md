# Cash Flow Calendar - Standalone App

## What This Is

A **zero-friction** cash flow tracking app for Uber drivers. Built specifically for ADHD-friendly daily planning.

- ✅ No installation required
- ✅ No Node.js needed
- ✅ No npm install
- ✅ Just open `index.html` in any browser
- ✅ Works offline after first load
- ✅ Installable as mobile app (PWA)

## How to Use

### On Desktop/Laptop:
1. Double-click `index.html`
2. It opens in your browser
3. That's it!

### On Mobile (iPhone/Android):
1. Upload these files to any web host (see options below)
2. Open the URL in Safari/Chrome
3. Tap "Add to Home Screen"
4. Now it's an app icon on your phone

## Files Included

- `index.html` - The app (open this!)
- `app.js` - The logic
- `manifest.json` - PWA config
- `sw.js` - Offline support
- `icon-192.png` - App icon (small)
- `icon-512.png` - App icon (large)

## Features

✅ **Daily calendar** (Jan-Jun 2026)
✅ **Income breakdown** (Uber, Bolt, Other)
✅ **Inline editing** - Click any cell to edit
✅ **Recurring expenses** - Rent, Tade payment, etc.
✅ **Forecasting dashboard** - Should I work today or rest?
✅ **CSV export** - Backup your data
✅ **Works offline** - No internet needed after first load
✅ **Zero login** - No authentication barriers

## How to Deploy (Get Permanent URL)

### Option 1: Netlify (Easiest - 2 minutes)
1. Go to https://app.netlify.com/drop
2. Drag the entire `cashflow_standalone` folder
3. Get instant permanent URL
4. Free forever

### Option 2: Vercel
1. Go to https://vercel.com
2. Sign up (free)
3. Drag folder or connect GitHub
4. Get permanent URL

### Option 3: GitHub Pages
1. Create GitHub account
2. Create new repository
3. Upload these files
4. Enable GitHub Pages in Settings
5. Get URL: `https://yourusername.github.io/repo-name`

### Option 4: Any Web Host
Upload these files to ANY web hosting service. They're just HTML/JS/CSS - works anywhere.

## Data Storage

All data is saved in your **browser's localStorage**:
- Income/expenses for each day
- Recurring expenses
- Notes

**Important:** 
- Data stays on YOUR device only
- Clear browser data = lose your data
- Use CSV export regularly to backup

## Technical Details

- Pure client-side JavaScript (no backend)
- No dependencies, no build process
- Progressive Web App (PWA)
- Responsive design (mobile-first)
- localStorage for persistence

## Support

This is a standalone app with no server. All processing happens in your browser.

For questions about deployment or customization, contact the developer who built this for you.
