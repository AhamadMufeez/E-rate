# e-rate — Static Website (no sign-in)

A plain static site: no build tools, no server, no login. Open it and it works.

## Files

- `index.html` — app structure (Home, Compare, History, Alerts, Profile, Store & API Settings, Add/Edit Item)
- `styles.css` — styling (unchanged)
- `app.js` — app logic
- `local-db.js` — saves your data in the browser (replaces Firebase)
- `.nojekyll` — tells GitHub Pages to serve files as-is
- `assets/items/img_sku_01.jpg … img_sku_68.jpg` — grocery photos (add this folder yourself, see below)

## Add your photos

Put your existing `assets` folder next to `index.html`, so the paths look like
`assets/items/img_sku_01.jpg`. Without it, item photos will show as broken images.

## Host on GitHub Pages

1. Create a new **Public** repository.
2. Upload everything (including the `assets` folder and `.nojekyll`) to the **root** of the `main` branch.
3. Settings → Pages → Source: **Deploy from a branch** → `main` / `(root)` → Save.
4. Your site appears at `https://<username>.github.io/<repo-name>/` in a minute or two.

## Host on Netlify

Go to https://app.netlify.com/drop and drag the whole folder in. Done.

## Where is my data stored?

In the browser's local storage on the device you use. That means:

- Data stays on that browser/device; another phone or computer starts fresh.
- Clearing browser data for the site erases it.
- Nothing is sent to any server.

The "Sync Feeds" option under Profile → Store & API Settings still works for
JSON price feeds (the feed server must allow cross-origin requests).
