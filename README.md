# s.nelss.xyz

Standalone HTML tools, utilities, and interactive explainers hosted on GitHub Pages at **https://s.nelss.xyz**.

## Adding a new page

Either:
- **Single-file page:** add `<slug>.html` to the repo root → live at `https://s.nelss.xyz/<slug>` (or `/<slug>.html`)
- **Multi-file page:** add `<slug>/index.html` (plus any assets) → live at `https://s.nelss.xyz/<slug>/`

Include `<title>` and `<meta name="description" content="...">` (and optionally `<meta name="date" content="YYYY-MM-DD">`) so the auto-generated homepage index displays them nicely.

Commit and push to `main` — GitHub Actions automatically rebuilds `index.html` and deploys to GitHub Pages.

## Local preview

```bash
python3 scripts/build_index.py
python3 -m http.server 8000
```

## DNS setup (one-time)

Add a `CNAME` record on `nelss.xyz`:
- **Type:** `CNAME`
- **Name:** `s`
- **Target:** `nelss-xyz.github.io`
