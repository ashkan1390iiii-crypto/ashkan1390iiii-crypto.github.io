# راهنمای اتصال سرویس‌های خارجی Veblixa

این فایل فقط مراحل اتصال سرویس‌های واقعی را ثبت می‌کند. هیچ Client Secret، SMTP credential یا Measurement ID در مخزن قرار نمی‌گیرد.

## Google OAuth

1. در Google Cloud Console یک OAuth Client از نوع **Web application** بسازید.
2. در Supabase project با شناسه `oczpjbwwogsydzkouxtj`، مسیر Authentication → Providers → Google را باز کنید.
3. Client ID و Client Secret واقعی را همان‌جا وارد و Provider را فعال کنید.
4. آدرس callback ارائه‌شده توسط Supabase را دقیقاً در بخش Authorized redirect URIs گوگل ثبت کنید.
5. دامنه‌های `https://veblixa.ir` و آدرس محلی موردنیاز را در بخش Authorized JavaScript origins ثبت کنید.
6. پس از فعال‌سازی، دکمه «ورود با Google» در `auth.html` آماده استفاده است و مسیر بازگشت را با پارامتر `next` امن‌سازی می‌کند.

## ایمیل‌های Auth و پشتیبانی

ارسال لینک تأیید حساب، بازیابی رمز و تغییر ایمیل از Supabase Auth استفاده می‌کند. برای محیط واقعی:

- یک SMTP provider واقعی در تنظیمات Auth انتخاب و credentialهای آن را فقط در داشبورد/secret manager وارد کنید.
- آدرس فرستنده و دامنه ارسال را تأیید کنید.
- قالب‌های تأیید، بازیابی و تغییر ایمیل را با نام برند Veblixa تنظیم کنید.
- بدون provider واقعی، سایت فقط پیام عمومی و غیرادعایی نمایش می‌دهد و وضعیت «ارسال موفق ایمیل» را جعل نمی‌کند.

فرم تماس عمومی به‌جای نمایش شماره یا ایمیل تأییدنشده، کاربر واردشده را به سامانه تیکت هدایت می‌کند.

## Google Analytics و conversion tracking

`analytics.js` لایه tracking را آماده کرده است اما `window.VEBLIXA_ANALYTICS_ID` عمداً خالی است. پس از ساخت property واقعی، فقط Measurement ID معتبر با الگوی `G-...` را از طریق تنظیمات استقرار یا یک فایل پیکربندی خارج از مخزن تزریق کنید. رویدادهای پایه شامل `cta_click` و `form_submit` هستند.

تا پیش از ثبت شناسه واقعی، هیچ درخواست Google Analytics از سایت ارسال نمی‌شود.

## MFA

تأیید دومرحله‌ای TOTP در صفحه حساب پیاده‌سازی شده است و از APIهای استاندارد Supabase Auth برای enrollment، challenge، verify و unenroll استفاده می‌کند. فعال‌سازی نیازمند اقدام خود کاربر برای اسکن QR و واردکردن کد Authenticator است؛ بنابراین عامل کاربر بدون تأیید او ثبت نمی‌شود.
