(()=>{
'use strict';
// مقدار شناسه عمداً خالی است؛ پس از ساخت حساب Analytics فقط همین مقدار را تنظیم کنید.
const measurementId=String(window.VEBLIXA_ANALYTICS_ID||'').trim();
window.dataLayer=window.dataLayer||[];
window.veblixaTrack=(event,params={})=>{window.dataLayer.push({event,...params});if(typeof window.gtag==='function')window.gtag('event',event,params)};
if(/^G-[A-Z0-9]+$/i.test(measurementId)){
 window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};
 window.gtag('js',new Date());window.gtag('config',measurementId,{anonymize_ip:true,transport_type:'beacon'});
 const script=document.createElement('script');script.async=true;script.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(measurementId);document.head.append(script);
}
document.addEventListener('click',event=>{const link=event.target.closest?.('a[href]');if(!link)return;const href=link.getAttribute('href')||'';if(/^(cart\.html|order\.html|contact\.html|consultation\.html|auth\.html|pricing\.html|calculator\.html|portfolio\.html|services\.html)/.test(href))window.veblixaTrack('cta_click',{destination:href,label:(link.textContent||'').trim().slice(0,80)});});
document.addEventListener('submit',event=>{const form=event.target;if(form instanceof HTMLFormElement)window.veblixaTrack('form_submit',{form_id:form.id||'unnamed_form'});});
})();
