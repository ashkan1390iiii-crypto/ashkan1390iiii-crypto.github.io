(()=>{
'use strict';
const SUPABASE_URL='https://oczpjbwwogsydzkouxtj.supabase.co';
const SUPABASE_KEY='sb_publishable_MS-mpTamnXY57k8pIllgVA_rRpqAEQ0';
const db=window.supabase?.createClient(SUPABASE_URL,SUPABASE_KEY);
const $=id=>document.getElementById(id);
const section=$('mfaSettings');
if(!db||!section)return;
const status=$('mfaStatus'), setup=$('mfaSetup'), qr=$('mfaQr'), secret=$('mfaSecret'), code=$('mfaCode'), verify=$('mfaVerify'), cancel=$('mfaCancel'), enable=$('mfaEnable'), disable=$('mfaDisable'), challenge=$('mfaChallenge'), challengeCode=$('mfaChallengeCode'), challengeVerify=$('mfaChallengeVerify');
let factorId='',pendingFactorId='',challengeId='';
const text=(value,error=false)=>{status.textContent=value||'';status.className='status'+(error?' error':'')};
const normalizeCode=value=>String(value||'').replace(/\D/g,'').slice(0,8);
function setBusy(button,busy){if(button)button.disabled=busy}
function hideSetup(){setup.hidden=true;qr.hidden=true;secret.hidden=true;verify.hidden=true;cancel.hidden=true;code.value='';pendingFactorId=''}
function showSetup(data){pendingFactorId=data.id;setup.hidden=false;qr.hidden=false;secret.hidden=false;verify.hidden=false;cancel.hidden=false;qr.src='data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(data.totp.qr_code);secret.textContent=data.totp.secret||'—';code.focus()}
async function list(){
 const {data,error}=await db.auth.mfa.listFactors();
 if(error)throw error;
 const totp=(data?.totp||[]).filter(item=>item.status==='verified');
 factorId=totp[0]?.id||'';
 section.dataset.enabled=factorId?'true':'false';
 $('mfaEnabledState').textContent=factorId?'فعال است':'فعال نشده است';
 $('mfaEnabledState').className='pill '+(factorId?'mfa-on':'mfa-off');
 enable.hidden=Boolean(factorId);disable.hidden=!factorId;challenge.hidden=!factorId;
 if(!factorId)text('برای افزایش امنیت، یک برنامه Authenticator مانند Google Authenticator یا Microsoft Authenticator وصل کن.');
 else text('تأیید دومرحله‌ای TOTP برای این حساب فعال است.');
}
async function begin(){
 setBusy(enable,true);text('در حال ساخت عامل امنیتی...');
 try{const {data,error}=await db.auth.mfa.enroll({factorType:'totp',friendlyName:'Veblixa account'});if(error)throw error;showSetup(data);text('QR را با برنامه Authenticator اسکن کن، سپس کد شش‌رقمی همان برنامه را وارد کن.')}catch(error){text('شروع فعال‌سازی انجام نشد: '+(error.message||'خطای نامشخص'),true)}finally{setBusy(enable,false)}
}
async function confirmEnrollment(){
 const value=normalizeCode(code.value);if(!pendingFactorId||value.length<6){text('کد شش‌رقمی برنامه Authenticator را وارد کن.',true);return}
 setBusy(verify,true);text('در حال تأیید کد...');
 try{const {data:challengeData,error:challengeError}=await db.auth.mfa.challenge({factorId:pendingFactorId});if(challengeError)throw challengeError;const {error}=await db.auth.mfa.verify({factorId:pendingFactorId,challengeId:challengeData.id,code:value});if(error)throw error;hideSetup();await list();text('تأیید دومرحله‌ای با موفقیت فعال شد. نشست‌های دیگر ممکن است نیاز به ورود دوباره داشته باشند.')}catch(error){text('کد تأیید معتبر نیست یا منقضی شده است: '+(error.message||'خطای نامشخص'),true)}finally{setBusy(verify,false)}
}
async function remove(){
 if(!factorId||!confirm('تأیید دومرحله‌ای این حساب حذف شود؟'))return;
 setBusy(disable,true);text('در حال حذف عامل امنیتی...');
 try{const {error}=await db.auth.mfa.unenroll({factorId});if(error)throw error;await list();text('تأیید دومرحله‌ای حذف شد. برای حساب‌های مدیر، دوباره فعال‌کردن آن توصیه می‌شود.')}catch(error){text('حذف عامل انجام نشد. برای حذف عامل فعال ممکن است ابتدا یک چالش MFA لازم باشد: '+(error.message||'خطای نامشخص'),true)}finally{setBusy(disable,false)}
}
async function startChallenge(){
 if(!factorId){text('ابتدا تأیید دومرحله‌ای را فعال کن.',true);return}
 setBusy(challenge,true);text('در حال آماده‌سازی چالش ورود...');
 try{const {data,error}=await db.auth.mfa.challenge({factorId});if(error)throw error;challengeId=data.id;challengeCode.hidden=false;challengeVerify.hidden=false;challengeCode.focus();text('کد برنامه Authenticator را وارد و تأیید کن.')}catch(error){text('چالش MFA آماده نشد: '+(error.message||'خطای نامشخص'),true)}finally{setBusy(challenge,false)}
}
async function verifyChallenge(){
 const value=normalizeCode(challengeCode.value);if(!challengeId||value.length<6){text('کد شش‌رقمی را وارد کن.',true);return}
 setBusy(challengeVerify,true);text('در حال بررسی چالش...');
 try{const {error}=await db.auth.mfa.verify({factorId,challengeId,code:value});if(error)throw error;challengeId='';challengeCode.value='';challengeCode.hidden=true;challengeVerify.hidden=true;text('چالش با موفقیت تأیید شد؛ سطح امنیت نشست شما افزایش یافت.')}catch(error){text('تأیید چالش انجام نشد: '+(error.message||'خطای نامشخص'),true)}finally{setBusy(challengeVerify,false)}
}
enable.addEventListener('click',begin);verify.addEventListener('click',confirmEnrollment);cancel.addEventListener('click',()=>{hideSetup();list().catch(error=>text(error.message,true))});disable.addEventListener('click',remove);challenge.addEventListener('click',startChallenge);challengeVerify.addEventListener('click',verifyChallenge);code.addEventListener('input',()=>{code.value=normalizeCode(code.value)});challengeCode.addEventListener('input',()=>{challengeCode.value=normalizeCode(challengeCode.value)});
(async()=>{try{const {data,error}=await db.auth.getUser();if(error||!data?.user){section.hidden=true;return}await list()}catch(error){text('وضعیت MFA دریافت نشد: '+(error.message||'خطای نامشخص'),true)}})();
})();
