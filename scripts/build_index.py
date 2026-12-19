#!/usr/bin/env python3
"""Generate index.html for s.nelss.xyz from standalone HTML files and folders."""

from __future__ import annotations

import html
import re
import subprocess
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP_FILES = {"index.html", "404.html"}
SKIP_DIRS = {".git", ".github", "scripts", "node_modules"}


@dataclass
class Entry:
    slug: str
    href: str
    title: str
    description: str
    date: str


def extract_meta(content: str, fallback_title: str) -> tuple[str, str, str]:
    title_match = re.search(r"<title[^>]*>(.*?)</title>", content, re.IGNORECASE | re.DOTALL)
    title = html.unescape(re.sub(r"\s+", " ", title_match.group(1)).strip()) if title_match else fallback_title

    desc = ""
    for pattern in (
        r'<meta\s+[^>]*name=["\']description["\'][^>]*content=["\']([^"\']*)["\']',
        r'<meta\s+[^>]*content=["\']([^"\']*)["\'][^>]*name=["\']description["\']',
    ):
        m = re.search(pattern, content, re.IGNORECASE)
        if m:
            desc = html.unescape(m.group(1).strip())
            break

    date = ""
    for pattern in (
        r'<meta\s+[^>]*name=["\']date["\'][^>]*content=["\']([^"\']*)["\']',
        r'<meta\s+[^>]*content=["\']([^"\']*)["\'][^>]*name=["\']date["\']',
    ):
        m = re.search(pattern, content, re.IGNORECASE)
        if m:
            date = m.group(1).strip()
            break

    return title, desc, date


def git_last_date(rel_path: str) -> str:
    try:
        out = subprocess.check_output(
            ["git", "log", "-1", "--format=%cs", "--", rel_path],
            cwd=ROOT,
            stderr=subprocess.DEVNULL,
            text=True,
        ).strip()
        return out
    except Exception:
        return ""


def discover_entries() -> list[Entry]:
    entries: list[Entry] = []

    for item in sorted(ROOT.iterdir(), key=lambda p: p.name.lower()):
        if item.name.startswith("."):
            continue

        if item.is_file() and item.suffix.lower() == ".html" and item.name not in SKIP_FILES:
            content = item.read_text(encoding="utf-8", errors="replace")
            slug = item.stem
            fallback_title = slug.replace("-", " ").replace("_", " ").title()
            title, desc, date = extract_meta(content, fallback_title)
            if not date:
                date = git_last_date(item.name)
            entries.append(Entry(slug=slug, href=f"./{item.name}", title=title, description=desc, date=date))

        elif item.is_dir() and item.name not in SKIP_DIRS:
            index_file = item / "index.html"
            if index_file.is_file():
                content = index_file.read_text(encoding="utf-8", errors="replace")
                slug = item.name
                fallback_title = slug.replace("-", " ").replace("_", " ").title()
                title, desc, date = extract_meta(content, fallback_title)
                if not date:
                    date = git_last_date(item.name)
                entries.append(Entry(slug=slug, href=f"./{item.name}/", title=title, description=desc, date=date))

    entries.sort(key=lambda e: (e.date or "0000-00-00", e.title.lower()), reverse=True)
    return entries


def render_html(entries: list[Entry]) -> str:
    if entries:
        items_html = []
        for e in entries:
            date_html = f'<time class="date">{html.escape(e.date)}</time>' if e.date else ""
            desc_html = f'<p class="desc">{html.escape(e.description)}</p>' if e.description else ""
            search_blob = html.escape(f"{e.title} {e.description} {e.slug}".lower())
            items_html.append(
                f'      <li class="item" data-search="{search_blob}">\n'
                f'        <div class="row">\n'
                f'          <a class="title" href="{html.escape(e.href)}">{html.escape(e.title)}</a>\n'
                f'          {date_html}\n'
                f'        </div>\n'
                f'        {desc_html}\n'
                f'      </li>'
            )
        list_block = '<ul id="list" class="list">\n' + "\n".join(items_html) + "\n    </ul>"
    else:
        list_block = '<p class="empty">No pages published yet. Drop an <code>.html</code> file or folder with <code>index.html</code> into the repo and push.</p>'

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>s.nelss.xyz — Tools &amp; Explainers</title>
  <meta name="description" content="Small standalone HTML tools, utilities, and explainers.">
  <style>
    :root {{
      color-scheme: light dark;
      --bg: #ffffff;
      --fg: #111827;
      --muted: #6b7280;
      --border: #e5e7eb;
      --accent: #2563eb;
      --card: #f9fafb;
    }}
    @media (prefers-color-scheme: dark) {{
      :root {{
        --bg: #0b0f17;
        --fg: #f3f4f6;
        --muted: #9ca3af;
        --border: #1f2937;
        --accent: #60a5fa;
        --card: #111827;
      }}
    }}
    * {{ box-sizing: border-box; }}
    body {{
      margin: 0;
      background: var(--bg);
      color: var(--fg);
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      line-height: 1.55;
    }}
    main {{
      max-width: 720px;
      margin: 0 auto;
      padding: 3rem 1.25rem 4rem;
    }}
    header {{
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 1rem;
      margin-bottom: 1.5rem;
    }}
    h1 {{
      font-size: 1.5rem;
      margin: 0;
      letter-spacing: -0.02em;
    }}
    .home-link {{
      color: var(--muted);
      text-decoration: none;
      font-size: 0.9rem;
    }}
    .home-link:hover {{ color: var(--fg); }}
    .subtitle {{
      color: var(--muted);
      margin: 0 0 1.5rem;
      font-size: 0.95rem;
    }}
    .search {{
      width: 100%;
      padding: 0.6rem 0.85rem;
      margin-bottom: 1.5rem;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--card);
      color: var(--fg);
      font: inherit;
    }}
    .search:focus {{
      outline: 2px solid var(--accent);
      outline-offset: 1px;
    }}
    .list {{
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }}
    .item {{
      padding: 0.9rem 1rem;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--card);
    }}
    .row {{
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 1rem;
    }}
    .title {{
      font-weight: 600;
      color: var(--accent);
      text-decoration: none;
    }}
    .title:hover {{ text-decoration: underline; }}
    .date {{
      color: var(--muted);
      font-size: 0.85rem;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }}
    .desc {{
      margin: 0.35rem 0 0;
      color: var(--muted);
      font-size: 0.9rem;
    }}
    .empty {{
      color: var(--muted);
      padding: 1.5rem;
      border: 1px dashed var(--border);
      border-radius: 10px;
    }}
    .hidden {{ display: none; }}
  </style>
</head>
<body>
  <main>
    <header>
      <h1>s.nelss.xyz</h1>
      <a class="home-link" href="https://nelss.xyz">nelss.xyz &rarr;</a>
    </header>
    <p class="subtitle">Standalone HTML tools, utilities, and interactive explainers.</p>
    <input id="search" class="search" type="search" placeholder="Filter pages..." aria-label="Filter pages">
    {list_block}
  </main>
  <script>
    const input = document.getElementById("search");
    const items = Array.from(document.querySelectorAll(".item"));
    if (input && items.length) {{
      input.addEventListener("input", () => {{
        const q = input.value.trim().toLowerCase();
        for (const item of items) {{
          item.classList.toggle("hidden", q && !item.dataset.search.includes(q));
        }}
      }});
    }} else if (input) {{
      input.classList.add("hidden");
    }}
  </script>
</body>
</html>
"""


def main() -> None:
    entries = discover_entries()
    (ROOT / "index.html").write_text(render_html(entries), encoding="utf-8")
    print(f"Generated index.html with {len(entries)} page(s).")


if __name__ == "__main__":
    main()
