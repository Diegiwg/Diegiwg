#!/usr/bin/env python3
"""Build static HTML pages from site.yaml.

The generated site has no JavaScript and no runtime dependencies.
Edit site.yaml, run `python3 build.py`, then publish the generated files.
Requires PyYAML (pip install pyyaml).
"""

import argparse
import html
import os
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent

CAT_SVG = """        <svg class="pixel-cat" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
          <path class="px-outline" d="M2 1h2v1h-2z M12 1h2v1h-2z M1 2h1v1h-1z M4 2h1v1h-1z M11 2h1v1h-1z M14 2h1v1h-1z M1 3h1v1h-1z M5 3h1v1h-1z M10 3h1v1h-1z M14 3h1v1h-1z M1 4h1v1h-1z M6 4h4v1h-4z M14 4h1v1h-1z M1 5h1v1h-1z M14 5h1v1h-1z M1 6h1v1h-1z M14 6h1v1h-1z M1 7h1v1h-1z M14 7h1v1h-1z M1 8h1v1h-1z M14 8h1v1h-1z M1 9h1v1h-1z M14 9h1v1h-1z M1 10h1v1h-1z M14 10h1v1h-1z M2 11h1v1h-1z M13 11h1v1h-1z M3 12h1v1h-1z M12 12h1v1h-1z M4 13h1v1h-1z M11 13h1v1h-1z M5 14h6v1h-6z"/>
          <path class="px-body" d="M2 2h2v1h-2z M12 2h2v1h-2z M2 3h3v1h-3z M11 3h3v1h-3z M2 4h4v1h-4z M10 4h4v1h-4z M2 5h12v1h-12z M2 6h2v1h-2z M5 6h6v1h-6z M12 6h2v1h-2z M2 7h2v1h-2z M5 7h6v1h-6z M12 7h2v1h-2z M2 8h12v1h-12z M2 9h5v1h-5z M9 9h5v1h-5z M2 10h12v1h-12z M3 11h10v1h-10z M4 12h8v1h-8z M5 13h6v1h-6z"/>
          <path class="px-eye" d="M4 6h1v1h-1z M11 6h1v1h-1z M4 7h1v1h-1z M11 7h1v1h-1z"/>
          <path class="px-nose" d="M7 9h2v1h-2z"/>
        </svg>"""


def esc(value):
    return html.escape(str(value), quote=True)


def safe_url(value):
    """Only http(s) and mailto are allowed, to avoid javascript: injection."""
    url = str(value).strip()
    if url.startswith(("https://", "http://", "mailto:")):
        return esc(url)
    return "#"


def rel(path, start):
    """POSIX-style relative path from `start` (a directory) to `path`."""
    return Path(os.path.relpath(path, start)).as_posix()


def render_nav(sections, code, lang_links):
    items = [
        f'        <a href="#{esc(s["id"])}">/{esc(s[code]["title"])}</a>'
        for s in sections
        if s.get("nav", True)
    ]
    items.extend(f'        <a class="lang" href="{href}">{label}</a>' for href, label in lang_links)
    return "\n".join(items)


def render_link(item):
    label = esc(item.get("label", ""))
    note = item.get("note")
    note_html = f' <span>// {esc(note)}</span>' if note else ""
    return (
        f'            <li><a href="{safe_url(item.get("url", "#"))}" '
        'target="_blank" rel="noopener noreferrer">'
        f'{label}{note_html}</a></li>'
    )


def render_section(section, code):
    block = section[code]
    kind = section.get("type", "text")
    heart = ' <span class="hearts" aria-hidden="true">♥</span>' if section.get("heart") else ""
    out = [
        f'        <article class="panel" id="{esc(section["id"])}">',
        f'          <h2><span class="prompt">#</span> {esc(block["title"])}{heart}</h2>',
    ]

    if block.get("text"):
        out.append(f'          <p>{esc(block["text"])}</p>')
    if block.get("hint"):
        out.append(f'          <p class="hint">{esc(block["hint"])}</p>')
    if block.get("note"):
        out.append(f'          <p class="hint">{esc(block["note"])}</p>')

    if kind == "chips":
        chips = "".join(f"<li>{esc(i)}</li>" for i in block.get("items", []))
        out.append(f'          <ul class="chips">{chips}</ul>')

    if kind == "links":
        out.append('          <ul class="links">')
        out.extend(render_link(item) for item in block.get("links", []))
        out.append('          </ul>')

    out.append("        </article>")
    return "\n".join(out)


def render_page(data, language, all_languages, out_path):
    code = language["code"]
    site = data["site"]
    hero = data["hero"]
    sections = data.get("sections", [])
    footer = data.get("footer", {}).get(code, {})
    hero_text = hero[code]

    css_href = rel(ROOT / "styles.css", out_path.parent)
    lang_links = []
    for other in all_languages:
        if other["code"] == code:
            continue
        href = rel(ROOT / other["output"], out_path.parent)
        lang_links.append((href, esc(other["label"])))

    badges = " ".join(f"<span>[ {esc(b)} ]</span>" for b in footer.get("badges", []))

    return f"""<!DOCTYPE html>
<html lang="{esc(language['html_lang'])}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{esc(site['title'])}</title>
  <meta name="description" content="{esc(site['description'][code])}">
  <meta name="color-scheme" content="dark">
  <link rel="stylesheet" href="{css_href}">
</head>
<body>
  <div class="scanlines" aria-hidden="true"></div>

  <div class="page">
    <header class="topbar">
      <a class="brand" href="#top" aria-label="{esc(site['owner'])} - home">
{CAT_SVG}
        <span>{esc(site['owner'])}<span class="cursor">_</span></span>
      </a>

      <nav aria-label="Navigation">
{render_nav(sections, code, lang_links)}
      </nav>
    </header>

    <main id="top">
      <section class="window" aria-label="Terminal">
        <div class="window-bar">
          <span class="window-dots" aria-hidden="true"><i></i><i></i><i></i></span>
          <span>{esc(site['window_title'])}</span>
          <span class="window-bar-right">{esc(site['window_size'])}</span>
        </div>
        <div class="window-body">
          <pre class="ascii-logo" aria-hidden="true">{esc(hero['banner'])}</pre>

          <p class="line"><span class="user">{esc(hero_text['user'])}</span>:<span class="path">{esc(hero_text['path'])}</span>$ {esc(hero_text['command'])}</p>
          <p class="line out">{esc(hero_text['output'])}</p>
          <p class="line"><span class="user">{esc(hero_text['user'])}</span>:<span class="path">{esc(hero_text['path'])}</span>$ <span class="cursor">_</span></p>
        </div>
      </section>

      <section class="grid">
{chr(10).join(render_section(s, code) for s in sections)}
      </section>
    </main>

    <footer class="footer">
      <p>{esc(footer.get('left', ''))}</p>
      <p class="badges">{badges}</p>
    </footer>
  </div>
</body>
</html>
"""


def main():
    parser = argparse.ArgumentParser(description="Build static pages from site.yaml")
    parser.add_argument("--data", type=Path, default=ROOT / "site.yaml", help="data file (YAML)")
    args = parser.parse_args()

    data = yaml.safe_load(args.data.read_text(encoding="utf-8"))
    languages = data["languages"]

    for language in languages:
        out_path = ROOT / language["output"]
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(render_page(data, language, languages, out_path), encoding="utf-8")
        print(f"Built: {out_path.relative_to(ROOT)} ({language['code']})")

    print(f"Done. {len(languages)} pages from {args.data.name}.")


if __name__ == "__main__":
    main()
