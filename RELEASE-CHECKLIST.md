# Veblixa release checklist

Before publishing a release:

1. Run `python3 tests/site-integrity.py`, `python3 tests/seo-integrity.py`, and `python3 tests/security-integrity.py`.
2. Confirm `manifest.webmanifest`, `sw.js`, `logo.svg`, `icon.svg`, and the current app icon are present.
3. Check the homepage at 320px, 390px, and desktop widths; verify header, footer, menu, chat launcher, and no horizontal overflow.
4. Test the order path: services → cart → authentication → order → order details. Test empty cart, stale service, invalid coupon, duplicate submit, and signed-out redirect.
5. If core assets changed, increment the service-worker cache version and confirm every `CORE` path returns HTTP 200.
6. Confirm `sitemap.xml` and `robots.txt` contain only intended public URLs.
7. Verify the GitHub Pages deployment and check the live domain after propagation.

## Rollback

Use `git revert <commit>` for a targeted rollback, then push `main`. Avoid rewriting published history. For Supabase changes, export or record the SQL/function migration separately before deployment; the static Git repository is not a substitute for a database backup.

## Backup policy

GitHub history is the source backup for static files. Database data, storage objects, secrets, DNS, Supabase functions, and payment configuration must be backed up/exported separately and documented before production changes.
