import { chromium } from 'playwright';

const baseURL = process.env.BASE_URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch({ headless: true });
const failures = [];
const check = (condition, message) => {
  if (!condition) throw new Error(message);
};
async function openPage(viewport, path) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: `window.supabase={createClient:()=>({auth:{getUser:async()=>({data:{user:null},error:null}),getSession:async()=>({data:{session:window.__mockAuthSession?{access_token:'test-token'}:null},error:null}),signUp:async()=>({data:{user:{id:'test-user'},session:null},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe:()=>{}}}}),signInWithPassword:async()=>window.__mockAuthFail?({data:{},error:{message:'Failed to fetch'}}):({data:{user:{id:'test-user'},session:{access_token:'test'}} ,error:null}),mfa:{getAuthenticatorAssuranceLevel:async()=>({data:{currentLevel:'aal1',nextLevel:'aal1'},error:null}),listFactors:async()=>({data:{totp:[]},error:null}),challenge:async()=>({data:{id:'test-challenge'},error:null}),verify:async()=>({data:{},error:null}),enroll:async()=>({data:{id:'test-factor',totp:{qr_code:'',secret:''}},error:null}),unenroll:async()=>({data:{},error:null})}},from:()=>{const q={select(){return this},eq(){return this},order(){return this},limit(){return this},insert(){return this},update(){return this},delete(){return this},single:async()=>({data:{id:'test-ticket'},error:null}),maybeSingle:async()=>({data:null,error:null}),then(resolve,reject){return Promise.resolve({data:[],error:null}).then(resolve,reject)}};return q},rpc:async(name)=>name==='track_order'?({data:null,error:null}):({data:null,error:null}),storage:{from:()=>({createSignedUrl:async()=>({data:null,error:null}),upload:async()=>({data:{path:'test-file'},error:null})})}})};`
    })
  );
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.route('https://fonts.gstatic.com/**', route => route.abort());
  await page.goto(`${baseURL}/${path}`, { waitUntil: 'domcontentloaded' });
  return { context, page, pageErrors };
}
async function testBuilder(viewport, label) {
  const { context, page, pageErrors } = await openPage(viewport, 'site-builder.html');
  try {
    await page.locator('#preview').waitFor();
    check(await page.locator('html').getAttribute('dir') === 'rtl', 'Builder must be RTL');
    check((await page.title()).includes('سایت‌ساز'), 'Builder title is missing');
    await page.locator('#siteName').fill('<img src=x onerror=alert(1)>');
    await page.locator('#headline').fill('عنوان آزمایشی');
    const frame = page.frameLocator('#preview');
    check((await frame.locator('h1').innerText()).includes('عنوان آزمایشی'), 'Live preview did not update');
    check(await frame.locator('img').count() === 0, 'User text was not safely escaped');
    await page.locator('[data-template="store"]').click();
    check(await page.locator('[data-template="store"]').getAttribute('aria-pressed') === 'true', 'Template selection failed');
    await page.locator('#saveDraft').click();
    const draft = await page.evaluate(() => JSON.parse(localStorage.getItem('mw-site-builder-draft')));
    check(draft && draft.template === 'store', 'Local draft did not save');
    check(await page.locator('#cloudProjects a').getAttribute('href') === 'auth.html?next=site-builder.html', 'Signed-out cloud save login link is missing');
    const dimensions = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: window.innerWidth }));
    check(dimensions.width <= dimensions.viewport, `Horizontal overflow at ${label}: ${JSON.stringify(dimensions)}`);
    check(pageErrors.length === 0, `Browser errors in builder at ${label}: ${pageErrors.join('; ')}`);
    console.log(`PASS builder ${label}`);
  } finally {
    await context.close();
  }
}
async function testVeblixaBuilder(viewport, label) {
  const { context, page, pageErrors } = await openPage(viewport, 'builder.html');
  try {
    page.on('dialog', dialog => dialog.type() === 'prompt' ? dialog.accept('صفحه آزمایشی') : dialog.accept());
    await page.locator('#preview').waitFor();
    check(await page.locator('html').getAttribute('dir') === 'rtl', 'Veblixa builder must be RTL');
    await page.locator('#newProject').click();
    await page.locator('[data-preview="mobile"]').click();
    check(await page.locator('#previewFrame').evaluate(node => node.classList.contains('preview-frame-mobile')), 'Mobile preview mode did not activate');
    await page.locator('[data-preview="tablet"]').click();
    check(await page.locator('#previewFrame').evaluate(node => node.classList.contains('preview-frame-tablet')), 'Tablet preview mode did not activate');
    await page.locator('[data-preview="desktop"]').click();
    check(!(await page.locator('#previewFrame').evaluate(node => node.classList.contains('preview-frame-mobile') || node.classList.contains('preview-frame-tablet'))), 'Desktop preview mode did not reset the frame');
    await page.locator('#projectName').fill('پروژه آزمایشی وب‌ساز');
    await page.locator('#templateChoice').selectOption('shop');
    await page.locator('#applyTemplate').click();
    check(await page.locator('#blockList .block').count() === 5, 'Shop template must create five sections');

    const beforeDuplicate = await page.locator('#blockList .block').count();
    await page.locator('#blockList .block').first().locator('button[aria-label="ساخت نسخه مشابه"]').click();
    check(await page.locator('#blockList .block').count() === beforeDuplicate + 1, 'Section duplication did not work');

    {
      const before = await page.locator('#blockList .block').evaluateAll(nodes => nodes.map(node => node.dataset.blockId));
      await page.locator('#blockList .block').first().locator('button[aria-label="انتقال به پایین"]').click();
      const after = await page.locator('#blockList .block').evaluateAll(nodes => nodes.map(node => node.dataset.blockId));
      check(before.join('|') !== after.join('|'), 'Section move controls did not change the order');
      check(await page.locator('#blockList .block').count() === beforeDuplicate + 1, 'Section move controls changed the section count');
    }

    await page.locator('#addPage').click();
    check(await page.locator('#pageSelect option').count() === 2, 'Adding a page did not create a second page');
    await page.locator('#renamePage').click();
    check((await page.locator('#pageSelect').inputValue()).length > 0, 'Page rename did not retain an active page');
    await page.locator('#deletePage').click();
    check(await page.locator('#pageSelect option').count() === 1, 'Deleting a page did not restore one page');

    await page.locator('[data-add="gallery"]').click();
    await page.locator('#editBody').fill('https://example.com/a.jpg\njavascript:alert(1)\nhttps://example.com/b.jpg');
    check(await page.locator('#preview .gallery-grid img').count() === 2, 'Gallery must render only safe HTTPS images');

    await page.locator('[data-add="form"]').click();
    await page.locator('#editFormEmail').fill('hello@example.com');
    check((await page.locator('#preview .builder-contact-form').getAttribute('action')).includes('mailto:hello@example.com'), 'Contact form mailto target was not applied');

    await page.locator('#seoAuditBtn').click();
    check((await page.locator('#seoAuditResult').innerText()).includes('نتیجه:'), 'SEO audit did not run');
    await page.locator('#qaBtn').click();
    check((await page.locator('#qaResult').innerText()).includes('نتیجه کنترل'), 'Quality audit did not run');

    await page.locator('#seoBaseUrl').fill('https://example.com');
    const sitemapDownload = page.waitForEvent('download');
    await page.locator('#sitemapBtn').click();
    check((await sitemapDownload).suggestedFilename() === 'sitemap.xml', 'Sitemap download did not start');

    const htmlDownload = page.waitForEvent('download');
    await page.locator('#downloadHtml').click();
    check((await htmlDownload).suggestedFilename().endsWith('.html'), 'HTML export did not start');

    const dimensions = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: window.innerWidth }));
    check(dimensions.width <= dimensions.viewport, `Horizontal overflow in Veblixa builder at ${label}: ${JSON.stringify(dimensions)}`);
    check(pageErrors.length === 0, `Browser errors in Veblixa builder at ${label}: ${pageErrors.join('; ')}`);
    console.log(`PASS Veblixa builder ${label}`);
  } finally {
    await context.close();
  }
}
async function testAssistant(viewport, label) {
  const { context, page, pageErrors } = await openPage(viewport, 'ai-assistant.html');
  try {
    await page.evaluate(() => { window.__mockAuthSession = true; });
    await page.route('https://oczpjbwwogsydzkouxtj.supabase.co/functions/v1/veblixa-ai-assistant', route =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, text: 'پیشنهاد فروشگاهی برای فروشگاه آنلاین. نیاز آزمایشی ثبت شد.' })
      })
    );
    check(await page.locator('html').getAttribute('dir') === 'rtl', 'Assistant must be RTL');
    await page.locator('#kind').selectOption('فروشگاهی');
    await page.locator('#goal').selectOption('افزایش فروش و دریافت سفارش');
    await page.locator('#features').selectOption('ترکیبی از همه امکانات');
    await page.locator('#notes').fill('<script>unsafe()</script> نیاز آزمایشی');
    await page.locator('#generate').click();
    await page.waitForFunction(() => document.querySelector('#result')?.textContent.includes('فروشگاهی'));
    const result = await page.locator('#result').innerText();
    check(result.includes('فروشگاهی') && result.includes('فروشگاه') && result.includes('نیاز آزمایشی'), 'Assistant did not generate expected project plan');
    check(await page.locator('#result script').count() === 0, 'Assistant rendered user notes as HTML');
    const dimensions = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: window.innerWidth }));
    check(dimensions.width <= dimensions.viewport, `Horizontal overflow at ${label}: ${JSON.stringify(dimensions)}`);
    check(pageErrors.length === 0, `Browser errors in assistant at ${label}: ${pageErrors.join('; ')}`);
    console.log(`PASS assistant ${label}`);
  } finally {
    await context.close();
  }
}
async function testAuth(viewport, label) {
  const { context, page, pageErrors } = await openPage(viewport, 'auth.html?next=site-builder.html');
  try {
    check(await page.locator('html').getAttribute('dir') === 'rtl', 'Auth page must be RTL');
    await page.locator('#email').fill('not-an-email');
    await page.locator('#password').fill('short');
    await page.locator('#loginButton').click();
    check((await page.locator('#message').innerText()).includes('ایمیل معتبر'), 'Auth form validation did not run');
    await page.locator('#email').fill('customer@example.com');
    await page.locator('#password').fill('a-secure-test-password');
    await page.locator('#signupButton').click();
    check((await page.locator('#message').innerText()).includes('ایمیلت را'), 'Signup success message is missing');
    await page.evaluate(() => { window.__mockAuthFail = true; });
    await page.locator('#loginButton').click();
    check((await page.locator('#message').innerText()).includes('ارتباط با سرویس ورود'), 'Network error was not translated to a helpful message');
    await page.evaluate(() => { window.__mockAuthFail = false; });
    await page.locator('#loginButton').click();
    await page.waitForURL('**/site-builder.html');
    check(pageErrors.length === 0, `Browser errors in auth at ${label}: ${pageErrors.join('; ')}`);
    console.log(`PASS auth ${label}`);
  } finally {
    await context.close();
  }
}
async function testProfileNavigation(viewport, label) {
  const { context, page, pageErrors } = await openPage(viewport, 'tickets.html');
  try {
    const summary = page.locator('.market-account-menu > summary');
    await summary.waitFor();
    check((await summary.innerText()).trim() === 'ح', 'Profile avatar fallback is missing');
    await summary.click();
    const panel = page.locator('.market-account-panel');
    check(await panel.isVisible(), 'Profile menu did not open');
    const menuText = await panel.innerText();
    check(menuText.includes('ثبت سفارش جدید') && menuText.includes('کد تخفیف') && menuText.includes('تنظیمات امنیتی'), 'Profile actions are missing');
    const bounds = await panel.boundingBox();
    check(bounds && bounds.x >= 0 && bounds.x + bounds.width <= viewport.width, 'Profile menu extends beyond the viewport');
    const dimensions = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: window.innerWidth }));
    check(dimensions.width <= dimensions.viewport, `Horizontal overflow at ${label}: ${JSON.stringify(dimensions)}`);
    check(pageErrors.length === 0, `Browser errors in profile at ${label}: ${pageErrors.join('; ')}`);
    console.log(`PASS profile navigation ${label}`);
  } finally {
    await context.close();
  }
}
async function testCoreButtons(viewport, label) {
  const { context, page, pageErrors } = await openPage(viewport, 'index.html');
  try {
    const profileMenu = page.locator('.market-account-menu');
    await profileMenu.locator('summary').click();
    const themeButton = page.locator('.market-account-theme');
    check(await themeButton.isVisible(), 'Theme setting is missing from the customer profile menu');
    await themeButton.click();
    check((await page.locator('#themeButton').getAttribute('title')).startsWith('تم فعلی:'), `Theme button did not update its state at ${label}`);

    const firstFaq = page.locator('.faq-q').first();
    const faq = firstFaq.locator('xpath=..');
    const before = await faq.getAttribute('class');
    await firstFaq.click();
    check((await faq.getAttribute('class')).includes('active') !== (before || '').includes('active'), `FAQ button did not toggle at ${label}`);

    if (viewport.width <= 600) {
      const menuToggle = page.locator('#menuToggle');
      const megaMenu = page.locator('.market-square-menu-panel');
      await menuToggle.click();
      check(await menuToggle.getAttribute('aria-expanded') === 'true', 'Mobile navigation did not open');
      check(await megaMenu.isVisible(), 'Mobile navigation panel is not visible');
      await menuToggle.click();
      check(await menuToggle.getAttribute('aria-expanded') === 'false', 'Mobile navigation did not close');
    }

    const dimensions = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: window.innerWidth }));
    check(dimensions.width <= dimensions.viewport, `Horizontal overflow at ${label}: ${JSON.stringify(dimensions)}`);
    check(pageErrors.length === 0, `Browser errors in core buttons at ${label}: ${pageErrors.join('; ')}`);
    console.log(`PASS core buttons ${label}`);
  } finally {
    await context.close();
  }
}
async function testCustomerFlows(viewport, label) {
  const { context, page, pageErrors } = await openPage(viewport, 'index.html');
  try {
    await page.locator('#chatLauncher').click();
    check(await page.locator('#chatLauncher').getAttribute('aria-expanded') === 'true', 'Support chat did not open');
    check(await page.locator('#chatPanel').evaluate(node => node.classList.contains('open')), 'Support chat panel is not visible');

    await page.locator('[data-bot-topic="price"]').click();
    check((await page.locator('#supportBotReply').innerText()).includes('هزینه طراحی'), 'Support bot price shortcut did not respond');

    await page.locator('#chatLauncher').click();
    check(await page.locator('#chatLauncher').getAttribute('aria-expanded') === 'false', 'Support chat did not close');

    const dimensions = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: window.innerWidth }));
    check(dimensions.width <= dimensions.viewport, `Horizontal overflow at ${label}: ${JSON.stringify(dimensions)}`);
    check(pageErrors.length === 0, `Browser errors in home customer flows at ${label}: ${pageErrors.join('; ')}`);
  } finally {
    await context.close();
  }

  const calculator = await openPage(viewport, 'calculator.html');
  try {
    await calculator.page.locator('#calculatePrice').click();
    check((await calculator.page.locator('#priceEstimate').innerText()).includes('امتیاز پیچیدگی پروژه:'), 'Price calculator did not produce an estimate');
    check(calculator.pageErrors.length === 0, `Browser errors on calculator page at ${label}: ${calculator.pageErrors.join('; ')}`);
  } finally {
    await calculator.context.close();
  }

  const order = await openPage(viewport, 'order.html');
  try {
    check(await order.page.locator('#loginNotice').isVisible(), 'Signed-out order page must show the login prompt');
    check(await order.page.locator('#checkoutForm').isHidden(), 'Order form must stay hidden while signed out');
    check(order.pageErrors.length === 0, `Browser errors on order page at ${label}: ${order.pageErrors.join('; ')}`);
  } finally {
    await order.context.close();
  }

  const tracking = await openPage(viewport, 'tracking.html');
  try {
    await tracking.page.locator('#trackingCode').fill('TEST-NOT-FOUND');
    await tracking.page.locator('#trackBtn').click();
    check((await tracking.page.locator('#trackMessage').innerText()).includes('پیدا نشد'), 'Tracking page did not show a not-found result for an unknown test code');
    check(tracking.pageErrors.length === 0, `Browser errors on tracking page at ${label}: ${tracking.pageErrors.join('; ')}`);
  } finally {
    await tracking.context.close();
  }

  const tickets = await openPage(viewport, 'tickets.html');
  try {
    check(await tickets.page.locator('#loginNotice').isVisible(), 'Tickets page must explain that sign-in is required');
    check(await tickets.page.locator('#ticketForm').isHidden(), 'Ticket form must stay hidden while signed out');
    check(tickets.pageErrors.length === 0, `Browser errors on tickets page at ${label}: ${tickets.pageErrors.join('; ')}`);
  } finally {
    await tickets.context.close();
  }
  console.log(`PASS customer flows ${label}`);
}
async function testDedicatedPages(viewport, label) {
  const routes = [
    ['services.html', '#services'],
    ['portfolio.html', '#portfolio'],
    ['pricing.html', '#pricing'],
    ['calculator.html', '#calculator'],
    ['order.html', '#order'],
    ['tracking.html', '#tracking'],
    ['articles.html', '#blog'],
    ['consultation.html', '#consultation'],
    ['extras.html', '#extras'],
    ['faq.html', '#faq'],
    ['preview.html', '#preview']
  ];
  for (const [path, selector] of routes) {
    const { context, page, pageErrors } = await openPage(viewport, path);
    try {
      const section = page.locator(selector);
      check(await section.isVisible(), `Dedicated section ${selector} is hidden on ${path} at ${label}`);
      check(await page.locator('#innerPageTitle').isVisible(), `Page heading is missing on ${path}`);
      const visibleSections = await page.locator('main > section').evaluateAll(nodes =>
        nodes.filter(node => getComputedStyle(node).display !== 'none' && !node.hidden).length
      );
      check(visibleSections >= 1, `Page content was not restored on ${path}`);
      if (path === 'order.html') check(await page.locator('#loginNotice').isVisible(), 'Order page must show its sign-in prompt');
      if (path === 'tracking.html') check(await page.locator('#trackForm').isVisible(), 'Tracking form is hidden');
      if (path === 'calculator.html') check(await page.locator('#calculatePrice').isVisible(), 'Calculator action is hidden');
      if (path === 'consultation.html') check(await page.locator('#consultationForm').isVisible(), 'Consultation form is hidden');
      if (path === 'faq.html') check(await page.locator('.faq-q').first().isVisible(), 'FAQ controls are hidden');
      if (path === 'portfolio.html') {
        const filters = page.locator('#portfolioFilters [data-filter]');
        const cards = page.locator('#portfolioSamples [data-category]');
        check(await filters.count() === 10, 'Portfolio category filters are missing');
        check(await cards.count() === 13, 'Portfolio should contain 13 sample cards');
        await page.locator('#portfolioFilters [data-filter="education"]').click();
        check(await cards.evaluateAll(nodes => nodes.filter(node => !node.hidden).length) === 1, 'Education filter did not isolate its sample');
        check(await page.locator('#portfolioSamples [data-category="education"]').first().isVisible(), 'Education samples are hidden after filtering');
        await page.locator('#portfolioFilters [data-filter="food"]').click();
        check(await cards.evaluateAll(nodes => nodes.filter(node => !node.hidden).length) === 2, 'Food filter did not isolate its samples');
        await page.locator('#portfolioFilters [data-filter="all"]').click();
        check(await cards.evaluateAll(nodes => nodes.filter(node => !node.hidden).length) === 13, 'All filter did not restore portfolio samples');
      }
      if (path === 'preview.html') check(await page.locator('#livePreview').isVisible(), 'Preview tool is hidden');
      const dimensions = await page.evaluate(() => {
        const viewport = window.innerWidth;
        const offenders = [...document.querySelectorAll('body *')]
          .filter(node => {
            const style = getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden') return false;
            const rect = node.getBoundingClientRect();
            return rect.width > 0 && (rect.right > viewport + 1 || rect.left < -1);
          })
          .map(node => {
            const rect = node.getBoundingClientRect();
            return {
              element: node.tagName.toLowerCase(),
              id: node.id || '',
              className: typeof node.className === 'string' ? node.className.slice(0, 100) : '',
              left: Math.round(rect.left * 10) / 10,
              right: Math.round(rect.right * 10) / 10,
              width: Math.round(rect.width * 10) / 10,
              scrollWidth: node.scrollWidth
            };
          })
          .sort((a, b) => b.right - a.right)
          .slice(0, 12);
        return {
          width: document.documentElement.scrollWidth,
          bodyWidth: document.body.scrollWidth,
          viewport,
          offenders
        };
      });
      check(dimensions.width <= dimensions.viewport, `Horizontal overflow on ${path} at ${label}: ${JSON.stringify(dimensions)}`);
      check(pageErrors.length === 0, `Browser errors on ${path} at ${label}: ${pageErrors.join('; ')}`);
    } finally {
      await context.close();
    }
  }
  console.log(`PASS dedicated page content ${label}`);
}
try {
  await testCoreButtons({ width: 1365, height: 900 }, 'desktop');
  await testCoreButtons({ width: 390, height: 844 }, 'mobile');
  await testCustomerFlows({ width: 1365, height: 900 }, 'desktop');
  await testCustomerFlows({ width: 390, height: 844 }, 'mobile');
  await testProfileNavigation({ width: 1365, height: 900 }, 'desktop');
  await testDedicatedPages({ width: 1365, height: 900 }, 'desktop');
  await testProfileNavigation({ width: 390, height: 844 }, 'mobile');
  await testDedicatedPages({ width: 390, height: 844 }, 'mobile');
  await testAuth({ width: 1365, height: 900 }, 'desktop');
  await testAuth({ width: 390, height: 844 }, 'mobile');
  await testVeblixaBuilder({ width: 1365, height: 900 }, 'desktop');
  await testVeblixaBuilder({ width: 390, height: 844 }, 'mobile');
  await testBuilder({ width: 1365, height: 900 }, 'desktop');
  await testBuilder({ width: 390, height: 844 }, 'mobile');
  await testAssistant({ width: 1365, height: 900 }, 'desktop');
  await testAssistant({ width: 390, height: 844 }, 'mobile');
  console.log('All browser smoke tests passed.');
} catch (error) {
  failures.push(error);
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser.close();
}
