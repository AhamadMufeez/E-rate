# e-rate — GitHub Pages Website Package

This folder contains the complete, self-hosted static website for **e-rate** (HTML, CSS, JavaScript, all 68 grocery photos, banner image, and Firebase config). No build tools, Node.js, or Google Sheets are required.

## What's Included

- `index.html` — Full app structure (Login, Home categories, Compare, History, Alerts, Profile, Store & API Settings, Add/Edit Item modal)
- `styles.css` — Complete responsive styling for phones, tablets, and laptops (zero horizontal scroll)
- `app.js` — All interactive logic (category browsing, price comparison, trend charts, alerts, custom profile photo, quick Google sign-in, Firebase sync)
- `firebase-config.js` — Firebase project settings (edit this only if you want to connect your own separate Firebase project)
- `.nojekyll` — Ensures GitHub Pages serves every file directly without Jekyll processing
- `assets/market-hero.jpg` — Sign-in hero banner
- `assets/items/img_sku_01.jpg` … `img_sku_68.jpg` — All 68 grocery item photos

## How to Host on GitHub Pages (Step by Step)

1. **Unzip the package**
   - Extract `e-rate-github-pages.zip` on your computer.
2. **Create a GitHub repository & upload files**
   - Sign in at [github.com](https://github.com) and create a new **Public** repository (for example, `e-rate-web`).
   - Click **Add file → Upload files**, drag everything from inside the unzipped folder (`index.html`, `styles.css`, `app.js`, `firebase-config.js`, `.nojekyll`, `README.md`, and the `assets` folder) to the **root** of the `main` branch, then click **Commit changes**.
   - Make sure `index.html` is directly inside the top level of the repository (not nested inside an extra subfolder).
3. **Turn on GitHub Pages**
   - In your repository, go to **Settings → Pages**.
   - Under **Build and deployment → Source**, pick **Deploy from a branch**.
   - Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
   - Wait 1–2 minutes. GitHub will display your live link: `https://<your-username>.github.io/<repo-name>/`.
4. **Allow Google Sign-In on your new website link**
   - Open [Firebase Console](https://console.firebase.google.com/) and select project `gen-lang-client-0199104086`.
   - Go to **Authentication → Settings → Authorized domains → Add domain** and add `<your-username>.github.io`.
   - After this, signing in with Google connects straight to the same live Firestore data as your Android app.

## Do I Need Google Sheets?

**No.** Your items, rates, price history, and alerts are already stored in **Firebase Firestore** (live cloud database). If you ever want a completely separate Firebase account under your own ownership, create a Firebase project with **Google Authentication** and **Cloud Firestore** enabled, register a Web App (`</>`), and replace the values inside `firebase-config.js` (and paste the project's `firestore.rules`).

## Optional: Using Live Price Feeds

Inside the website, go to **Profile → Store & API Settings** to enter JSON feed URLs for Zomato Hyperpure, Blinkit, or Swiggy Instamart. Each GET endpoint should return:

```json
{
  "items": [
    { "name": "Boiled / meals rice", "rate": 58.0, "unit": "1 kg" }
  ]
}
```
