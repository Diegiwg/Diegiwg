# diegiwg.is-a.dev

A static personal site built from a single data file. No JavaScript, no frameworks.
Style: old-skool terminal, pixel art, dark code. Responsive down to small phones.

## Files

| File | Role |
| --- | --- |
| `site.yaml` | Single source of truth: text, links, sections and both languages. |
| `build.py` | Generator. Reads `site.yaml` and writes the HTML pages. Requires PyYAML. |
| `index.html` | Generated English page. Do not edit by hand. |
| `pt-br/index.html` | Generated Brazilian Portuguese page. |
| `styles.css` | Theme, CRT scanlines, responsive layout. |
| `dns/diegiwg.json` | is-a.dev DNS record, already filled with the VPS IP. |
| `.nojekyll` | Keeps GitHub Pages from processing the static output. |

## Workflow

```sh
# edit site.yaml, then:
python3 build.py
```

The generator writes both pages. Language switching is a plain link between
`index.html` (EN) and `pt-br/index.html` (PT) - no JS, no cookies.

To add a block, add an entry to `sections:` in `site.yaml` with a translation
under each language code (`en`, `pt-BR`) and run the build again. Supported
block types: `text`, `chips`, `links`.

## Which repository?

Both options work. Files can be copied into either repo root.

- **`Diegiwg/Diegiwg`** - already exists, GitHub Pages already enabled, and
  `README.md` in it is your profile README. Adding `index.html` does not affect
  the profile README, but the site URL stays `diegiwg.github.io/Diegiwg/`
  even with a custom domain.
- **`Diegiwg.github.io`** - a user site, gives the cleaner `diegiwg.github.io`
  URL. Recommended if the URL itself matters.

The VPS path does not depend on either: copy the generated files into the
nginx document root instead.

## DNS research: free subdomains

| Service | Name | Notes |
| --- | --- | --- |
| **is-a.dev** | `diegiwg.is-a.dev` | Best fit. PR at `is-a-dev/register`, JSON file in `domains/`, A record to the VPS. |
| is-a.bot | `diegiwg.is-a.bot` | Newer service from the same project. |
| Open Domains | `.is-cool.dev`, `.is-not-a.dev`, `.localplayer.dev` | PR-based, wildcard and DNSSEC. |
| is-a-good.dev | `diegiwg.is-a-good.dev` | PR or CLI; one domain per person. |
| freedns.afraid.org | `diegiwg.chickenkiller.com` | Your current name. Works, but the suffix belongs to another member. |
| deSEC / DuckDNS | `dedyn.io`, `duckdns.org` | Good for dynamic IPs. |
| DNSHE / SEUS / eu.org / pp.ua | various | More domain-like alternatives, with panels or human review. |

Root domains on is-a.dev are meant for personal developer sites and
non-commercial projects. Frame the PR as a dev portfolio/lab, and include the
site link plus a screenshot: the PR template requires it.

## is-a.dev record

`dns/diegiwg.json` is already filled with the VPS IP:

```json
{
  "owner": { "username": "Diegiwg" },
  "records": { "A": ["191.252.219.167"] }
}
```

Steps: fork `is-a-dev/register`, copy that file to `domains/diegiwg.json`,
open a PR with the template, wait for review, then allow up to 24h for DNS.
Add an `AAAA` record too if the VPS has IPv6.

## VPS deployment

The VPS at `191.252.219.167` currently answers on port 80 with the default
nginx page, and `diegiwg.chickenkiller.com` already resolves to that IP.

```sh
# on the VPS
sudo cp -r . /var/www/diegiwg
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d diegiwg.is-a.dev
```

Minimal nginx block:

```nginx
server {
    listen 80;
    server_name diegiwg.is-a.dev diegiwg.chickenkiller.com;
    root /var/www/diegiwg;
    index index.html;
}
```

## Mobile

The layout uses `clamp()` for spacing and font sizes, `flex-wrap` for the nav,
and `minmax(min(100%, 270px), 1fr)` for the grid, so panels collapse to one
column on narrow screens. Long addresses wrap via `overflow-wrap: anywhere`.
Tested at a 375px viewport.
