from pathlib import Path
import re
import xml.etree.ElementTree as ET

BASE = "https://ashkan1390iiii-crypto.github.io"
PUBLIC_PAGES = [
    "index.html", "services.html", "portfolio.html", "pricing.html",
    "compare.html", "calculator.html", "consultation.html", "extras.html",
    "articles.html", "faq.html", "tools.html", "contact.html",
    "terms.html", "privacy.html",
]

errors = []
for page in PUBLIC_PAGES:
    path = Path(page)
    if not path.is_file():
        errors.append(f"Missing public page: {page}")
        continue
    source = path.read_text(encoding="utf-8")
    head = source.split("</head>", 1)[0]
    checks = {
        "title": r"""<title>\s*[^<]+</title>""",
        "meta description": r"""<meta\s+name=["']description["']""",
        "canonical": r"""<link\s+rel=["']canonical["']""",
        "Open Graph title": r"""<meta\s+property=["']og:title["']""",
        "Open Graph URL": r"""<meta\s+property=["']og:url["']""",
        "Open Graph image": r"""<meta\s+property=["']og:image["']""",
        "Twitter card": r"""<meta\s+name=["']twitter:card["']""",
        "Twitter image": r"""<meta\s+name=["']twitter:image["']""",
    }
    for label, pattern in checks.items():
        if not re.search(pattern, head, re.I):
            errors.append(f"{page}: missing {label}")

    canonical = re.search(r"""<link\s+rel=["']canonical["']\s+href=["']([^"']+)""", head, re.I)
    expected = BASE + ("/" if page == "index.html" else "/" + page)
    if canonical and canonical.group(1).rstrip("/") != expected.rstrip("/"):
        errors.append(f"{page}: canonical should be {expected}")

    if not re.search(r'application/ld\+json', head, re.I):
        errors.append(f"{page}: missing structured data (JSON-LD)")
    if not re.search(r"<h1\\b", source, re.I):
        errors.append(f"{page}: missing primary H1 heading")

    for tag in re.findall(r"<img\b[^>]*>", source, re.I | re.S):
        if not re.search(r"\balt\s*=", tag, re.I):
            errors.append(f"{page}: image missing alt text")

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
except (ET.ParseError, OSError) as exc:
    errors.append(f"Invalid sitemap.xml: {exc}")

robots_path = Path("robots.txt")
if not robots_path.is_file() or "Sitemap: " + BASE + "/sitemap.xml" not in robots_path.read_text(encoding="utf-8"):
    errors.append("robots.txt must reference the canonical sitemap")

if errors:
    print("\n".join("ERROR: " + item for item in errors))
    raise SystemExit(1)

print(f"SEO checks passed: {len(PUBLIC_PAGES)} public pages, social metadata, JSON-LD, image alt text and sitemap.xml")
