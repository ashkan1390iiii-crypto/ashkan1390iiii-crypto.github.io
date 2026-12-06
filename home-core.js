(() => {
"use strict";

const SUPABASE_URL = "https://oczpjbwwogsydzkouxtj.supabase.co";
const SUPABASE_KEY = "sb_publishable_MS-mpTamnXY57k8pIllgVA_rRpqAEQ0";
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = id => document.getElementById(id);

const show = (el,text,error=false) => {
 el.textContent=text;
 el.className="notice show"+(error?" error":"");
};

const clear = el => {
 el.textContent="";
 el.className="notice";
};

/* Theme */
const themes=["default","gold","light","purple"];
let themeIndex=0;

try {
 const saved=localStorage.getItem("mwb-theme");
 if(themes.includes(saved)) themeIndex=themes.indexOf(saved);
} catch (_) {}

function applyTheme(){
 const theme=themes[themeIndex];

 if(theme==="default"){
  document.documentElement.removeAttribute("data-theme");
 }else{
  document.documentElement.setAttribute("data-theme",theme);
 }

 try {
  localStorage.setItem("mwb-theme",theme);
 } catch (_) {}
}

applyTheme();

$("themeButton").addEventListener("click",()=>{
 themeIndex=(themeIndex+1)%themes.length;
 applyTheme();

 const names={
  default:"سرمه‌ای و فیروزه‌ای",
  gold:"مشکی و طلایی",
  light:"سفید و آبی",
  purple:"بنفش و مشکی"
 };

 $("themeButton").title="تم فعلی: "+names[themes[themeIndex]];
});

/* Mobile navigation */
$("menuToggle").addEventListener("click",()=>{
 const open=$("navLinks").classList.toggle("open");
 $("menuToggle").setAttribute("aria-expanded",String(open));
});

document.querySelectorAll("#navLinks a").forEach(a=>{
 a.addEventListener("click",()=>{
  $("navLinks").classList.remove("open");
  $("menuToggle").setAttribute("aria-expanded","false");
 });
});

/* FAQ */
document.querySelectorAll(".faq-q").forEach(btn=>{
 btn.addEventListener("click",()=>{
  const item=btn.closest(".faq");
  item.classList.toggle("active");
  const symbol=btn.querySelector("span");
  if(symbol) symbol.textContent=item.classList.contains("active")?"−":"＋";
 });
});

/* Reveal animations */
if("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches){
 const observer=new IntersectionObserver((entries,obs)=>{
  entries.forEach(entry=>{
   if(entry.isIntersecting){
    entry.target.classList.add("visible");
    obs.unobserve(entry.target);
   }
  });
 },{threshold:.12});

 document.querySelectorAll(".reveal").forEach(el=>observer.observe(el));
}else{
 document.querySelectorAll(".reveal").forEach(el=>el.classList.add("visible"));
}

/* Preview sandbox */
function updatePreview(){
 const type=$("previewType").value;
 const color=$("previewColor").value;

 const palettes={
  cyan:["#5ee7f5","#17314d"],
  gold:["#f2c66d","#3b2c18"],
  purple:["#c3a0ff","#302047"],
  blue:["#75baff","#173653"]
 };

 const [accent,bg]=palettes[color];

 const title=type==="فروشگاه آنلاین"
  ?"فروشگاه آنلاین شما"
  :type==="سایت شرکتی"
   ?"معرفی حرفه‌ای شرکت شما"
   :"رزومه و سایت شخصی شما";

 const preview=$("livePreview");
 preview.style.setProperty("--accent",accent);
 preview.style.background=bg;

 preview.replaceChildren();

 const label=document.createElement("span");
 label.textContent="پیش‌نمایش "+type;
 label.style.color=accent;
 label.style.fontSize="11px";

 const heading=document.createElement("h3");
 heading.textContent=title;

 const paragraph=document.createElement("p");
 paragraph.textContent="یک طرح اولیه برای معرفی بهتر برند، خدمات و محتوای شما.";

 const sample=document.createElement("span");
 sample.className="sample-btn";
 sample.textContent="مشاهده بیشتر";

 preview.append(label,heading,paragraph,sample);
}

$("previewType").addEventListener("change",updatePreview);
$("previewColor").addEventListener("change",updatePreview);
updatePreview();

$("year").textContent=new Date().getFullYear();

/* Auth state */
let currentUser=null;
let selectedDiscountCode=null;
try{selectedDiscountCode=sessionStorage.getItem('mwb-selected-discount-code')||null}catch(_){}

async function refreshAuth(){
 const {data,error}=await db.auth.getUser();

 currentUser=(!error && data && data.user)?data.user:null;

 if($("orderForm"))$("orderForm").hidden=!currentUser;
 if($("loginRequired"))$("loginRequired").style.display=currentUser?"none":"block";

 $("authLink").textContent=currentUser?"حساب کاربری":"ورود / ثبت‌نام";
 $("authLink").href=currentUser?"account.html":"auth.html";

 updateChatAccess();
}

db.auth.onAuthStateChange(()=>{
 setTimeout(refreshAuth,0);
});

/* Order submission */
if($("orderForm"))$("orderForm").addEventListener("submit",async event=>{
 event.preventDefault();

 const message=$("orderMessage");
 const button=$("submitBtn");

 clear(message);

 const {data:userData,error:userError}=await db.auth.getUser();

 if(userError || !userData.user){
  const returnPath=location.pathname+location.search+(location.hash||"#order");
  location.href="auth.html?next="+encodeURIComponent(returnPath);
  return;
 }

 button.disabled=true;
 button.textContent="در حال ثبت سفارش...";

 const order={
  p_customer_name:$("customer").value.trim(),
  p_phone:$("phone").value.trim(),
  p_site_type:$("type").value,
  p_description:$("description").value.trim() || "",
  p_discount_code:selectedDiscountCode
 };

 try{
  const {data,error}=await db.rpc("submit_order",order);

  if(error) throw error;

  const code=typeof data==="string"?data:data?.tracking_code;

  if(!code){
   throw new Error("کد پیگیری از سرور دریافت نشد.");
  }

  show(message,"سفارش ثبت شد. کد پیگیری شما: "+code+" — این کد را نگه دار.");
  addLocalNotice("سفارش جدید شما ثبت شد.");
  selectedDiscountCode=null;
  $("couponInput")&&($("couponInput").value="");
  if($("couponResult"))$("couponResult").textContent="کد تخفیف سفارش ثبت شد.";
  try{sessionStorage.removeItem("mwb-selected-discount-code")}catch(_){}
  $("orderForm").reset();

 }catch(error){
  console.error("Order submission error:",error);
  show(message,"ثبت سفارش انجام نشد: "+(error.message||"خطای نامشخص"),true);

 }finally{
  button.disabled=false;
  button.textContent="ثبت سفارش ←";
 }
});

/* Tracking */
if($("trackForm"))$("trackForm").addEventListener("submit",async event=>{
 event.preventDefault();

 const message=$("trackMessage");
 const button=$("trackBtn");

 clear(message);
 $("trackTimeline").replaceChildren();
 $("trackTimeline").style.display="none";

 button.disabled=true;
 button.textContent="در حال بررسی...";

 const code=$("trackingCode").value.trim().toUpperCase();

 try{
  const {data,error}=await db.rpc("track_order",{p_tracking_code:code});

  if(error) throw error;

  if(!data){
   show(message,"سفارشی با این کد پیدا نشد.",true);
   return;
  }

  const labels={
   new:"ثبت شده",
   reviewing:"در حال بررسی",
   in_progress:"در حال انجام",
   completed:"تکمیل شده"
  };

  const currentStatus=data.status;
  show(message,"وضعیت سفارش: "+(labels[currentStatus]||currentStatus));
  const timeline=$("trackTimeline"); timeline.replaceChildren(); timeline.style.display="block";
  const stages=[["new","ثبت سفارش"],["reviewing","بررسی سفارش"],["in_progress","انجام پروژه"],["completed","تکمیل پروژه"]];
  const current=stages.findIndex(s=>s[0]===currentStatus);
  const percent=current<0?0:(current+1)*25;
  const heading=document.createElement("strong"); heading.textContent="مراحل سفارش · "+percent+"٪ پیشرفت"; timeline.append(heading);
  const track=document.createElement("div"); track.style.cssText="height:9px;background:var(--surface2);border-radius:20px;overflow:hidden;margin:12px 0";
  const fill=document.createElement("div"); fill.style.cssText="height:100%;width:"+percent+"%;background:var(--good);border-radius:20px;transition:width .3s"; track.append(fill); timeline.append(track);
  const list=document.createElement("div"); list.style.cssText="display:grid;gap:9px;margin-top:12px";
  stages.forEach((stage,index)=>{const row=document.createElement("div");row.style.cssText="display:flex;align-items:center;gap:10px;color:"+(index<=current?"var(--good)":"var(--muted)");const dot=document.createElement("span");dot.textContent=index<current?"✓":index===current?"●":"○";dot.style.fontSize="18px";const label=document.createElement("span");label.textContent=stage[1]+(index===current?" — مرحله فعلی":"");row.append(dot,label);list.append(row);});
  timeline.append(list);
  const updated=document.createElement("p"); updated.className="muted-small"; updated.style.marginTop="12px";
  updated.textContent="آخرین بروزرسانی ثبت‌شده: "+(data.updated_at?new Date(data.updated_at).toLocaleString("fa-IR"):"نامشخص"); timeline.append(updated);

 }catch(error){
  console.error("Tracking error:",error);
  show(message,"پیگیری انجام نشد: "+(error.message||"خطای نامشخص"),true);

 }finally{
  button.disabled=false;
  button.textContent="بررسی وضعیت سفارش ←";
 }
});

/* --------------------------------
   REAL CUSTOMER SUPPORT CHAT
---------------------------------- */

let chatTimer=null;
let chatLoading=false;
let lastChatSignature="";

function chatStatus(message){
 $("chatStatus").textContent=message;
}

function updateChatAccess(){
 const signedIn=!!currentUser;

 $("chatLoginNotice").style.display=signedIn?"none":"block";
 $("chatInput").disabled=!signedIn;
 $("chatAttachment").disabled=!signedIn;
 $("chatSend").disabled=!signedIn;

 if(!signedIn){
  $("chatMessages").replaceChildren();

  const info=document.createElement("div");
  info.className="chat-status";
  info.textContent="برای مشاهده و ارسال پیام باید وارد حساب کاربری شوی.";

  $("chatMessages").appendChild(info);
  chatStatus("ابتدا وارد حساب کاربری شو.");
 }
}

function stopChatRefresh(){
 if(chatTimer){
  clearInterval(chatTimer);
  chatTimer=null;
 }
}

function startChatRefresh(){
 stopChatRefresh();

 chatTimer=setInterval(()=>{
  if($("chatPanel").classList.contains("open") && currentUser){
   loadChatMessages();refreshSupportPresence();
  }
 },15000);
}


async function refreshSupportPresence(){
 if(!currentUser)return;
 await db.from('support_presence').upsert({user_id:currentUser.id,role:'customer',is_online:true,last_seen:new Date().toISOString()});
 const {data}=await db.from('support_presence').select('is_online,last_seen').eq('role','admin').order('last_seen',{ascending:false}).limit(1).maybeSingle();
 const online=!!data?.is_online && Date.now()-new Date(data.last_seen).getTime()<90000;
 const el=$('chatSupportStatus');if(el)el.textContent=online?'· آنلاین':'· آفلاین';
}

async function loadChatMessages(){
 if(chatLoading) return;

 if(!currentUser){
  updateChatAccess();
  return;
 }

 chatLoading=true;

 try{
  const {data:userData,error:userError}=await db.auth.getUser();

  if(userError || !userData.user){
   currentUser=null;
   updateChatAccess();
   return;
  }

  const userId=userData.user.id;

  const {data,error}=await db.from("chat_messages")
   .select("id,message,is_admin,created_at")
   .eq("user_id",userId)
   .order("created_at",{ascending:true});

  if(error){
   chatStatus("دریافت پیام‌ها ناموفق بود: "+error.message);
   return;
  }

  const signature=data.map(m=>m.id+":"+m.message).join("|");

  if(signature===lastChatSignature){
   chatStatus("گفتگو به‌روز است.");
   return;
  }

  lastChatSignature=signature;

  const box=$("chatMessages");
  const wasNearBottom=box.scrollHeight-box.scrollTop-box.clientHeight<70;

  box.replaceChildren();

  if(!data.length){
   const empty=document.createElement("div");
   empty.className="chat-status";
   empty.textContent="هنوز پیامی ارسال نکرده‌ای. اولین پیام رو بفرست!";
   box.appendChild(empty);
  }

  for(const msg of data){
   const item=document.createElement("div");
   item.className="chat-message "+(msg.is_admin?"admin":"mine");

   const sender=document.createElement("strong");
   sender.textContent=msg.is_admin?"پشتیبانی":"شما";

   const content=document.createElement("div");
   if(msg.message.startsWith("ATTACHMENT:")){
    const [attachmentPath,caption]=msg.message.slice(11).split("::");
    const {data:signed}=await db.storage.from('support-attachments').createSignedUrl(attachmentPath,3600);
    if(signed?.signedUrl){const link=document.createElement("a");link.href=signed.signedUrl;link.target="_blank";link.rel="noopener noreferrer";link.textContent="مشاهده پیوست";content.append(link);}
    if(caption){const note=document.createElement("p");note.textContent=caption;content.append(note);}
   }else content.textContent=msg.message;

   const time=document.createElement("small");
   time.textContent=new Date(msg.created_at).toLocaleString("fa-IR");

   item.append(sender,content,time);
   box.appendChild(item);
  }

  if(wasNearBottom || data.length){
   box.scrollTop=box.scrollHeight;
  }

  chatStatus("پیام‌ها به‌روز هستند.");

 }catch(error){
  chatStatus("خطا در دریافت پیام‌ها: "+error.message);

 }finally{
  chatLoading=false;
 }
}

/* Open and close chat */
$("chatLauncher").addEventListener("click",async()=>{
 const panel=$("chatPanel");
 const isOpen=panel.classList.toggle("open");

 $("chatLauncher").setAttribute("aria-expanded",String(isOpen));

 if(isOpen){
  if(currentUser){
   await refreshSupportPresence();
   await loadChatMessages();
  }else{
   updateChatAccess();
  }

  startChatRefresh();

 }else{
  stopChatRefresh();
 }
});

function getSupportBotAnswer(message){
 const q=String(message||'').toLocaleLowerCase('fa');
 if(/(قیمت|هزینه|تعرفه|چقدر|مبلغ)/.test(q))return 'هزینه طراحی به نوع سایت، تعداد صفحات و امکانات موردنیاز بستگی دارد. از بخش «تعرفه‌ها» و «محاسبه قیمت» در صفحه اصلی یک برآورد اولیه بگیر؛ برای قیمت قطعی، درخواستت را برای پشتیبانی بفرست.';
 if(/(زمان|چقدر طول|چند روز|تحویل|مدت)/.test(q))return 'زمان تحویل به امکانات و حجم پروژه بستگی دارد. بعد از بررسی توضیحات سفارش، زمان تقریبی مشخص می‌شود. اگر سفارش ثبت کرده‌ای، کد رهگیری‌ات را در بخش «پیگیری سفارش» وارد کن.';
 if(/(پیگیری|رهگیری|کد سفارش|وضعیت سفارش)/.test(q))return 'برای پیگیری، از بخش «پیگیری سفارش» در صفحه اصلی استفاده کن و کد رهگیری‌ای را که هنگام ثبت سفارش دریافت کردی وارد کن.';
 if(/(پرداخت|درگاه|کارت به کارت|واریز)/.test(q))return 'وضعیت پرداخت سفارش در پنل و جزئیات سفارش قابل پیگیری است. در حال حاضر اتصال درگاه واقعی ممکن است هنوز فعال نباشد؛ برای هماهنگی دقیق، یک تیکت ثبت کن.';
 if(/(ورود|ثبت.?نام|رمز|حساب کاربری)/.test(q))return 'از دکمه «ورود / ثبت‌نام» بالای سایت وارد شو. اگر رمزت را فراموش کرده‌ای، گزینه بازیابی رمز را در صفحه ورود بررسی کن.';
 if(/(سلام|درود|وقت بخیر|خسته نباشید)/.test(q))return 'سلام! خوش آمدی 🌟 من می‌توانم درباره تعرفه، زمان انجام، پیگیری سفارش و پرداخت راهنمایی‌ات کنم. اگر مسئله‌ات خاص است، تیکت ثبت کن یا پیام را برای پشتیبانی بفرست.';
 return null;
}
function showSupportBotReply(message){
 const answer=getSupportBotAnswer(message);
 if(answer){$('supportBotReply').textContent=answer;return true;}
 $('supportBotReply').textContent='برای این سؤال پاسخ آماده‌ای ندارم. می‌توانی پیام را با دکمه ارسال برای پشتیبانی بفرستی یا از «ثبت تیکت» استفاده کنی.';
 return false;
}
document.querySelectorAll('[data-bot-topic]').forEach(button=>button.addEventListener('click',()=>{
 const topic=button.dataset.botTopic;
 if(topic==='ticket'){
  if(!currentUser){$('supportBotReply').textContent='برای ثبت تیکت ابتدا وارد حساب کاربری شو.';location.href='auth.html?next='+encodeURIComponent('tickets.html');return;}
  $('quickTicketForm').hidden=false;$('botTicketSubject').focus();return;
 }
 const prompts={price:'قیمت و تعرفه',time:'زمان انجام پروژه',order:'پیگیری سفارش',payment:'روش پرداخت',account:'ورود به حساب'};
 showSupportBotReply(prompts[topic]||'');
}));
$('botTicketCancel').addEventListener('click',()=>{$('quickTicketForm').hidden=true;$('quickTicketForm').reset();$('botTicketStatus').textContent='';});
$('quickTicketForm').addEventListener('submit',async event=>{
 event.preventDefault();
 const {data:{user},error:authError}=await db.auth.getUser();
 if(authError||!user){$('botTicketStatus').textContent='برای ثبت تیکت ابتدا وارد حساب کاربری شو.';return;}
 const button=$('botTicketSubmit');button.disabled=true;$('botTicketStatus').textContent='در حال ثبت تیکت...';
 const payload={user_id:user.id,customer_name:$('botTicketName').value.trim(),phone:$('botTicketPhone').value.trim(),subject:$('botTicketSubject').value.trim(),message:$('botTicketMessage').value.trim()};
 try{
  const {data,error}=await db.from('support_tickets').insert(payload).select('id').single();
  if(error)throw error;
  $('botTicketStatus').textContent='تیکت ثبت شد. از صفحه تیکت‌ها پاسخ را دنبال کن.';
  $('supportBotReply').textContent='درخواستت با موفقیت ثبت شد. شماره تیکت: '+data.id+' — پاسخ پشتیبانی در صفحه تیکت‌ها نمایش داده می‌شود.';
  $('quickTicketForm').reset();$('quickTicketForm').hidden=true;
  setTimeout(()=>{location.href='tickets.html';},1400);
 }catch(error){$('botTicketStatus').textContent='ثبت تیکت ناموفق بود: '+error.message;}
 finally{button.disabled=false;}
});

/* Send customer message */
$("chatForm").addEventListener("submit",async event=>{
 event.preventDefault();

 const message=$("chatInput").value.trim();
 const file=$("chatAttachment").files[0];
 if(message&&!file&&showSupportBotReply(message)){
  $('chatInput').value='';
  chatStatus('پاسخ خودکار نمایش داده شد. برای صحبت با پشتیبانی، پیام دیگری ارسال کن.');
  return;
 }
 if(!message&&!file) return;
 if(file && (!['image/png','image/jpeg','image/webp','application/pdf'].includes(file.type)||file.size>5*1024*1024)){chatStatus("فقط PNG، JPG، WEBP یا PDF تا ۵ مگابایت مجاز است.");return;}

 const {data:userData,error:userError}=await db.auth.getUser();

 if(userError || !userData.user){
  chatStatus("ابتدا وارد حساب کاربری شو.");
  updateChatAccess();
  return;
 }

 $("chatSend").disabled=true;
 $("chatInput").disabled=true;
 chatStatus("در حال ارسال پیام...");

 try{
  let storedMessage=message;
  if(file){
   const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(-90);
   const path=userData.user.id+'/'+Date.now()+'-'+safeName;
   const upload=await db.storage.from('support-attachments').upload(path,file,{upsert:false,contentType:file.type});
   if(upload.error)throw upload.error;
   storedMessage='ATTACHMENT:'+path+'::'+message;
  }
  const {error}=await db.from("chat_messages").insert({user_id:userData.user.id,message:storedMessage,is_admin:false});
  if(error)throw error;
  $("chatInput").value="";
  $("chatAttachment").value="";
  lastChatSignature="";
  chatStatus("پیام ارسال شد.");

  await loadChatMessages();

 }catch(error){
  console.error("Chat send error:",error);
  chatStatus("ارسال پیام ناموفق بود: "+error.message);

 }finally{
  $("chatSend").disabled=!currentUser;
  $("chatInput").disabled=!currentUser;
  $("chatAttachment").disabled=!currentUser;
 }
});


/* ابزارهای تکمیلی - ذخیره محلی تا زمان اتصال دیتابیس */
function readLocal(key){
 try{return JSON.parse(localStorage.getItem(key)||"[]")}catch(_){return []}
}
function writeLocal(key,value){
 try{localStorage.setItem(key,JSON.stringify(value));return true}catch(_){return false}
}
function addLocalNotice(message){
 const list=readLocal("mwb-notifications");
 list.unshift({message,at:new Date().toLocaleString("fa-IR")});
 writeLocal("mwb-notifications",list.slice(0,15));
 renderNotices();
}
function renderNotices(){
 const box=$("notificationList"); if(!box)return;
 box.replaceChildren();
 const list=readLocal("mwb-notifications");
 if(!list.length){const e=document.createElement("div");e.className="notice-item";e.textContent="اعلان جدیدی وجود ندارد.";box.append(e);return;}
 list.forEach(n=>{const e=document.createElement("div");e.className="notice-item";e.textContent=n.message+" — "+n.at;box.append(e);});
}
$("calculatePrice").addEventListener("click",()=>{
 const type=$("calcType").value, pages=Number($("calcPages").value);
 const extras=[...document.querySelectorAll(".calc-extra:checked")].length;
 const score=(type==="personal"?1:type==="company"?2:3)+pages+extras;
 $("priceEstimate").textContent="امتیاز پیچیدگی پروژه: "+score+" از ۹. این فقط برآورد سطح کار است و قیمت نهایی پس از بررسی اعلام می‌شود.";
});
if($("couponForm"))$("couponForm").addEventListener("submit",async e=>{
 e.preventDefault();
 const code=$("couponInput").value.trim().toUpperCase();
 selectedDiscountCode=null;
 $("couponResult").textContent="در حال بررسی کد...";
 try{
  const {data,error}=await db.rpc("check_discount_code",{p_code:code});
  if(error)throw error;
  if(!data?.valid){
   $("couponResult").textContent=data?.message||"این کد معتبر نیست، منقضی شده یا ظرفیت استفاده آن تمام شده است.";return;
  }
  selectedDiscountCode=code;
  $("couponResult").textContent="کد معتبر است: "+data.discount_percent+"٪ تخفیف. هنگام ثبت سفارش دوباره در سرور بررسی و ثبت می‌شود.";
 }catch(error){$("couponResult").textContent="بررسی کد انجام نشد: "+error.message;}
});
async function loadReviews(){
 const box=$("reviewList");
 if(!box)return;
 box.replaceChildren();
 const loading=document.createElement("div");
 loading.className="notice-item";
 loading.textContent="در حال دریافت نظرات تأییدشده...";
 box.append(loading);
 try{
  const {data,error}=await db.from("reviews")
   .select("id,customer_name,rating,comment,created_at")
   .eq("is_approved",true)
   .order("created_at",{ascending:false})
   .limit(20);
  if(error) throw error;
  box.replaceChildren();
  if(!data.length){
   const empty=document.createElement("div");
   empty.className="notice-item";
   empty.textContent="هنوز نظری تأیید و منتشر نشده است.";
   box.append(empty);
   return;
  }
  data.forEach(r=>{
   const item=document.createElement("div");item.className="review-item";
   const title=document.createElement("strong");title.textContent=r.customer_name+" ";
   const stars=document.createElement("span");stars.className="stars";
   stars.textContent="★".repeat(r.rating)+"☆".repeat(5-r.rating);
   const body=document.createElement("p");body.textContent=r.comment;
   item.append(title,stars,body);box.append(item);
  });
 }catch(error){
  console.error("Review load error:",error);
  box.replaceChildren();
  const msg=document.createElement("div");msg.className="notice-item";
  msg.textContent="دریافت نظرات انجام نشد. لطفاً بعداً دوباره تلاش کن.";
  box.append(msg);
 }
}

$("reviewForm").addEventListener("submit",async e=>{
 e.preventDefault();
 const button=$("reviewSubmit");
 const name=$("reviewName").value.trim();
 const rating=Number($("reviewRating").value);
 const comment=$("reviewText").value.trim();
 if(name.length<2||name.length>50||comment.length<10||comment.length>500||rating<1||rating>5){alert("نام باید ۲ تا ۵۰ نویسه و متن نظر باید ۱۰ تا ۵۰۰ نویسه باشد.");return;}
 button.disabled=true;
 button.textContent="در حال ارسال...";
 try{
  const {error}=await db.from("reviews").insert({
   customer_name:name,
   rating:rating,
   comment:comment,
   is_approved:false
  });
  if(error)throw error;
  $("reviewForm").reset();
  alert("نظرت با موفقیت ثبت شد و پس از تأیید مدیر نمایش داده می‌شود.");
 }catch(error){
  console.error("Review submit error:",error);
  alert("ثبت نظر انجام نشد: "+(error.message||"خطای نامشخص"));
 }finally{
  button.disabled=false;
  button.textContent="ارسال نظر برای بررسی";
 }
});

$("clearNotifications").addEventListener("click",()=>{writeLocal("mwb-notifications",[]);renderNotices();});
renderNotices();loadReviews();


/* Initial authentication and chat state */
async function initializePage(){
 await refreshAuth();

 if(currentUser && $("chatPanel").classList.contains("open")){
  await loadChatMessages();
 }
}

initializePage();

})();
async function loadManagedPortfolio(){
 const publicDb=window.supabase.createClient("https://oczpjbwwogsydzkouxtj.supabase.co","sb_publishable_MS-mpTamnXY57k8pIllgVA_rRpqAEQ0");
 const box=document.getElementById("managedPortfolio"); if(!box)return;
 const {data,error}=await publicDb.from("portfolio_projects").select("id,title,description,category,image_url,project_url").eq("is_published",true).order("sort_order").order("created_at",{ascending:false});
 if(error){console.warn("Portfolio load:",error.message);return;}
 box.replaceChildren();
 (data||[]).forEach(project=>{
  const card=document.createElement("article");card.className="card portfolio reveal";
  if(project.image_url){const image=document.createElement("img");image.src=project.image_url;image.alt=project.title;image.loading="lazy";image.style.cssText="width:100%;height:180px;object-fit:cover;border-radius:14px 14px 0 0";card.append(image);}
  else{const art=document.createElement("div");art.className="preview-art";const label=document.createElement("strong");label.textContent=project.category||"نمونه‌کار";art.append(label);card.append(art);}
  const info=document.createElement("div");info.className="portfolio-info";const title=document.createElement("h3");title.textContent=project.title;const desc=document.createElement("p");desc.textContent=project.description||"";info.append(title,desc);
  if(project.project_url&&project.project_url.startsWith("https://")){const link=document.createElement("a");link.className="card-link";link.href=project.project_url;link.target="_blank";link.rel="noopener noreferrer";link.textContent="مشاهده پروژه ←";info.append(link);}
  card.append(info);box.append(card);
 });
}
loadManagedPortfolio();

/* Public blog, consultation, privacy-conscious page counts */
const publicDb=window.supabase.createClient("https://oczpjbwwogsydzkouxtj.supabase.co","sb_publishable_MS-mpTamnXY57k8pIllgVA_rRpqAEQ0");
const publicGet=id=>document.getElementById(id);
(async()=>{
 const path=location.pathname||'/';
 try{await publicDb.from('page_views').insert({page_path:path.slice(0,200)});}catch(e){console.debug('View counter unavailable');}
 const blogBox=publicGet('publicBlogPosts');
 if(blogBox){
  const {data,error}=await publicDb.from('blog_posts').select('id,title,slug,excerpt,cover_url,published_at').eq('is_published',true).order('published_at',{ascending:false}).limit(9);
  blogBox.replaceChildren();
  if(error||!data?.length){const p=document.createElement('p');p.className='muted';p.textContent='هنوز مقاله‌ای منتشر نشده است.';blogBox.append(p);}
  else data.forEach(post=>{const card=document.createElement('article');card.className='card';if(post.cover_url){const img=document.createElement('img');img.src=post.cover_url;img.alt=post.title;img.loading='lazy';img.style.cssText='width:100%;height:170px;object-fit:cover;border-radius:14px';card.append(img);}const h=document.createElement('h3');h.textContent=post.title;const p=document.createElement('p');p.textContent=post.excerpt||'';const a=document.createElement('a');a.className='card-link';a.href='blog.html?slug='+encodeURIComponent(post.slug);a.textContent='ادامه مقاله ←';card.append(h,p,a);blogBox.append(card);});
 }
 const form=publicGet('consultationForm');
 if(form){
  const {data}=await publicDb.auth.getUser();const user=data?.user;
  if(user){publicGet('consultMessage').textContent='حساب شما متصل است.';const meta=user.user_metadata||{};publicGet('consultName').value=meta.display_name||meta.full_name||'';}
  form.addEventListener('submit',async e=>{
   e.preventDefault();if(!user){publicGet('consultMessage').textContent='برای رزرو مشاوره ابتدا وارد حساب شو.';return;}
   const requestedAt=new Date(publicGet('consultDate').value);
   if(Number.isNaN(requestedAt.getTime())||requestedAt<=new Date()){publicGet('consultMessage').textContent='زمان پیشنهادی باید در آینده باشد.';return;}
   const btn=publicGet('consultSubmit');btn.disabled=true;
   const {error}=await publicDb.from('consultation_bookings').insert({user_id:user.id,customer_name:publicGet('consultName').value.trim(),contact:publicGet('consultContact').value.trim(),requested_at:requestedAt.toISOString(),topic:publicGet('consultTopic').value.trim()});
   btn.disabled=false;publicGet('consultMessage').textContent=error?'ثبت رزرو انجام نشد: '+error.message:'درخواست مشاوره ثبت شد؛ زمان نهایی پس از تأیید مدیر مشخص می‌شود.';
   if(!error)form.reset();
  });
 }
})();


/* PWA install and offline shell */
let installPromptEvent=null;
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPromptEvent=event;let btn=document.getElementById('installAppButton');if(!btn){btn=document.createElement('button');btn.id='installAppButton';btn.className='btn';btn.textContent='نصب اپلیکیشن';btn.style.cssText='position:fixed!important;bottom:82px!important;right:18px!important;left:auto!important;top:auto!important;z-index:39!important;display:inline-flex;width:auto;max-width:calc(100vw - 36px);white-space:nowrap;box-shadow:0 8px 25px #0005';document.body.append(btn);}btn.hidden=false;btn.onclick=async()=>{if(!installPromptEvent)return;installPromptEvent.prompt();await installPromptEvent.userChoice;installPromptEvent=null;btn.remove();};});
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(err=>console.warn('PWA registration failed',err)));
