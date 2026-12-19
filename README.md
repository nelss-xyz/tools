# s.nelss.xyz

Standalone HTML tools, utilities, and interactive explainers hosted on GitHub Pages at **https://s.nelss.xyz**.

The root landing page (`https://s.nelss.xyz/`) redirects to **https://nelss.xyz**.

## Adding a new page

Either:
- **Single-file page:** add `<slug>.html` to the repo root → live at `https://s.nelss.xyz/<slug>` (or `/<slug>.html`)
- **Multi-file page:** add `<slug>/index.html` (plus any assets) → live at `https://s.nelss.xyz/<slug>/`

Commit and push to `main` — GitHub Actions automatically deploys to GitHub Pages.

## Local preview

```bash
python3 -m http.server 8000
```

## DNS setup (one-time)

Add a `CNAME` record on `nelss.xyz`:
- **Type:** `CNAME`
- **Name:** `s`
- **Target:** `nelss-xyz.github.io`
