(()=>{'use strict';
const pages={
'services.html':{section:'services',title:'خدمات طراحی سایت',intro:'برای معرفی کسب‌وکار، فروش آنلاین یا ارائه خدمات، ساختار مناسب سایتت را انتخاب کن.',cards:[['سایت فروشگاهی','صفحه محصولات، دسته‌بندی، جست‌وجو و مسیر سفارش؛ امکانات نهایی بر اساس نیاز پروژه تعیین می‌شود.'],['سایت شرکتی','معرفی مجموعه، خدمات، نمونه‌کارها و راه‌های ارتباط برای جذب مشتری.'],['سایت شخصی و رزومه','معرفی مهارت‌ها، سوابق، پروژه‌ها و راه ارتباط حرفه‌ای.']],cta:['مشاهده تعرفه‌ها','pricing.html']},
'portfolio.html':{section:'portfolio',title:'نمونه‌کارهای طراحی سایت',intro:'نمونه‌هایی از سبک‌های طراحی و چیدمان سایت را ببین و برای پروژه خودت ایده بگیر.',cards:[['فروشگاه آوید','نمونه فروشگاه پوشاک با تمرکز بر معرفی کالکشن و تجربه خرید.','avid.html'],['طراحی شرکتی','ساختار پیشنهادی برای معرفی خدمات، تیم، مزیت‌ها و فرم تماس.'],['طراحی شخصی','چیدمان پیشنهادی برای رزومه، مهارت‌ها و نمایش پروژه‌ها.']],cta:['دیدن نمونه آوید','avid.html']},
'pricing.html':{section:'pricing',title:'تعرفه طراحی سایت',intro:'هزینه نهایی به امکانات، تعداد صفحات، طراحی اختصاصی و سرویس‌های جانبی بستگی دارد. برای مقایسه سطح خدمات از جدول پلن‌ها استفاده کن.',cards:[['پلن شخصی','مناسب معرفی فردی، رزومه و نمایش نمونه‌کار.'],['پلن شرکتی','مناسب معرفی کسب‌وکار، خدمات، تیم و دریافت درخواست مشتری.'],['پلن فروشگاهی','مناسب نمایش کالا، دسته‌بندی و توسعه فروش آنلاین.']],cta:['مقایسه پلن‌ها','compare.html'],secondary:['محاسبه برآورد اولیه','index.html#calculator']},
'calculator.html':{section:'calculator',title:'محاسبه آنلاین هزینه طراحی سایت',intro:'برای برآورد اولیه، نوع سایت و امکانات موردنیازت را مشخص کن. مبلغ نهایی پس از بررسی دقیق پروژه اعلام می‌شود.',cards:[['نوع وب‌سایت','شخصی، شرکتی یا فروشگاهی؛ هرکدام ساختار و امکانات متفاوتی دارند.'],['امکانات موردنیاز','تعداد صفحات، فرم‌ها، جست‌وجو، پنل و اتصال سرویس‌ها بر هزینه اثر می‌گذارند.'],['هزینه‌های جانبی','دامنه، میزبانی، درگاه پرداخت و سرویس‌های ثالث ممکن است جداگانه محاسبه شوند.']],cta:['رفتن به ابزار برآورد','index.html#calculator']},
'order.html':{section:'order',title:'تکمیل سفارش طراحی سایت',intro:'سبد خریدت را بررسی کن، کد تخفیف را وارد کن و اطلاعات پروژه را در همین صفحه نهایی کن.',cards:[['۱. انتخاب خدمات','خدمات موردنیاز را در سبد خرید بررسی کن.','cart.html'],['۲. ورود به حساب','برای اتصال سفارش به پروفایل مشتری وارد حساب شو.','auth.html'],['۳. دریافت کد پیگیری','پس از ثبت موفق، کد پیگیری اختصاصی دریافت می‌کنی.','tracking.html']],cta:['بازگشت به سبد خرید','cart.html']},
'tracking.html':{section:'tracking',title:'پیگیری سفارش طراحی سایت',intro:'برای مشاهده آخرین وضعیت درخواست، کد پیگیری سفارش را وارد کن. اطلاعات بیشتر سفارش در پنل مشتری قابل مشاهده است.',cards:[['کد پیگیری','کد اختصاصی را دقیقاً همان‌طور که دریافت کرده‌ای وارد کن.'],['وضعیت سفارش','وضعیت ممکن است در مرحله بررسی، اجرا یا تکمیل باشد.'],['نیاز به کمک داری؟','اگر کد را گم کرده‌ای، از حساب کاربری یا بخش پشتیبانی کمک بگیر.']],cta:['صفحه پیگیری سفارش','tracking.html'],secondary:['ورود به پنل مشتری','account.html']},
'articles.html':{section:'blog',title:'مقالات و آموزش‌های طراحی سایت',intro:'راهنماهای کاربردی درباره طراحی سایت، تجربه کاربری، سئو و راه‌اندازی کسب‌وکار آنلاین.',cards:[['راهنمای انتخاب نوع سایت','برای انتخاب ساختار مناسب، هدف کسب‌وکار و نیاز مخاطب را مشخص کن.','blog.html'],['اصول تجربه کاربری','ناوبری روشن، متن خوانا و مسیر ساده انجام کار، استفاده از سایت را آسان‌تر می‌کند.','blog.html'],['آمادگی برای سفارش سایت','پیش از شروع، محتوا، امکانات ضروری و نمونه‌های موردعلاقه‌ات را جمع‌آوری کن.','blog.html']],cta:['رفتن به وبلاگ','blog.html']},
'consultation.html':{section:'consultation',title:'رزرو مشاوره طراحی سایت',intro:'اگر درباره نوع سایت، امکانات یا مسیر اجرا مطمئن نیستی، درخواست مشاوره بفرست تا نیاز پروژه بررسی شود.',cards:[['آماده‌سازی','هدف سایت، مخاطبان و خدمات یا محصولاتت را یادداشت کن.'],['بررسی امکانات','امکانات ضروری را از مواردی که در آینده می‌خواهی جدا کن.'],['گفت‌وگو با پشتیبانی','راه ارتباط مناسب را در صفحه تماس و پشتیبانی پیدا کن.']],cta:['درخواست مشاوره','index.html#consultation'],secondary:['تماس با ما','contact.html']},
'extras.html':{section:'extras',title:'امکانات تکمیلی وب‌سایت',intro:'قابلیت‌های تکمیلی بر اساس نیاز هر پروژه قابل بررسی و سفارش هستند.',cards:[['بهینه‌سازی و سئو','ساختار عنوان‌ها، توضیحات صفحات و داده‌های ساختاریافته.'],['فرم‌ها و اعلان‌ها','فرم درخواست، پیام‌های وضعیت و اطلاع‌رسانی به کاربران.'],['اتصال سرویس‌ها','اتصال سرویس‌های موردنیاز با بررسی امنیت، هزینه و دسترسی API.']],cta:['ثبت درخواست امکانات','cart.html']},
'faq.html':{section:'faq',title:'سؤالات متداول',intro:'پاسخ چند پرسش رایج درباره سفارش، هزینه، زمان اجرا و پشتیبانی سایت.',cards:[['هزینه طراحی چگونه مشخص می‌شود؟','بر اساس نوع سایت، تعداد صفحات، امکانات اختصاصی و سرویس‌های جانبی.'],['چطور سفارش را پیگیری کنم؟','از کد پیگیری اختصاصی یا پنل مشتری استفاده کن.','tracking.html'],['آیا سایت در موبایل هم نمایش داده می‌شود؟','طراحی واکنش‌گرا برای نمایش در موبایل، تبلت و کامپیوتر باید در فرایند اجرا بررسی شود.'],['چطور با پشتیبانی ارتباط بگیرم؟','از صفحه تیکت‌ها یا تماس با ما استفاده کن.','tickets.html']],cta:['ثبت تیکت پشتیبانی','tickets.html']},
'preview.html':{section:'preview',title:'پیش‌نمایش طراحی سایت',intro:'پیش از شروع پروژه، سبک بصری و ساختار صفحات را مشخص کن. نمونه فروشگاه آوید را برای مشاهده یک نمونه طراحی باز کن.',cards:[['نمونه فروشگاهی آوید','نمایش یک نمونه فروشگاه پوشاک و چیدمان صفحه اصلی.','avid.html'],['ساختار شرکتی','صفحات معرفی، خدمات، نمونه‌کارها و تماس.'],['ساختار شخصی','صفحه معرفی، مهارت‌ها، سوابق و راه ارتباط.']],cta:['مشاهده نمونه آوید','avid.html']},
};
function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt)n.textContent=txt;return n}
function link(label,url,cls){const a=el('a',cls||'inner-page-button',label);a.href=url;return a}
function render(){
const file=location.pathname.split('/').pop()||'index.html',cfg=pages[file];
if(!cfg)return;
const main=document.querySelector('main');
if(!main)return;
const target=main.querySelector('[id="'+cfg.section+'"]');
if(!target)return;
let pageRoot=target;
while(pageRoot.parentElement&&pageRoot.parentElement!==main)pageRoot=pageRoot.parentElement;
Array.from(main.children).forEach(node=>{
 const keep=node===pageRoot;
 node.hidden=!keep;
 node.setAttribute('aria-hidden',String(!keep));
 node.style.display=keep?'':'none';
});
pageRoot.hidden=false;
pageRoot.removeAttribute('aria-hidden');
pageRoot.style.removeProperty('display');
let introBlock=pageRoot.querySelector('[data-inner-page-intro]');
if(!introBlock){
 introBlock=el('div','container section-head inner-page-intro');
 introBlock.setAttribute('data-inner-page-intro','');
 pageRoot.prepend(introBlock);
}
let title=introBlock.querySelector('h1');
if(!title){title=el('h1','');introBlock.append(title);}
title.id='innerPageTitle';
title.textContent=cfg.title;
let intro=introBlock.querySelector('p');
if(!intro){intro=el('p','');introBlock.append(intro);}
intro.textContent=cfg.intro;
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render,{once:true});else render();
})();