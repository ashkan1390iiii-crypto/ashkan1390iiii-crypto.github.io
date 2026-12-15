(()=>{'use strict';
const p=(location.pathname.split('/').pop()||'index.html').toLowerCase();
const light=new Set(['pricing.html','compare.html','cart.html','payment.html','payment-return.html','auth.html','account.html','tracking.html','tickets.html','consultation.html','contact.html','calculator.html','admin.html','admin-suite.html','admin-tools.html','invoice.html','order-details.html','order.html','refund-request.html','telegram-connect.html','offline.html','checkout.html','booking.html','order.html','reset-password.html']);
const dark=new Set(['index.html','services.html','portfolio.html','about.html','articles.html','blog.html','faq.html','tools.html','extras.html','reviews.html','terms.html','privacy.html','preview.html','avid.html','site-builder.html','ai-assistant.html','builder.html','page.html','autonovin.html','daneshyar.html','dorsabeauty.html','kafino.html','khanehplus.html','mazedar.html','melkava.html','sabzineh.html','safarino.html','studioframe.html','techland.html','webnova.html']);
const surface=light.has(p)?'light':'dark';
document.documentElement.setAttribute('data-vx-surface',surface);
document.documentElement.setAttribute('data-vx-theme-version','1');
})();