from pathlib import Path
import re
import sys

errors=[]
html=list(Path('.').glob('*.html'))
js=list(Path('.').glob('*.js'))
all_sources=[*html,*js]

for path in all_sources:
    source=path.read_text(encoding='utf-8',errors='replace')
    if re.search(r'service_role|SUPABASE_SERVICE_ROLE|sb_secret_',source,re.I):
        errors.append(f'{path}: service-role or secret Supabase credential found in client source')
    if re.search(r'Auth session missing!',source):
        errors.append(f'{path}: raw guest auth error must not be shown to visitors')

for path in all_sources:
    source=path.read_text(encoding='utf-8',errors='replace')
    for table in ('telegram_accounts','telegram_link_codes'):
        if re.search(rf"from\(\s*['\"]{table}['\"]\s*\)",source):
            errors.append(f'{path}: direct client query to internal {table} is forbidden; use the Edge Function')

contact=Path('contact.html').read_text(encoding='utf-8')
if re.search(r'\b(?:tel|mailto):',contact,re.I):
    errors.append('contact.html: unverified public phone/email link must not be published')
if 'telephone' in contact:
    errors.append('contact.html: unverified telephone structured data must not be published')

analytics=Path('analytics.js').read_text(encoding='utf-8')
if re.search(r"VEBLIXA_ANALYTICS_ID\s*=\s*['\"]G-[A-Z0-9]+",analytics,re.I):
    errors.append('analytics.js: do not commit a hardcoded Analytics Measurement ID')

mfa=Path('mfa-account.js').read_text(encoding='utf-8')
auth=Path('auth.html').read_text(encoding='utf-8')
for required,path in [
    ('auth.mfa.enroll','mfa-account.js'),
    ('auth.mfa.verify','mfa-account.js'),
    ('auth.mfa.unenroll','mfa-account.js'),
    ('auth.mfa.challenge','auth.html'),
    ('auth.mfa.getAuthenticatorAssuranceLevel','auth.html'),
]:
    source=mfa if path=='mfa-account.js' else auth
    if required not in source:
        errors.append(f'{path}: missing required MFA operation {required}')

if errors:
    print('\n'.join('ERROR: '+item for item in errors))
    sys.exit(1)
print(f'Security integrity checks passed: {len(all_sources)} client assets scanned; MFA, credential exposure and internal-table guards are present.')
