(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s);
const pageLinks=[['صفحه اصلی','index.html'],['خانه','index.html'],['سایت‌ساز آنلاین','site-builder.html'],['دستیار هوشمند','ai-assistant.html'],['خدمات','services.html'],['طراحی سایت','services.html'],['نمونه‌کارها','portfolio.html'],['تعرفه‌ها','pricing.html'],['قیمت','calculator.html'],['محاسبه قیمت','calculator.html'],['ثبت سفارش','cart.html'],['سفارش','cart.html'],['پیگیری سفارش','tracking.html'],['پیگیری','tracking.html'],['پروفایل','account.html'],['حساب کاربری','account.html'],['ورود','auth.html'],['ابزارها','tools.html'],['مقالات','articles.html'],['وبلاگ','blog.html'],['پرسش‌های متداول','faq.html'],['سوالات','faq.html'],['مقایسه','compare.html'],['مشاوره','consultation.html'],['تماس','contact.html'],['پشتیبانی','tickets.html'],['تیکت','tickets.html']];
function addSearch(){
 const nav=$('.nav'),actions=nav&&$('.actions',nav),slot=nav&&$('.market-search-slot',nav);if(!nav||(!actions&&!slot)||$('.market-search',nav))return;
 const wrap=document.createElement('form');wrap.className='market-search';wrap.setAttribute('role','search');
 const input=document.createElement('input');input.type='search';input.placeholder='جست‌وجوی بخش‌های سایت…';input.setAttribute('aria-label','جست‌وجوی بخش‌های سایت');input.maxLength=60;
 const button=document.createElement('button');button.type='submit';button.textContent='بگرد';
 wrap.append(input,button);wrap.addEventListener('submit',e=>{e.preventDefault();const q=input.value.trim().toLocaleLowerCase('fa');if(!q)return;const found=pageLinks.find(x=>x[0].toLocaleLowerCase('fa').includes(q));if(found)location.href=found[1];else{const target=document.querySelector('main,section');if(target){target.scrollIntoView({behavior:'smooth'});input.value='';input.placeholder='بخش موردنظر پیدا نشد';}}});
 if(slot)slot.append(wrap);else nav.insertBefore(wrap,actions);
}

function addHeaderAccountMenu(){
 const nav=$('.nav'),actions=nav&&$('.actions',nav);
 if(!actions||$('.market-account-menu',actions))return;
 const legacyMenu=$('.profile-menu',actions);if(legacyMenu)legacyMenu.remove();
 const authLink=$('#authLink',actions),accountLink=$('#accountLink',actions),themeButton=$('#themeButton',actions);
 if(accountLink)accountLink.remove();
 if(themeButton)themeButton.hidden=true;
 const menu=document.createElement('details');menu.className='market-account-menu';
 const summary=document.createElement('summary');summary.setAttribute('aria-label','باز کردن پروفایل مشتری');
 summary.innerHTML='<span class="market-account-avatar"><img class="market-account-photo" alt="" hidden><span class="market-account-initial">ح</span></span>';
 const avatarImage=summary.querySelector('.market-account-photo'),avatarInitial=summary.querySelector('.market-account-initial');
 const list=document.createElement('div');list.className='market-account-panel';list.setAttribute('aria-label','منوی پروفایل مشتری');
 const heading=document.createElement('strong');heading.className='market-account-heading';heading.textContent='پروفایل مشتری';list.append(heading);
 if(authLink){authLink.classList.remove('btn','small','ghost');authLink.classList.add('market-account-login');authLink.textContent='ورود / ثبت‌نام';list.append(authLink);}
 else{const login=document.createElement('a');login.href='auth.html';login.className='market-account-login';login.textContent='ورود / ثبت‌نام';list.append(login);}
 const links=[
  ['نمای کلی پروفایل','account.html','♙'],['ثبت سفارش جدید','cart.html','＋'],
  ['کد تخفیف مشتریان','account.html#profileDiscount','٪'],['سفارش‌های من','account.html#ordersList','▤'],
  ['پیگیری سفارش','tracking.html','⌕'],['تیکت‌ها و پشتیبانی','account.html#ticketsList','؟'],
  ['اطلاعات شخصی','account.html#profileSettings','♧'],['تنظیمات امنیتی','account.html#securitySettings','◈'],
  ['تغییر ایمیل','account.html#emailSettings','✉'],
  ['رزروهای مشاوره','account.html#myBookings','◷'],['خروج از حساب','account.html#accountActions','↪']
 ];
 const divider=document.createElement('span');divider.className='market-account-divider';list.append(divider);
 links.forEach(([label,href,icon])=>{const link=document.createElement('a');link.href=href;link.className='market-account-link';const glyph=document.createElement('span');glyph.setAttribute('aria-hidden','true');glyph.textContent=icon;const text=document.createElement('span');text.textContent=label;link.append(glyph,text);list.append(link);});
 if(themeButton){const theme=document.createElement('button');theme.type='button';theme.className='market-account-link market-account-theme';theme.innerHTML='<span aria-hidden="true">◐</span><span>تنظیمات ظاهر سایت</span>';theme.addEventListener('click',()=>{themeButton.click();menu.open=false;});list.append(theme);}
 menu.append(summary,list);const accountSlot=$('.market-account-slot',actions);if(accountSlot)accountSlot.append(menu);else actions.insertBefore(menu,actions.firstChild);
 if(window.supabase&&typeof window.supabase.createClient==='function'){
  try{
   const db=window.supabase.createClient('https://oczpjbwwogsydzkouxtj.supabase.co','sb_publishable_MS-mpTamnXY57k8pIllgVA_rRpqAEQ0');
   db.auth.getUser().then(async({data,error})=>{
    const user=!error?data?.user:null,meta=user?.user_metadata||{};
    const displayName=String(meta.display_name||meta.full_name||meta.name||'').trim();
    if(authLink){authLink.href=user?'account.html':'auth.html';authLink.textContent=user?'پروفایل من':'ورود / ثبت‌نام';}
    const identity=String(displayName||user?.email?.split('@')[0]||'حساب').trim();
    let initial='ح';
    try{initial=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter('fa',{granularity:'grapheme'}).segment(identity)][0]?.segment||'ح':Array.from(identity)[0]||'ح';}catch(_){initial=Array.from(identity)[0]||'ح';}
    avatarInitial.textContent=initial;heading.textContent=displayName||'حساب کاربری من';
    if(!user)return;
    const path=typeof meta.avatar_path==='string'?meta.avatar_path:'';
    if([user.id+'/avatar.png',user.id+'/avatar.jpg',user.id+'/avatar.webp'].includes(path)){
     const{data:signed,error:signedError}=await db.storage.from('avatars').createSignedUrl(path,3600);
     if(!signedError&&signed?.signedUrl){avatarImage.src=signed.signedUrl;avatarImage.hidden=false;avatarInitial.hidden=true;avatarImage.onerror=()=>{avatarImage.hidden=true;avatarInitial.hidden=false;};}
    }else if(typeof meta.avatar_url==='string'&&meta.avatar_url.startsWith('https://')){
     avatarImage.src=meta.avatar_url;avatarImage.hidden=false;avatarInitial.hidden=true;avatarImage.onerror=()=>{avatarImage.hidden=true;avatarInitial.hidden=false;};
    }
   }).catch(()=>{avatarInitial.hidden=false;avatarImage.hidden=true;});
  }catch(_){}
 }
 document.addEventListener('click',event=>{if(!menu.contains(event.target))menu.open=false;});
 document.addEventListener('keydown',event=>{if(event.key==='Escape')menu.open=false;});
}
function addCategoryBar(){
 if($('.market-category-bar'))return;
 const header=$('header'),navLinks=$('#navLinks'),menuButton=$('#menuToggle');
 if(!header||!menuButton)return;
 const groups=[
  {title:'طراحی وب‌سایت',icon:'▣',links:[['سایت‌ساز آنلاین','site-builder.html'],['دستیار هوشمند انتخاب خدمات','ai-assistant.html'],['طراحی سایت فروشگاهی','services.html'],['طراحی سایت شرکتی','services.html'],['طراحی سایت شخصی','services.html'],['نمونه‌کارهای طراحی','portfolio.html'],['خدمات طراحی سایت','services.html']]},
  {title:'پلن‌ها و تعرفه‌ها',icon:'◈',links:[['مقایسه پلن‌ها','compare.html'],['تعرفه خدمات','pricing.html'],['محاسبه قیمت','calculator.html']]},
  {title:'مشاوره و ابزارها',icon:'◇',links:[['درخواست مشاوره','consultation.html'],['محاسبه قیمت','calculator.html'],['ابزارهای آنلاین','tools.html'],['مقالات آموزشی','articles.html'],['وبلاگ','blog.html']]},
  {title:'راهنما و پشتیبانی',icon:'؟',links:[['پشتیبانی و ثبت تیکت','tickets.html'],['سؤالات متداول','faq.html'],['تماس با ما','contact.html'],['قوانین و شرایط','terms.html'],['حریم خصوصی','privacy.html']]}
 ];
 const quick=[['خانه','index.html'],['خدمات','services.html'],['نمونه‌کارها','portfolio.html'],['تعرفه‌ها','pricing.html'],['سایت‌ساز آنلاین','site-builder.html'],['دستیار هوشمند','ai-assistant.html'],['پیشنهاد پلن‌ها','pricing.html']];
 const anchor=document.createElement('div');anchor.className='market-square-menu-anchor';
 menuButton.parentNode.insertBefore(anchor,menuButton);anchor.append(menuButton);
 menuButton.setAttribute('aria-label','باز کردن فهرست کامل سایت');menuButton.setAttribute('aria-expanded','false');
 const panel=document.createElement('div');panel.className='market-mega-menu market-square-menu-panel';panel.id='mobileMenuPanel';panel.hidden=true;
 const rail=document.createElement('div');rail.className='market-mega-rail';rail.setAttribute('role','tablist');rail.setAttribute('aria-label','دسته‌بندی خدمات');
 const content=document.createElement('div');content.className='market-mega-content';
 const quickNav=document.createElement('div');quickNav.className='market-square-quick-links';quickNav.setAttribute('aria-label','دسترسی سریع');
 quick.forEach(([label,href])=>{const a=document.createElement('a');a.href=href;a.textContent=label;if(location.pathname.endsWith('/'+href)||location.pathname===href)a.setAttribute('aria-current','page');quickNav.append(a)});
 function showGroup(index){
  rail.querySelectorAll('button').forEach((b,i)=>{b.classList.toggle('active',i===index);b.setAttribute('aria-selected',String(i===index))});
  content.replaceChildren();
  const group=groups[index],heading=document.createElement('h3');heading.textContent=group.title;content.append(heading);
  const list=document.createElement('div');list.className='market-mega-links';
  group.links.forEach(([label,href])=>{const a=document.createElement('a');a.href=href;a.textContent=label;list.append(a)});
  content.append(list);
 }
 groups.forEach((group,i)=>{const b=document.createElement('button');b.type='button';b.textContent=group.icon+'  '+group.title;b.setAttribute('role','tab');b.setAttribute('aria-selected',String(i===0));b.addEventListener('mouseenter',()=>showGroup(i));b.addEventListener('focus',()=>showGroup(i));b.addEventListener('click',()=>showGroup(i));rail.append(b)});
 const body=document.createElement('div');body.className='market-square-menu-body';body.append(rail,content);
 panel.append(quickNav,body);showGroup(0);anchor.append(panel);
 const backdrop=document.createElement('div');backdrop.className='market-menu-backdrop';backdrop.hidden=true;backdrop.setAttribute('aria-hidden','true');document.body.append(backdrop);
 menuButton.setAttribute('aria-controls','mobileMenuPanel');
 const close=()=>{panel.hidden=true;backdrop.hidden=true;document.body.classList.remove('mobile-menu-open');menuButton.setAttribute('aria-expanded','false');};
 const openMenu=()=>{panel.hidden=false;backdrop.hidden=false;document.body.classList.add('mobile-menu-open');menuButton.setAttribute('aria-expanded','true');if(navLinks)navLinks.classList.remove('open');};
 menuButton.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();if(panel.hidden)openMenu();else close();},{capture:true});
 backdrop.addEventListener('click',close);
 document.addEventListener('click',e=>{if(!anchor.contains(e.target)&&!panel.contains(e.target))close();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
 window.addEventListener('resize',()=>{if(!window.matchMedia('(max-width: 680px)').matches)close();},{passive:true});
 panel.addEventListener('click',e=>{if(e.target.closest('a'))close();});
 const oldBar=document.createElement('nav');oldBar.className='market-category-bar';oldBar.setAttribute('aria-hidden','true');oldBar.hidden=true;header.after(oldBar);
}
function enhancePortfolio(){
 const section=[...document.querySelectorAll('section')].find(s=>s.querySelector('.portfolio')&&s.querySelector('h2'));
 if(!section||$('.market-filter',section))return;
 const grids=[...section.querySelectorAll('.cards')];const cards=grids.flatMap(g=>[...g.children]).filter(c=>c.matches('.card,.portfolio'));
 if(!cards.length)return;
 const bar=document.createElement('div');bar.className='market-filter';
 const input=document.createElement('input');input.type='search';input.placeholder='جست‌وجوی نمونه‌کار…';input.setAttribute('aria-label','جست‌وجوی نمونه‌کار');
 const filters=document.createElement('div');filters.className='market-filter';
 const categories=['همه','فروشگاهی','شرکتی','شخصی'];
 let active='همه';
 function apply(){let count=0;cards.forEach(card=>{const txt=card.textContent.toLocaleLowerCase('fa');const q=input.value.trim().toLocaleLowerCase('fa');const cat=active==='همه'||(active==='فروشگاهی'&&/فروشگاه|محصول|آوید/.test(txt))||(active==='شرکتی'&&/شرکتی|کسب.?وکار|business/.test(txt))||(active==='شخصی'&&/شخصی|مهارت|personal/.test(txt));const show=cat&&(!q||txt.includes(q));card.hidden=!show;if(show)count++;});let empty=$('.market-empty',section);if(!count){if(!empty){empty=document.createElement('div');empty.className='market-empty';empty.textContent='نمونه‌کاری با این جست‌وجو پیدا نشد.';grids[0]?.after(empty)}}else empty?.remove();}
 categories.forEach(cat=>{const b=document.createElement('button');b.type='button';b.textContent=cat;b.setAttribute('aria-pressed',String(cat===active));b.addEventListener('click',()=>{active=cat;filters.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));apply()});filters.append(b)});
 bar.append(input);input.addEventListener('input',apply);section.querySelector('.section-head')?.after(bar,filters);apply();
}

function addGlobalNotificationsBell(){
 if($('.market-notifications'))return;
 const slot=$('.market-notifications-slot');const host=slot||$('header .actions')||$('header .links')||$('.top .links')||$('.top .nav')||$('header')||$('.top')||document.body;
 if(host===document.body)document.documentElement.classList.add('market-has-floating-bell');
 const wrap=document.createElement('details');wrap.className='market-notifications';
 const trigger=document.createElement('summary');trigger.setAttribute('aria-label','باز کردن اعلان‌ها');trigger.title='اعلان‌ها';
 trigger.innerHTML='<span class="market-bell-icon" aria-hidden="true">🔔</span><span class="market-bell-label">اعلان‌ها</span><span class="market-bell-count" hidden>0</span>';
 const panel=document.createElement('section');panel.className='market-notifications-panel';panel.setAttribute('aria-label','مرکز اعلان‌ها');
 const heading=document.createElement('div');heading.className='market-notifications-heading';heading.textContent='اعلان‌های شما';
 const list=document.createElement('div');list.className='market-notifications-list';list.textContent='برای دریافت اعلان‌ها در حال اتصال…';
 panel.append(heading,list);wrap.append(trigger,panel);if(slot)host.append(wrap);else host.insertBefore(wrap,host.firstChild);
 let db=null,loaded=false,busy=false,currentUserId=null;
 const count=trigger.querySelector('.market-bell-count');
 async function markAsRead(id,button){
  if(!db||!currentUserId||button.disabled)return;
  button.disabled=true;button.textContent='در حال ثبت…';
  try{
   const {error}=await db.from('notifications').update({is_read:true}).eq('user_id',currentUserId).eq('id',id);
   if(error)throw error;
   await refresh();
  }catch(error){
   button.disabled=false;button.textContent='تلاش دوباره';
   button.title=error.message||'ثبت وضعیت اعلان انجام نشد.';
  }
 }
 async function refresh(){
  if(busy)return;busy=true;
  try{
   if(!window.supabase||typeof window.supabase.createClient!=='function')throw new Error('سرویس اعلان‌ها در دسترس نیست.');
   if(!db)db=window.supabase.createClient('https://oczpjbwwogsydzkouxtj.supabase.co','sb_publishable_MS-mpTamnXY57k8pIllgVA_rRpqAEQ0');
   const {data:auth,error:authError}=await db.auth.getUser();
   // Supabase returns an AuthSessionMissingError for signed-out visitors.
   // Treat it as the normal guest state instead of exposing a raw error string.
   if(authError&&!/auth session missing/i.test(authError.message||''))throw authError;
   if(!auth?.user){currentUserId=null;list.replaceChildren();const p=document.createElement('p');p.className='market-notification-empty';p.textContent='برای مشاهده اعلان‌ها وارد حساب کاربری شو.';const a=document.createElement('a');a.href='auth.html';a.textContent='ورود به حساب';list.append(p,a);count.hidden=true;loaded=true;return;}
   currentUserId=auth.user.id;
   const {data,error}=await db.from('notifications').select('id,title,message,is_read,created_at').eq('user_id',currentUserId).order('created_at',{ascending:false}).limit(30);
   if(error)throw error;
   const rows=data||[],unread=rows.filter(n=>!n.is_read).length;
   count.textContent=unread>99?'99+':String(unread);count.hidden=!unread;
   list.replaceChildren();
   if(!rows.length){const p=document.createElement('p');p.className='market-notification-empty';p.textContent='هنوز اعلانی دریافت نکرده‌ای.';list.append(p);loaded=true;return;}
   rows.forEach(n=>{
    const item=document.createElement('article');item.className='market-notification-item'+(n.is_read?'':' unread');
    const title=document.createElement('strong');title.textContent=n.title||'اعلان جدید';
    const message=document.createElement('p');message.textContent=String(n.message||'');
    const time=document.createElement('small');time.textContent=new Date(n.created_at).toLocaleString('fa-IR');
    item.append(title,message,time);
    if(!n.is_read){
     const readButton=document.createElement('button');readButton.type='button';readButton.className='market-notification-read';readButton.textContent='علامت‌گذاری به‌عنوان خوانده‌شده';
     readButton.addEventListener('click',()=>markAsRead(n.id,readButton));item.append(readButton);
    }else{
     const status=document.createElement('small');status.className='market-notification-read-status';status.textContent='خوانده‌شده';item.append(status);
    }
    list.append(item);
   });
   loaded=true;
  }catch(error){
   list.replaceChildren();const p=document.createElement('p');p.className='market-notification-empty';p.textContent='دریافت اعلان‌ها ممکن نشد. '+(error.message||'');list.append(p);
  }finally{busy=false;}
 }
 trigger.addEventListener('click',e=>{e.preventDefault();wrap.open=!wrap.open;if(wrap.open)refresh();});
 document.addEventListener('click',e=>{if(!wrap.contains(e.target))wrap.open=false;});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&loaded)refresh();});
 if(window.supabase&&typeof window.supabase.createClient==='function')refresh();
}
function addPlanComparison(){
 const grid=$('.pricing-grid');if(!grid||$('.market-compare'))return;
 const box=document.createElement('section');box.className='market-compare';box.innerHTML='<h3>مقایسه امکانات پلن‌ها</h3><p>قیمت نهایی پس از بررسی نیازهای پروژه اعلام می‌شود؛ موارد اختصاصی در پیش‌فاکتور مشخص خواهند شد.</p><div class="table-scroll"><table><thead><tr><th>امکانات</th><th>شخصی</th><th>شرکتی</th><th>فروشگاهی</th></tr></thead><tbody><tr><td>طراحی واکنش‌گرا</td><td class="yes">✓</td><td class="yes">✓</td><td class="yes">✓</td></tr><tr><td>صفحات معرفی</td><td class="yes">✓</td><td class="yes">✓</td><td class="yes">✓</td></tr><tr><td>نمونه‌کار / خدمات</td><td class="yes">✓</td><td class="yes">✓</td><td class="yes">✓</td></tr><tr><td>دسته‌بندی و صفحه محصول</td><td>—</td><td>—</td><td class="yes">✓</td></tr><tr><td>فرم درخواست</td><td class="maybe">سفارشی</td><td class="yes">✓</td><td class="yes">✓</td></tr><tr><td>اتصال درگاه پرداخت</td><td>—</td><td class="maybe">در صورت نیاز</td><td class="maybe">نیازمند قرارداد و درگاه</td></tr><tr><td>سئو پایه</td><td class="maybe">پایه</td><td class="yes">✓</td><td class="yes">✓</td></tr><tr><td>امکانات اختصاصی</td><td class="maybe">قابل سفارش</td><td class="maybe">قابل سفارش</td><td class="maybe">قابل سفارش</td></tr></tbody></table></div><p style="margin-top:12px">توجه: این جدول مقایسه سطح خدمات است، نه تعهد فنی یا قیمت قطعی. دامنه، میزبانی و سرویس‌های جانبی جداگانه بررسی می‌شوند.</p>';
 grid.after(box);
}


 function ensureEligibleSupportButton(eligiblePages,currentPath){
  const existing=document.querySelector('#chatLauncher');
  let launcher=document.querySelector('.market-support-launcher');
  if(!eligiblePages.has(currentPath)){
   launcher?.remove();
   return;
  }
  if(existing||launcher)return;
  launcher=document.createElement('a');
  launcher.className='market-support-launcher';
  launcher.href='tickets.html';
  launcher.setAttribute('aria-label','پشتیبانی و ثبت تیکت');
  launcher.title='پشتیبانی و ثبت تیکت';
  launcher.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13v-1a8 8 0 0 1 16 0v1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M4 13h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a1 1 0 0 1 1-1Zm16 0h-2a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a1 1 0 0 0-1-1Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 21h2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  document.body.appendChild(launcher);
 }

 function addBottomNavigationBar(){
 const currentPath=decodeURIComponent(window.location.pathname).replace(/\/+$/,'').split('/').pop()||'index.html';
 const eligiblePages=new Set(['index.html','services.html','pricing.html','compare.html','calculator.html','cart.html','tracking.html','account.html','tickets.html','tools.html','articles.html','contact.html','consultation.html','faq.html','extras.html','preview.html']);
 ensureEligibleSupportButton(eligiblePages,currentPath);
 if(!eligiblePages.has(currentPath)){
  document.querySelector('.market-empty-bottom-bar')?.remove();
  return;
 }
 let bar=document.querySelector('.market-empty-bottom-bar');
 if(!bar){bar=document.createElement('nav');bar.className='market-empty-bottom-bar';document.body.append(bar);}
 bar.removeAttribute('aria-hidden');bar.setAttribute('role','navigation');bar.setAttribute('aria-label','منوی پایین سایت');
 const mobileDock=window.matchMedia('(max-width: 680px)').matches;
 if(mobileDock){
  const dockStyles={position:'fixed',left:'84px',right:'12px',top:'auto',bottom:'max(12px, env(safe-area-inset-bottom, 0px))',width:'auto',height:'68px',display:'flex',alignItems:'center',justifyContent:'space-around',gap:'3px',padding:'0 8px',margin:'0',boxSizing:'border-box',background:'linear-gradient(145deg,#142b49,#0b1b31)',border:'1px solid rgba(25,212,223,.28)',borderRadius:'24px',boxShadow:'0 12px 32px rgba(5,18,36,.28)',direction:'ltr',zIndex:'1040',pointerEvents:'auto',transform:'none'};
  Object.entries(dockStyles).forEach(([key,value])=>bar.style.setProperty(key.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),value,'important'));
  const support=document.querySelector('#chatLauncher');
  if(support){
   const supportStyles={position:'fixed',left:'12px',right:'auto',top:'auto',bottom:'max(12px, env(safe-area-inset-bottom, 0px))',width:'68px',height:'68px',borderRadius:'50%',zIndex:'1100',transform:'none'};
   Object.entries(supportStyles).forEach(([key,value])=>support.style.setProperty(key.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),value,'important'));
  }
 }else{bar.style.setProperty('display','none','important');}
 bar.innerHTML=`
  <a class="market-bottom-item" href="index.html" aria-label="خانه" title="خانه">
   <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg><span>خانه</span>
  </a>
  <a class="market-bottom-item" href="services.html" aria-label="خدمات" title="خدمات">
   <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="14" y="3" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="3" y="14" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="14" y="14" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg><span>خدمات</span>
  </a>
  <a class="market-bottom-item" href="tools.html" aria-label="ابزارها" title="ابزارها">
   <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM8 9h8M8 13h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span>ابزارها</span>
  </a>
  <a class="market-bottom-item" href="cart.html" aria-label="سبد خرید" title="سبد خرید">
   <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 3h2l2.4 12.2a2 2 0 0 0 2 1.6h9.5a2 2 0 0 0 1.9-1.5L22 7H6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="20" r="1.3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="18" cy="20" r="1.3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg><span>سبد خرید</span>
  </a>
  <a class="market-bottom-item" href="account.html" aria-label="حساب کاربری" title="حساب کاربری">
   <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4.5 21c.7-4 3.2-6 7.5-6s6.8 2 7.5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span>حساب</span>
  </a>
 `;
 bar.querySelectorAll('a.market-bottom-item').forEach(link=>{
  const target=new URL(link.getAttribute('href'),window.location.href).pathname.replace(/\/+$/,'').split('/').pop()||'index.html';
  const active=target===currentPath;
  link.classList.toggle('is-active',active);
  if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
 });
 if(mobileDock){
  bar.querySelectorAll('.market-bottom-item').forEach(item=>{
   const active=item.classList.contains('is-active');
   item.style.setProperty('border-radius','13px','important');
   item.style.setProperty('background',active?'rgba(25,212,223,.13)':'transparent','important');
   item.style.setProperty('color',active?'#19d4df':'#a8bfd5','important');
   item.style.setProperty('border','0','important');
   item.style.setProperty('box-shadow','none','important');
   item.style.setProperty('flex','1 1 0','important');
   item.style.setProperty('min-width','0','important');
   item.style.setProperty('height','56px','important');
   item.style.setProperty('flex-direction','column','important');
   item.style.setProperty('gap','2px','important');
   item.style.setProperty('font-size','10px','important');
   item.style.setProperty('font-weight','800','important');
   item.style.setProperty('line-height','1.2','important');
   item.querySelector('span')?.style.setProperty('display','block','important');
  });
 }


}

document.addEventListener('DOMContentLoaded',()=>{addBottomNavigationBar();addHeaderAccountMenu();addGlobalNotificationsBell();addSearch();addCategoryBar();enhancePortfolio();addPlanComparison()});
})();
