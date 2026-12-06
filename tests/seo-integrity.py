from pathlib import Path
import json
import re
import xml.etree.ElementTree as ET

BASE = "https://veblixa.ir"
LEGACY_HOST = "ashkan1390iiii-crypto.github.io"
PUBLIC_PAGES = [
    "index.html", "services.html", "portfolio.html", "pricing.html",
    "compare.html", "calculator.html", "consultation.html", "extras.html",
    "articles.html", "faq.html", "tools.html", "about.html", "contact.html",
    "terms.html", "privacy.html",
]
PRIVATE_URLS = {
    "admin.html", "admin-suite.html", "admin-tools.html", "account.html",
    "auth.html", "tickets.html", "order.html", "order-details.html",
    "cart.html", "payment.html", "payment-return.html", "invoice.html",
    "refund-request.html", "tracking.html", "builder.html",
    "site-builder.html", "preview.html", "offline.html",
}

errors = []
titles = []
descriptions = []

for page in PUBLIC_PAGES:
    path = Path(page)
    if not path.is_file():
        errors.append(f"Missing public page: {page}")
        continue

    source = path.read_text(encoding="utf-8")
    head = source.split("</head>", 1)[0]
    if LEGACY_HOST in head:
        errors.append(f"{page}: legacy GitHub Pages host remains in SEO metadata")

    title = re.search(r"<title>\s*([^<]+)</title>", head, re.I)
    description = re.search(
        r"""<meta\s+name=["']description["']\s+content=["']([^"']+)["']""",
        head, re.I
    )
    if title:
        titles.append(title.group(1).strip())
    if description:
        descriptions.append(description.group(1).strip())

    checks = {
        "title": r"<title>\s*[^<]+</title>",
        "meta description": r"""<meta\s+name=["']description["']""",
        "canonical": r"""<link\s+rel=["']canonical["']""",
        "Open Graph title": r"""<meta\s+property=["']og:title["']""",
        "Open Graph URL": r"""<meta\s+property=["']og:url["']""",
        "Open Graph image": r"""<meta\s+property=["']og:image["']""",
        "Twitter card": r"""<meta\s+name=["']twitter:card["']""",
        "Twitter image": r"""<meta\s+name=["']twitter:image["']""",
        "mobile viewport": r"""<meta\s+name=["']viewport["']""",
        "robots directive": r"""<meta\s+name=["']robots["']""",
    }
    for label, pattern in checks.items():
        if not re.search(pattern, head, re.I):
            errors.append(f"{page}: missing {label}")

    expected = BASE + ("/" if page == "index.html" else "/" + page)
    canonical = re.search(
        r"""<link\s+rel=["']canonical["']\s+href=["']([^"']+)""", head, re.I
    )
    if canonical and canonical.group(1).rstrip("/") != expected.rstrip("/"):
        errors.append(f"{page}: canonical should be {expected}")

    og_url = re.search(
        r"""<meta\s+property=["']og:url["']\s+content=["']([^"']+)""", head, re.I
    )
    if og_url and og_url.group(1).rstrip("/") != expected.rstrip("/"):
        errors.append(f"{page}: Open Graph URL should match canonical {expected}")

    json_ld = re.findall(
        r"""<script\b[^>]*type=["']application/ld\+json["'][^>]*>([\s\S]*?)</script>""",
        head, re.I
    )
    if not json_ld:
        errors.append(f"{page}: missing structured data (JSON-LD)")
    for block in json_ld:
        try:
            json.loads(block)
        except json.JSONDecodeError as exc:
            errors.append(f"{page}: invalid JSON-LD: {exc}")

    heading_levels = [int(level) for level in re.findall(r"<h([1-6])\b", source, re.I)]
    if heading_levels.count(1) != 1:
        errors.append(f"{page}: expected exactly one primary H1 heading")
    for previous, current in zip(heading_levels, heading_levels[1:]):
        if current > previous + 1:
            errors.append(f"{page}: heading hierarchy skips from H{previous} to H{current}")

    images = re.findall(r"<img\b[^>]*>", source, re.I | re.S)
    for index, tag in enumerate(images):
        if not re.search(r"\balt\s*=", tag, re.I):
            errors.append(f"{page}: image missing alt text")
        if not re.search(r"""\bdecoding=["']async["']""", tag, re.I):
            errors.append(f"{page}: image missing asynchronous decoding")
        if not re.search(r"""\bwidth=["']\d+["']""", tag, re.I) or not re.search(
            r"""\bheight=["']\d+["']""", tag, re.I
        ):
            errors.append(f"{page}: image missing intrinsic width/height")
        if index > 0 and not re.search(r"""\bloading=["']lazy["']""", tag, re.I):
            errors.append(f"{page}: below-the-fold image missing lazy loading")

    if "fonts.googleapis.com/css2?" in head:
        if not re.search(r"""<link\b[^>]*rel=["']preconnect["'][^>]*fonts\.googleapis\.com""", head, re.I):
            errors.append(f"{page}: missing Google Fonts preconnect")
        if not re.search(r"""<link\b[^>]*rel=["']preload["'][^>]*as=["']style["'][^>]*fonts\.googleapis\.com""", head, re.I):
            errors.append(f"{page}: Google Fonts stylesheet should preload non-blocking")

    if "https://cdn.jsdelivr.net/npm/@supabase/supabase-js" in source:
        if not re.search(r"""<link\b[^>]*rel=["']preconnect["'][^>]*cdn\.jsdelivr\.net""", head, re.I):
            errors.append(f"{page}: missing jsDelivr preconnect")

    for script_tag in re.findall(r"<script\b[^>]*src=[\"'][^\"']+[\"'][^>]*>", source, re.I):
        if any(name in script_tag for name in ("marketplace-upgrade.js", "inner-pages.js", "profile-menu.js")):
            if not re.search(r"\bdefer\b", script_tag, re.I):
                errors.append(f"{page}: shared local script should be deferred")

if len(titles) != len(set(titles)):
    errors.append("Public page titles must be unique")
if len(descriptions) != len(set(descriptions)):
    errors.append("Public page meta descriptions must be unique")

try:
    root = ET.parse("sitemap.xml").getroot()
    ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    urls = [node.text.strip() for node in root.findall("sm:url/sm:loc", ns) if node.text]
    if len(urls) != len(set(urls)):
        errors.append("sitemap.xml contains duplicate URLs")
    for page in PUBLIC_PAGES:
        expected = BASE + ("/" if page == "index.html" else "/" + page)
        if expected not in urls:
            errors.append(f"sitemap.xml missing {expected}")
    for url in urls:
        if not url.startswith(BASE + "/") and url != BASE + "/":
            errors.append(f"sitemap.xml contains unexpected host: {url}")
        if any(url.endswith("/" + private_page) for private_page in PRIVATE_URLS):
            errors.append(f"sitemap.xml contains private page: {url}")
except (ET.ParseError, OSError) as exc:
    errors.append(f"Invalid sitemap.xml: {exc}")

robots_path = Path("robots.txt")
if not robots_path.is_file():
    errors.append("robots.txt is missing")
else:
    robots = robots_path.read_text(encoding="utf-8")
    if "Sitemap: " + BASE + "/sitemap.xml" not in robots:
        errors.append("robots.txt must reference the canonical sitemap")
    if LEGACY_HOST in robots:
        errors.append("robots.txt still references the legacy GitHub Pages host")
    for private_page in PRIVATE_URLS:
        if f"Disallow: /{private_page}" not in robots:
            errors.append(f"robots.txt must disallow private workspace: {private_page}")

# Keep shared front-end assets small enough to avoid unbounded growth.
asset_budgets = {
    "veblixa-ux.css": 4_000,
    "marketplace-upgrade.css": 30_000,
    "marketplace-upgrade.js": 32_000,
    "seo.js": 2_000,
}
for asset, limit in asset_budgets.items():
    asset_path = Path(asset)
    if not asset_path.is_file():
        errors.append(f"Missing shared asset: {asset}")
    elif asset_path.stat().st_size > limit:
        errors.append(f"{asset} exceeds the {limit}-byte performance budget")

if errors:
    print("\n".join("ERROR: " + item for item in errors))
    raise SystemExit(1)

print(
    f"SEO/performance checks passed: {len(PUBLIC_PAGES)} public pages, unique metadata, "
    "custom-domain canonicals, valid JSON-LD, responsive image hints, resource hints, "
    "sitemap, robots and shared-asset budgets"
)
