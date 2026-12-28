
"use strict";
const cfg=window.MOEDSH_CONFIG||{};
const configured=!!(cfg.SUPABASE_URL&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_URL.includes("YOUR_")&&!cfg.SUPABASE_ANON_KEY.includes("YOUR_"));
const supabaseSdk=window.supabase;const db=configured&&supabaseSdk?.createClient?supabaseSdk.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;window.__didbanSupabase=db;
const $=id=>document.getElementById(id), esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
document.addEventListener('error',e=>{const img=e.target;if(!(img instanceof HTMLImageElement))return;if(img.dataset.fallback==='cover'){const box=document.createElement('div');box.className='global-book-cover global-book-cover-placeholder';box.textContent='▤';img.replaceWith(box)}else if(img.dataset.fallback==='remove'){img.remove()}},true);
const fa=n=>String(n).replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[d]);
const afghanMonths=["حمل","ثور","جوزا","سرطان","اسد","سنبله","میزان","عقرب","قوس","جدی","دلو","حوت"];
const afghanDateFormatter=new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn",{timeZone:"Asia/Kabul",year:"numeric",month:"numeric",day:"numeric"});
function afghanDateParts(value){const d=new Date(value);if(Number.isNaN(d.getTime()))return null;const p={};for(const x of afghanDateFormatter.formatToParts(d))if(x.type!=="literal")p[x.type]=x.value;return p}
function afghanDate(value,withTime=false){const p=afghanDateParts(value);if(!p)return "";const month=afghanMonths[Number(p.month)-1]||"";let out=`${fa(p.day)} ${month} ${fa(p.year)}`;if(withTime){const t=new Intl.DateTimeFormat("fa-AF",{hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZone:"Asia/Kabul"}).format(new Date(value));out+=`، ${t}`}return out}
const afghanDayKey=value=>{const p=afghanDateParts(value);return p?`${p.year}-${p.month}-${p.day}`:""};
const fmt=d=>afghanDate(d,true);
function countTo(el,n){const from=el._n||0;el._n=n;if(matchMedia("(prefers-reduced-motion: reduce)").matches||from===n){el.textContent=fa(n);return}const t0=performance.now(),d=700;(function f(t){const p=Math.min(1,(t-t0)/d),e=1-Math.pow(1-p,3);el.textContent=fa(Math.round(from+(n-from)*e));if(p<1)requestAnimationFrame(f)})(t0)}
const avCache={};
async function avatarSrc(path){if(!path)return "";const raw=String(path).trim();if(/^https?:\/\//i.test(raw))return raw;if(!db)return "";const key=raw.replace(/^avatars\//,"").replace(/^\//,"");const cached=avCache[key];if(cached&&Date.now()-cached.time<50*60*1000&&cached.url)return cached.url;let u="";try{u=db.storage.from("avatars").getPublicUrl(key).data?.publicUrl||""}catch(error){console.warn("Avatar public URL:",error?.message||error)}if(!u){try{const r=await db.storage.from("avatars").createSignedUrl(key,3600);u=r.data?.signedUrl||""}catch(error){console.warn("Avatar signed URL:",error?.message||error)}}if(u)avCache[key]={url:u,time:Date.now()};return u}
function avHtml(name,src,cls=""){const ch=name?esc(String(name).trim().charAt(0)):"👤";return `<span class="av ${cls}"><b>${ch}</b>${src?`<img src="${esc(src)}" alt="" data-fallback="remove">`:""}</span>`}
const cats=["همه","عمومی","اخبار درسی","امتحانات","پروژه‌ها","برنامه‌ها"];
let session=null, profile=null, admin=null, news=[], books=[], activeCat="همه", currentArticle=null, authMode="login", adminTab="overview";
function say(id,t){$(id).textContent=t}
function open(id){$(id).classList.add("show")}
function close(id){$(id)?.classList.remove("show")}
function setAuthGate(authenticated){document.body.classList.remove("auth-locked");if(authenticated){$("authModal")?.classList.remove("show");document.querySelector(".guest-signup-nudge")?.remove()}else if(db){showGuestSignupNudge()}}
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>close(b.dataset.close));
document.querySelectorAll(".overlay").forEach(o=>o.addEventListener("click",e=>{if(e.target===o)close(o.id)}));
function themeSet(){
 const root=document.documentElement;
 const explicit=root.getAttribute("data-theme");
 if(explicit!=="dark"&&explicit!=="light")root.removeAttribute("data-theme");
 const systemDark=window.matchMedia?.("(prefers-color-scheme: dark)").matches||false;
 const dark=explicit==="dark"||(explicit!=="light"&&systemDark);
 const themeMeta=document.querySelector('meta[name="theme-color"]');
 if(themeMeta)themeMeta.content=dark?"#0b1521":"#eaf0f4";
}
themeSet();
if($("accountBtn"))$("accountBtn").onclick=()=>{if(session){renderProfile();open("profileModal")}else{authMode="login";renderAuth();open("authModal")}};

if($("notifBtn"))$("notifBtn").onclick=async()=>{if(!session){authMode="login";renderAuth();open("authModal");return}await loadNotifications();if(session){await db.from("notifications").update({read_at:new Date().toISOString()}).eq("user_id",session.user.id).is("read_at",null);$("notifCount")?.classList.add("hidden")}open("notifModal")};
$("adminOpen")?.addEventListener("click",()=>open("adminModal"));$("adminOpenCard")?.addEventListener("click",()=>open("adminModal"));
function renderAuth(){const signup=authMode==="signup";$("authTitle").textContent=signup?"ساخت حساب کاربری":"ورود به حساب";$("authSubmit").textContent=signup?"ثبت‌نام":"ورود";$("nameField").classList.toggle("hidden",!signup);$("authName").required=signup;$("loginTab").classList.toggle("active",!signup);$("signupTab").classList.toggle("active",signup);say("authMsg","")}
$("loginTab").onclick=()=>{authMode="login";renderAuth()};$("signupTab").onclick=()=>{authMode="signup";renderAuth()};
$("authForm").onsubmit=async e=>{e.preventDefault();if(!db){say("authMsg","ابتدا فایل config.js را با اطلاعات پروژه Supabase تنظیم کنید.");return}const email=$("authEmail").value.trim(),password=$("authPassword").value;if(authMode==="signup"){const {data,error}=await db.auth.signUp({email,password,options:{data:{display_name:$("authName").value.trim()},emailRedirectTo:new URL("./auth-callback.html",location.href).href}});if(error){say("authMsg","ثبت‌نام ناموفق: "+error.message);return}say("authMsg",data.session?"حساب ساخته شد.":"حساب ساخته شد؛ ایمیل خود را برای تأیید بررسی کنید.");if(data.session){await afterAuth(data.session);close("authModal")}}else{const {data,error}=await db.auth.signInWithPassword({email,password});if(error){say("authMsg","ورود ناموفق: "+error.message);return}await afterAuth(data.session);close("authModal")}};
$("forgotBtn").onclick=async()=>{if(!db)return say("authMsg","اتصال پایگاه داده تنظیم نشده است.");const email=$("authEmail").value.trim();if(!email)return say("authMsg","ابتدا ایمیل خود را وارد کنید.");const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:new URL("./auth-callback.html?flow=recovery",location.href).href});say("authMsg",error?"خطا: "+error.message:"اگر این ایمیل در دیدبان ثبت شده باشد، لینک بازیابی رمز به آن ارسال می‌شود. پوشه Spam را نیز بررسی کنید.")};
async function afterAuth(s){session=s;await loadProfile();await checkAdmin();await updateAccountButton();await loadNotifications();await updatePushStatus();document.querySelector(".guest-signup-nudge")?.remove()}
async function loadProfile(){if(!db||!session)return;let {data,error}=await db.from("profiles").select("*").eq("id",session.user.id).maybeSingle();if(!data){const {data:d}=await db.from("profiles").upsert({id:session.user.id,display_name:session.user.user_metadata?.display_name||session.user.email.split("@")[0]}).select().single();data=d}profile=data}
let adminCheckError="";
async function checkAdmin(){admin=null;adminCheckError="";if(!db||!session){renderAdminGate();return}const {data,error}=await db.from("admin_members").select("role,permissions").eq("user_id",session.user.id).maybeSingle();if(error)adminCheckError=error.message;admin=data||null;renderAdminGate()}
async function updateAccountButton(){const nm=session?(profile?.display_name||"پروفایل"):"ورود / ثبت‌نام";const btn=$("accountBtn");if(btn){btn.innerHTML=avHtml(session?nm:"","")+`<span class="nm">${esc(nm)}</span>`;btn.title=nm;btn.classList.toggle("has-user",!!session)}const heroAccount=$("heroAccount");if(heroAccount)heroAccount.classList.toggle("hidden",!!session);const adminButton=$("adminOpen");if(adminButton)adminButton.classList.toggle("hidden",!admin);const adminCard=$("adminOpenCard");if(adminCard)adminCard.classList.toggle("hidden",!admin);if(session&&btn){const meta=session.user?.user_metadata||{};const candidates=[profile?.avatar_path,profile?.avatar_url,profile?.photo_url,meta.avatar_url,meta.picture,meta.photo_url,meta.picture_url,meta.avatar].filter(Boolean);let src="";for(const candidate of candidates){const candidateUrl=await avatarSrc(candidate);if(!candidateUrl)continue;const valid=await new Promise(resolve=>{const probe=new Image();probe.onload=()=>resolve(true);probe.onerror=()=>resolve(false);probe.src=candidateUrl});if(valid){src=candidateUrl;break}}const av=btn.querySelector(".av");if(av){av.querySelector("img")?.remove();if(src){const img=document.createElement("img");img.src=src;img.alt="تصویر پروفایل";img.onerror=()=>img.remove();av.appendChild(img)}}}}
async function renderProfile(){if(!session)return;const p=profile||{};const meta=session.user?.user_metadata||{};const source=p.avatar_path||p.avatar_url||meta.avatar_url||meta.picture||meta.photo_url||"";const image=await avatarSrc(source);$("profileContent").innerHTML=`<div class="pcard">${avHtml(p.display_name,image,"big")}<div><b>${esc(p.display_name||"")}</b><small class="muted">${esc(session.user.email)}</small></div></div><form id="profileForm"><div class="field"><label>نام نمایشی</label><input id="profileName" maxlength="60" value="${esc(p.display_name||"")}"></div><div class="field"><label>درباره من</label><textarea id="profileBio" maxlength="300">${esc(p.bio||"")}</textarea></div><div class="field"><label>عکس پروفایل</label><input id="avatarFile" type="file" accept="image/jpeg,image/png,image/webp"></div><button class="btn primary">ذخیره پروفایل</button></form><p class="muted">${esc(session.user.email)}</p><button class="btn danger" id="signOutBtn">خروج از حساب</button><div class="statusline" id="profileMsg"></div>`;$("profileForm").onsubmit=saveProfile;$("avatarFile").onchange=e=>{const f=e.target.files[0],a=document.querySelector("#profileContent .av");if(!f||!a)return;a.querySelector("img")?.remove();const url=URL.createObjectURL(f);a.insertAdjacentHTML("beforeend",`<img src="${url}" alt="تصویر پروفایل">`)};$("signOutBtn").onclick=async()=>{await db.auth.signOut();session=null;profile=null;admin=null;updateAccountButton();close("profileModal");renderAdminGate()}}
async function saveProfile(e){e.preventDefault();if(!db||!session)return;let avatar=profile?.avatar_path||null;const f=$("avatarFile").files[0];if(f){if(f.size>2*1024*1024)return say("profileMsg","حجم عکس باید کمتر از ۲ مگابایت باشد.");if(!["image/jpeg","image/png","image/webp"].includes(f.type))return say("profileMsg","نوع عکس مجاز نیست.");const path=session.user.id+"/"+crypto.randomUUID()+"."+f.name.split(".").pop().toLowerCase();const {error}=await db.storage.from("avatars").upload(path,f,{upsert:false,contentType:f.type});if(error)return say("profileMsg","بارگذاری عکس ناموفق: "+error.message);avatar=path}const patch={display_name:$("profileName").value.trim(),bio:$("profileBio").value.trim(),avatar_path:avatar,updated_at:new Date().toISOString()};const {data,error}=await db.from("profiles").update(patch).eq("id",session.user.id).select().single();if(error)return say("profileMsg","ذخیره ناموفق: "+error.message);profile=data;updateAccountButton();say("profileMsg","پروفایل ذخیره شد.")}
async function loadNews(){if(!db)return;say("connection","در حال دریافت خبرها…");try{const {data,error}=await db.from("announcements").select("id,title,body,category,importance,created_at,image_url").eq("is_published",true).order("created_at",{ascending:false}).limit(60);if(error)throw error;news=data||[];say("connection","");renderNews()}catch(error){say("connection","دریافت خبرها ناموفق بود. اتصال اینترنت را بررسی و دوباره تلاش کنید.");console.warn("News loading failed:",error)}}
function renderNews(){const q=$("search").value.trim().toLowerCase();const arr=news.filter(n=>(activeCat==="همه"||n.category===activeCat)&&(!q||(n.title+" "+n.body+" "+n.category).toLowerCase().includes(q)));$("newsGrid").innerHTML=arr.length?arr.map(n=>`<article class="card news">${n.image_url?`<img src="${esc(n.image_url)}" loading="lazy" alt="">`:""}<div><span class="tag ${n.importance==="urgent"?"urgent":""}">${esc(n.category)}${n.importance==="urgent"?" • فوری":""}</span></div><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p><div class="news-foot"><small>${fmt(n.created_at)}</small><button class="read" data-open-news="${n.id}">مطالعه کامل ←</button></div></article>`).join(""):'<div class="empty">خبری برای نمایش پیدا نشد.</div>';countTo($("totalNews"),news.length);const day=afghanDayKey(new Date());countTo($("todayNews"),news.filter(n=>afghanDayKey(n.created_at)===day).length);countTo($("urgentNews"),news.filter(n=>n.importance==="urgent").length);$("filters").innerHTML=cats.map(c=>`<button class="filter ${activeCat===c?"active":""}" data-cat="${c}">${c}</button>`).join("");document.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>{activeCat=b.dataset.cat;renderNews()});$("newsGrid").onclick=e=>{const b=e.target.closest("[data-open-news]");if(!b)return;e.preventDefault();e.stopPropagation();openArticle(b.getAttribute("data-open-news"))}}
if($("search"))$("search").oninput=renderNews;$("localBookSearch")?.addEventListener("input",renderLocalBooks);if($("heroScrollNews"))$("heroScrollNews").onclick=()=>$("news")?.scrollIntoView({behavior:"smooth"});
async function openArticle(id){
 let n=news.find(x=>String(x.id)===String(id));
 if(!n&&db){
  try{const {data,error}=await db.from("announcements").select("id,title,body,category,importance,created_at,image_url").eq("id",id).eq("is_published",true).maybeSingle();if(error)throw error;n=data||null}
  catch(error){console.error("Announcement lookup failed:",error);say("connection","بازکردن پیام ناموفق بود؛ اتصال اینترنت یا دسترسی خبر را بررسی کنید.");return}
 }
 if(!n){say("connection","این پیام پیدا نشد یا دیگر منتشر نیست.");return}
 currentArticle=n;
 $("articleTitle").textContent=n.title||"اطلاعیه";
 $("articleMeta").textContent=(n.category||"عمومی")+" • "+fmt(n.created_at);
 $("articleBody").textContent=n.body||"متنی برای این اطلاعیه ثبت نشده است.";
 $("articleImage").innerHTML=n.image_url?'<img src="'+esc(n.image_url)+'" alt="" style="max-width:100%;border-radius:13px;margin:15px 0">':"";
 $("commentForm").classList.toggle("hidden",!session);
 say("commentMsg",session?"":"برای ثبت نظر، وارد حساب کاربری شوید.");
 $("commentsList").innerHTML='<p class="muted">در حال دریافت نظرات…</p>';
 open("articleModal");
 try{await loadComments()}catch(error){console.warn("Comments loading:",error);$("commentsList").innerHTML='<p class="muted">دریافت نظرات ممکن نشد؛ متن اطلاعیه همچنان قابل مطالعه است.</p>'}
}
async function loadCommentAuthors(rows){
if(!rows||!rows.length)return [];
// Use the author-name snapshot stored with each comment; do not query private profiles.
return rows.map(c=>({...c,author_name:c.author_name||"کاربر"}));
}
async function loadComments(){
if(!db||!currentArticle)return;
const {data,error}=await db.from("comments").select("id,body,created_at,user_id,author_name").eq("announcement_id",currentArticle.id).eq("status","approved").order("created_at",{ascending:true});
if(error){console.warn("Comments loading:",error.message);$("commentsList").innerHTML="خطا در دریافت نظرات";return}
const rows=await loadCommentAuthors(data||[]);
$("commentsList").innerHTML=(rows.map(c=>`<div class="comment"><b>${esc(c.author_name)}</b><small> • ${fmt(c.created_at)}</small><div>${esc(c.body)}</div></div>`).join("")||'<p class="muted">هنوز نظری ثبت نشده است.</p>')+(!session?'<div class="guest-signup-inline"><b>در گفت‌وگوی صنف سهم بگیرید</b><p>با حساب رایگان می‌توانید نظر بگذارید و در گروه‌ها عضو شوید.</p><button type="button" class="btn primary" id="articleSignupBtn">ساخت حساب رایگان</button></div>':"");$("articleSignupBtn")?.addEventListener("click",()=>{authMode="signup";renderAuth();open("authModal")});
}
$("commentForm").onsubmit=async e=>{e.preventDefault();if(!session||!currentArticle)return;const body=$("commentText").value.trim();if(body.length<2)return say("commentMsg","نظر بسیار کوتاه است.");const {data:created,error}=await db.from("comments").insert({announcement_id:currentArticle.id,user_id:session.user.id,body,status:"pending"}).select("id").single();if(error)return say("commentMsg","ارسال نظر ناموفق: "+error.message);$("commentText").value="";say("commentMsg","نظر شما ثبت شد و پس از بررسی مدیر منتشر می‌شود.");};
// کتابخانه جهانی: جستجو در APIهای عمومی؛ هیچ کلید محرمانه‌ای در مرورگر لازم نیست.
let globalBooks=[];
const globalLangCodes={fa:['per','fas','ara'],en:['eng']};
function safeHttpUrl(value){try{const u=new URL(String(value||''),location.href);if(u.protocol!=='https:'||u.username||u.password)return '';return u.href}catch(_){return ''}}
function safeReaderUrl(value){const safe=safeHttpUrl(value);if(!safe)return '';const host=new URL(safe).hostname.toLowerCase();return ['books.google.com','archive.org','www.archive.org','directory.doabooks.org','www.doabooks.org','hdl.handle.net','www.gutenberg.org','gutenberg.org'].includes(host)?safe:''}
function cleanBookText(v){return String(v??'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()}
function bookLangLabel(v){const x=String(v||'').toLowerCase();if(['fa','per','fas','prs','fa-af','persian','dari'].some(k=>x.includes(k)))return 'فارسی / دری';if(['en','eng','english'].some(k=>x.includes(k)))return 'انگلیسی';return v||'نامشخص'}
function normalBook(b){return {...b,title:cleanBookText(b.title)||'بدون عنوان',author:cleanBookText(b.author)||'نویسنده نامشخص',description:cleanBookText(b.description),language:bookLangLabel(b.language)}}
async function fetchOpenLibrary(q,lang){
 const makeUrl=filtered=>{let url='https://openlibrary.org/search.json?q='+encodeURIComponent(q)+'&limit=18&fields=key,title,author_name,first_publish_year,cover_i,language,edition_count';if(filtered&&lang==='fa')url+='&language=per';if(filtered&&lang==='en')url+='&language=eng';return url};
 let r=await fetch(makeUrl(true),{headers:{Accept:'application/json'}});
 if(!r.ok)throw Error('Open Library HTTP '+r.status);
 let j=await r.json(),docs=j.docs||[];
 // بعضی نسخه‌های API کد زبان فارسی/دری را ناقص ثبت کرده‌اند؛ در صورت نتیجه صفر، جستجوی عمومی انجام بده.
 if(!docs.length&&lang!=='all'){
  r=await fetch(makeUrl(false),{headers:{Accept:'application/json'}});
  if(!r.ok)throw Error('Open Library HTTP '+r.status);
  j=await r.json();docs=j.docs||[];
 }
 return docs.map(x=>normalBook({source:'Open Library',sourceKey:x.key,title:x.title,author:(x.author_name||[]).slice(0,3).join('، '),year:x.first_publish_year,cover:x.cover_i?'https://covers.openlibrary.org/b/id/'+x.cover_i+'-M.jpg':null,language:(x.language||[]).join(', '),description:(x.edition_count||1)+' نسخه ثبت‌شده',readUrl:'https://openlibrary.org'+x.key,sourceUrl:'https://openlibrary.org'+x.key,downloadUrl:null,access:'اطلاعات کتاب؛ دریافت فایل به صفحه نسخه وابسته است'}))
}
async function fetchGoogleBooks(q,lang){let url='https://www.googleapis.com/books/v1/volumes?q='+encodeURIComponent(q)+'&maxResults=18';if(lang==='fa')url+='&langRestrict=fa';if(lang==='en')url+='&langRestrict=en';const r=await fetch(url);if(!r.ok)throw Error('Google Books');const j=await r.json();return (j.items||[]).map(x=>{const v=x.volumeInfo||{},a=x.accessInfo||{},pdf=a.pdf||{},epub=a.epub||{};const canPreview=!!v.previewLink&&['PARTIAL','ALL_PAGES'].includes(a.viewability);const readerUrl=canPreview?'https://books.google.com/books?id='+encodeURIComponent(x.id)+'&printsec=frontcover&output=embed':null;const downloadUrl=pdf.isAvailable&&pdf.downloadLink?pdf.downloadLink:(epub.isAvailable&&epub.downloadLink?epub.downloadLink:null);return normalBook({source:'Google Books',sourceKey:x.id,title:v.title,author:(v.authors||[]).join('، '),year:(v.publishedDate||'').slice(0,4),cover:v.imageLinks?.thumbnail?.replace('http://','https://')||null,language:v.language,description:v.description||v.publisher||'',readUrl:readerUrl,readerUrl,sourceUrl:v.infoLink||'https://books.google.com/',downloadUrl,access:readerUrl?'پیش‌نمایش قابل مطالعه در دیدبان':downloadUrl?'فایل قابل دریافت':'فقط اطلاعات / پیش‌نمایش محدود'})})}
async function fetchDOAB(q,lang){let query=q;if(lang==='fa')query='('+q+') AND (dc.language:per OR dc.language:fas OR dc.language:prs)';if(lang==='en')query='('+q+') AND dc.language:eng';const url='https://directory.doabooks.org/rest/search?query='+encodeURIComponent(query)+'&expand=metadata,bitstreams';const r=await fetch(url,{headers:{Accept:'application/json'}});if(!r.ok)throw Error('DOAB');const j=await r.json();const records=j.searchResult?.objects||j.results||j.items||j._embedded?.objects||[];const metaValue=(meta,key)=>{if(Array.isArray(meta)){const x=meta.find(v=>(v.key||v.element||v.name)===key);return x?.value||x?.text||''}if(meta&&typeof meta==='object')return meta[key]?.value||meta[key]||'';return ''};return records.map(x=>{const m=x.metadata||x.metadataList||[];const title=metaValue(m,'dc.title')||x.name||x.title;const author=metaValue(m,'dc.contributor.author')||metaValue(m,'dc.creator');const language=metaValue(m,'dc.language');const bitstreams=x.bitstreams||x._embedded?.bitstreams||[];const file=bitstreams.find(f=>/pdf/i.test((f.mimeType||'')+' '+(f.name||f.fileName||'')));let dl=file?.retrieveLink||file?.link||file?.downloadUrl||null;if(dl&&dl.startsWith('/'))dl='https://directory.doabooks.org'+dl;const handle=x.handle||metaValue(m,'dc.identifier.uri');const itemUrl=handle?(String(handle).startsWith('http')?handle:'https://hdl.handle.net/'+String(handle).replace(/^.*\//,'')):x.link||'https://www.doabooks.org/';const isPdf=!!dl&&/\.pdf(?:$|[?#])/i.test(dl);return normalBook({source:'DOAB',sourceKey:x.uuid||x.id||handle,title,author,year:metaValue(m,'dc.date.issued'),language,description:metaValue(m,'dc.description.abstract')||'کتاب دانشگاهی با دسترسی آزاد؛ فایل فقط در صورت ارائه رسمی ناشر فعال می‌شود.',cover:null,readUrl:isPdf?dl:null,readerUrl:isPdf?dl:null,sourceUrl:itemUrl,downloadUrl:dl,access:dl?'فایل رسمی دسترسی آزاد':'فقط صفحه معرفی ناشر'})}).filter(x=>x.title)}
async function fetchArchive(q,lang){
 let query='('+q.replace(/[()]/g,' ') +') AND mediatype:texts';
 if(lang==='fa')query+=' AND (language:per OR language:fas OR language:prs)';
 if(lang==='en')query+=' AND language:eng';
 const makeUrl=qstr=>'https://archive.org/advancedsearch.php?q='+encodeURIComponent(qstr)+'&fl[]=identifier,title,creator,year,language&rows=10&page=1&output=json';
 let r=await fetch(makeUrl(query),{headers:{Accept:'application/json'}});
 if(!r.ok)throw Error('Internet Archive HTTP '+r.status);
 let j=await r.json(),docs=j.response?.docs||[];
 // اگر کد زبان در آرشیو ناقص باشد، یک بار بدون فیلتر زبان جستجو می‌کنیم.
 if(!docs.length&&lang!=='all'){
  r=await fetch(makeUrl('('+q.replace(/[()]/g,' ') +') AND mediatype:texts'),{headers:{Accept:'application/json'}});
  if(!r.ok)throw Error('Internet Archive HTTP '+r.status);
  j=await r.json();docs=j.response?.docs||[];
 }
 // فهرست کتاب‌ها را حتی در صورت کندی متادیتا فوراً برمی‌گردانیم؛ فقط برای پنج مورد اول فایل را بررسی می‌کنیم.
 const details=await Promise.all(docs.slice(0,5).map(async x=>{
  try{
   const response=await Promise.race([fetch('https://archive.org/metadata/'+encodeURIComponent(x.identifier),{headers:{Accept:'application/json'}}),new Promise((_,reject)=>setTimeout(()=>reject(new Error('metadata timeout')),6500))]);
   if(!response.ok)return {identifier:x.identifier};
   const meta=await response.json();
   const restricted=!!(meta.metadata?.['access-restricted-item']||meta.metadata?.access==='restricted');
   if(restricted)return {identifier:x.identifier,restricted:true};
   const files=(meta.files||[]).filter(file=>file.name&&/\.(pdf|epub)$/i.test(file.name)&&String(file.private||'false')!=='true'&&!/encrypted|protected/i.test(file.name));
   const file=files.find(v=>/\.pdf$/i.test(v.name))||files.find(v=>/\.epub$/i.test(v.name));
   if(!file)return {identifier:x.identifier};
   const url='https://archive.org/download/'+encodeURIComponent(x.identifier)+'/'+file.name.split('/').map(encodeURIComponent).join('/');
   return {identifier:x.identifier,downloadUrl:url,readerUrl:/\.pdf$/i.test(file.name)?url:null,pdf:/\.pdf$/i.test(file.name)};
  }catch(_){return {identifier:x.identifier}}
 }));
 const byId=new Map(details.map(x=>[x.identifier,x]));
 return docs.map(x=>{
  const d=byId.get(x.identifier)||{};
  const access=d.restricted?'دسترسی محدود یا امانتی':d.downloadUrl?(d.pdf?'PDF عمومی؛ مطالعه و دانلود':'EPUB عمومی؛ دانلود'):'صفحه کتاب در Internet Archive؛ وضعیت فایل را در منبع ببینید';
  return normalBook({source:'Internet Archive',sourceKey:x.identifier,title:x.title,author:Array.isArray(x.creator)?x.creator.slice(0,3).join('، '):x.creator,year:x.year,cover:'https://archive.org/services/img/'+encodeURIComponent(x.identifier),language:x.language,description:d.downloadUrl?'نسخه فایل از منبع اصلی شناسایی شد.':'برای دیدن نسخه‌ها و شرایط دسترسی، صفحه اصلی کتاب را باز کنید.',readUrl:d.readerUrl||null,readerUrl:d.readerUrl||null,sourceUrl:'https://archive.org/details/'+encodeURIComponent(x.identifier),downloadUrl:d.downloadUrl||null,access});
 });
}
async function fetchGutenberg(q,lang){let url='https://gutendex.com/books/?search='+encodeURIComponent(q)+'&page_size=18';if(lang==='fa')url+='&languages=fa';if(lang==='en')url+='&languages=en';const r=await fetch(url);if(!r.ok)throw Error('Project Gutenberg');const j=await r.json();return (j.results||[]).map(x=>{const fm=x.formats||{};const html=fm['text/html; charset=utf-8']||fm['text/html']||fm['text/html; charset=iso-8859-1']||null;const epub=fm['application/epub+zip']||null;return normalBook({source:'Project Gutenberg',sourceKey:String(x.id),title:x.title,author:(x.authors||[]).map(a=>a.name).join('، '),language:(x.languages||[]).join(', '),cover:fm['image/jpeg']||null,description:'کتاب دیجیتال رایگان از مجموعه Project Gutenberg.',readerUrl:html,readUrl:html,downloadUrl:epub||null,sourceUrl:'https://www.gutenberg.org/ebooks/'+x.id,access:epub?'دانلود EPUB رایگان':html?'مطالعه آنلاین رایگان؛ فایل دانلودی مستقیم موجود نیست':'صفحه معرفی کتاب'})}).filter(x=>x.title)}
function globalBookCard(b,i){const coverUrl=safeHttpUrl(b.cover),downloadUrl=safeHttpUrl(b.downloadUrl),sourceUrl=safeHttpUrl(b.sourceUrl);const canRead=!!safeReaderUrl(b.readerUrl);const cover=coverUrl?`<img class="global-book-cover" src="${esc(coverUrl)}" alt="جلد ${esc(b.title)}" loading="lazy" referrerpolicy="no-referrer" data-fallback="cover">`:'<div class="global-book-cover global-book-cover-placeholder">▤</div>';return `<article class="card global-book-card">${cover}<div class="global-book-info"><h3>${esc(b.title)}</h3><p>${esc(b.author)}${b.year?' · '+esc(b.year):''}</p><div class="global-book-tags"><span>${esc(b.language)}</span><span>${esc(b.source)}</span><span>${esc(b.access||'دسترسی متغیر')}</span></div>${b.description?`<p>${esc(b.description.slice(0,180))}</p>`:''}<div class="global-book-actions">${canRead?`<button type="button" class="primary-action" data-read-global="${i}">مطالعه در دیدبان</button>`:''}${downloadUrl?`<button type="button" data-download-global="${i}">دانلود کتاب</button>`:''}<button type="button" data-save-global="${i}">ذخیره کتاب</button><a href="${esc(sourceUrl||'#')}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">منبع اصلی</a></div>${downloadUrl?`<div class="download-progress" data-global-progress="${i}" hidden><div class="download-track"><span></span></div><small>آماده دانلود...</small></div>`:''}</div></article>`}
async function searchGlobalBooks(e){
 e?.preventDefault();
 const q=$('globalBookQuery').value.trim(),lang=$('globalLanguage').value,source=$('globalSource').value;
 if(!q)return;
 const status=$('globalLibraryStatus'),grid=$('globalBooksGrid'),btn=$('globalSearchBtn');
 const oldLabel=btn.textContent;
 btn.disabled=true;btn.setAttribute('aria-busy','true');btn.innerHTML='<span class="search-btn-spinner" aria-hidden="true"></span> در حال جستجو';
 status.textContent='جستجو در منابع آغاز شد؛ نتایج به‌محض دریافت نمایش داده می‌شوند...';
 grid.setAttribute('aria-busy','true');
 grid.innerHTML='<div class="library-search-loader" role="status" aria-live="polite"><div class="search-orbit" aria-hidden="true"><span></span><i></i><b></b></div><strong>در حال جستجو...</strong><p>نتایج هر منبع را بدون انتظار برای منابع دیگر نمایش می‌دهیم.</p><div class="search-wave" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div><small>لطفاً کمی صبر کنید</small></div>';
 const sources=[];
 if(source==='all'||source==='openlibrary')sources.push(['Open Library',()=>fetchOpenLibrary(q,lang)]);
 if(source==='all'||source==='google')sources.push(['Google Books',()=>fetchGoogleBooks(q,lang)]);
 if(source==='all'||source==='archive')sources.push(['Internet Archive',()=>fetchArchive(q,lang)]);
 if(source==='all'||source==='doab')sources.push(['DOAB',()=>fetchDOAB(q,lang)]);
 if(source==='all'||source==='gutenberg')sources.push(['Project Gutenberg',()=>fetchGutenberg(q,lang)]);
 const unique=new Map();let completed=0,failed=0;
 const renderPartial=()=>{
  globalBooks=[...unique.values()];
  if(globalBooks.length){grid.innerHTML=globalBooks.map(globalBookCard).join('');bindGlobalBookActions();}
  status.textContent='تا این لحظه '+fa(globalBooks.length)+' نتیجه از '+fa(completed)+' منبع دریافت شد؛ جستجو ادامه دارد...';
 };
 try{
  await Promise.allSettled(sources.map(async([name,run])=>{
   try{
    const rows=await Promise.race([run(),new Promise((_,reject)=>setTimeout(()=>reject(new Error('timeout')),20000))]);
    for(const b of rows||[]){const k=(b.title+'|'+b.author).toLowerCase().replace(/\s+/g,' ').trim();if(!unique.has(k))unique.set(k,b);}
   }catch(err){failed++;console.warn('Library source unavailable:',name,err?.message||err);}
   finally{completed++;renderPartial();}
  }));
  globalBooks=[...unique.values()];
  if(globalBooks.length){
   grid.innerHTML=globalBooks.map(globalBookCard).join('');bindGlobalBookActions();
   status.textContent='جستجو تکمیل شد: '+fa(globalBooks.length)+' نتیجه از '+fa(sources.length-failed)+' منبع پاسخ‌گو.';
  }else{
   grid.innerHTML='<div class="empty">نتیجه‌ای پیدا نشد. عبارت دیگری را امتحان کنید یا فیلتر زبان و منبع را تغییر دهید.</div>';
   status.textContent=failed===sources.length?'منابع جستجو پاسخ ندادند یا اتصال اینترنت کند است. دوباره تلاش کنید.':'جستجو تکمیل شد؛ نتیجه‌ای پیدا نشد.';
  }
 }catch(err){
  console.error('Global library search failed:',err);
  grid.innerHTML='<div class="empty">در جستجو مشکلی رخ داد. لطفاً دوباره تلاش کنید.</div>';
  status.textContent='جستجو ناموفق بود؛ اتصال اینترنت را بررسی کنید.';
 }finally{
  btn.disabled=false;btn.removeAttribute('aria-busy');btn.textContent=oldLabel;grid.removeAttribute('aria-busy');
 }
}
async function saveGlobalBook(b){if(!b)return;const item={source:b.source,external_id:b.sourceKey||b.sourceUrl,title:b.title,author:b.author,cover_url:b.cover||null,item_url:b.sourceUrl||b.readUrl||null,item_type:'favorite'};if(db&&session){const {error}=await db.from('library_user_items').upsert({...item,user_id:session.user.id},{onConflict:'user_id,source,external_id,item_type'});if(error){alert('ذخیره در حساب ممکن نشد. فایل SQL تکمیلی کتابخانه را در Supabase اجرا کنید.');return}}else{const arr=JSON.parse(localStorage.getItem('didban-library-favorites')||'[]');if(!arr.some(x=>x.external_id===item.external_id&&x.source===item.source))arr.push(item);localStorage.setItem('didban-library-favorites',JSON.stringify(arr))}alert('کتاب در فهرست ذخیره‌شده‌ها قرار گرفت.')}
async function showUserLibraryItems(type){let rows=[];if(db&&session){const {data,error}=await db.from('library_user_items').select('*').eq('user_id',session.user.id).eq('item_type',type).order('created_at',{ascending:false}).limit(100);if(error){alert('برای فعال شدن ذخیره‌سازی و تاریخچه حساب، فایل SQL تکمیلی کتابخانه را اجرا کنید.');return}rows=data||[]}else rows=JSON.parse(localStorage.getItem(type==='favorite'?'didban-library-favorites':'didban-library-history')||'[]');const grid=$('globalBooksGrid');globalBooks=rows.map(x=>normalBook({source:x.source,sourceKey:x.external_id,title:x.title,author:x.author,cover:x.cover_url,readUrl:x.item_url,sourceUrl:x.item_url,access:type==='favorite'?'ذخیره‌شده':'مطالعه‌شده'}));grid.innerHTML=globalBooks.length?globalBooks.map(globalBookCard).join(''):'<div class="empty">'+(type==='favorite'?'هنوز کتابی ذخیره نکرده‌اید.':'تاریخچه مطالعه خالی است.')+'</div>';$('globalLibraryStatus').textContent=type==='favorite'?'کتاب‌های ذخیره‌شده شما':'تاریخچه مطالعه شما';bindGlobalBookActions()}
async function showSavedGlobalBooks(){return showUserLibraryItems('favorite')}
async function showGlobalHistory(){return showUserLibraryItems('history')}
async function recordGlobalHistory(b){if(!b)return;const item={source:b.source,external_id:b.sourceKey||b.sourceUrl,title:b.title,author:b.author,cover_url:b.cover||null,item_url:b.sourceUrl||b.readUrl||null,item_type:'history',created_at:new Date().toISOString()};if(db&&session){const {error}=await db.from('library_user_items').upsert({...item,user_id:session.user.id},{onConflict:'user_id,source,external_id,item_type'});if(error)console.warn('Library history was not saved:',error.message)}else{const arr=JSON.parse(localStorage.getItem('didban-library-history')||'[]').filter(x=>!(x.external_id===item.external_id&&x.source===item.source));arr.unshift(item);localStorage.setItem('didban-library-history',JSON.stringify(arr.slice(0,100)))}}
function showDownloadProgress(el,text,pct=null,indeterminate=false){if(!el)return;el.hidden=false;el.classList.toggle('indeterminate',indeterminate);const bar=el.querySelector('.download-track span'),label=el.querySelector('small');if(bar&&pct!==null)bar.style.width=Math.max(0,Math.min(100,pct))+'%';if(label)label.textContent=text}
function addDownloadFallback(ui,url){if(!ui)return;let a=ui.querySelector('[data-download-fallback]');if(!a){a=document.createElement('a');a.dataset.downloadFallback='1';a.target='_blank';a.rel='noopener noreferrer';a.referrerPolicy='no-referrer';a.className='download-fallback-link';a.textContent='دریافت از لینک رسمی منبع';ui.appendChild(a)}a.href=url}
async function streamBookDownload(url,filename,ui){try{const response=await fetch(url,{mode:'cors',cache:'no-store'});if(!response.ok)throw new Error('HTTP '+response.status);const total=Number(response.headers.get('content-length'))||0;let blob;if(response.body&&response.body.getReader){const reader=response.body.getReader(),chunks=[];let loaded=0;while(true){const part=await reader.read();if(part.done)break;chunks.push(part.value);loaded+=part.value.byteLength;showDownloadProgress(ui,total?('در حال دانلود: '+Math.round(loaded/total*100)+'٪'):'در حال دریافت فایل؛ سرور حجم کل را اعلام نکرده است.',total?loaded/total*100:null,!total)}blob=new Blob(chunks,{type:response.headers.get('content-type')||'application/octet-stream'})}else{blob=await response.blob();showDownloadProgress(ui,'دریافت فایل کامل شد؛ آماده ذخیره...',100)}if(!blob.size)throw new Error('فایل دریافتی خالی است.');const objectUrl=URL.createObjectURL(blob);const a=document.createElement('a');a.href=objectUrl;a.download=filename||'book';a.style.display='none';document.body.appendChild(a);a.click();a.remove();showDownloadProgress(ui,'دریافت کامل شد؛ فایل به دانلودهای مرورگر فرستاده شد.',100);setTimeout(()=>URL.revokeObjectURL(objectUrl),120000);return true}catch(err){showDownloadProgress(ui,'دریافت مستقیم ناموفق بود ('+(err.message||err)+'). برای جلوگیری از انتقال ناخواسته به صفحه مطالعه، لینک مستقیم را خودتان باز کنید.',0,false);addDownloadFallback(ui,url);return false}}
function globalDownloadTarget(b){let url=safeHttpUrl(b?.downloadUrl);if(!url)return '';try{const u=new URL(url);if(b.source==='Internet Archive'){u.searchParams.set('download','1');url=u.href;}return url}catch(_){return ''}}
async function downloadGlobalBook(index,button){
 const b=globalBooks[index],url=globalDownloadTarget(b);
 if(!url)return;
 const ui=document.querySelector('[data-global-progress="'+index+'"]');
 button.disabled=true;
 const cleanName=(b.title||'book').replace(/[\\/:*?"<>|]+/g,' ').trim().slice(0,90)||'book';
 let extension='.pdf';
 try{const path=new URL(url).pathname;const match=path.match(/\.(pdf|epub)$/i);if(match)extension=match[0].toLowerCase()}catch(_){}
 // ابتدا دانلود واقعی در دستگاه را امتحان می‌کنیم؛ اگر سرور دانلود بین‌مبدأ را نپذیرد، لینک رسمی جایگزین نشان داده می‌شود.
 try{await streamBookDownload(url,cleanName+extension,ui)}
 catch(err){showDownloadProgress(ui,'دانلود مستقیم انجام نشد؛ لینک رسمی منبع را باز کنید.',0,false);addDownloadFallback(ui,url)}
 finally{button.disabled=false}
}
function bindGlobalBookActions(){const grid=$('globalBooksGrid');grid.querySelectorAll('[data-save-global]').forEach(el=>el.onclick=()=>saveGlobalBook(globalBooks[Number(el.dataset.saveGlobal)]));grid.querySelectorAll('[data-read-global]').forEach(el=>el.onclick=()=>openGlobalBookReader(globalBooks[Number(el.dataset.readGlobal)]));grid.querySelectorAll('[data-download-global]').forEach(el=>el.onclick=()=>downloadGlobalBook(Number(el.dataset.downloadGlobal),el));}
function isPdfBookUrl(url){try{return /\.pdf$/i.test(new URL(url).pathname)}catch(_){return false}}
async function renderPdfReader(url,title){const wrap=$('globalReaderFrameWrap');open('globalReaderModal');wrap.innerHTML='<div class="pdf-reader-status" role="status">در حال بارگذاری نمایشگر PDF…</div>';try{const pdfjs=await import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs';const task=pdfjs.getDocument({url,withCredentials:false});task.onProgress=p=>{const el=wrap.querySelector('.pdf-reader-status');if(el&&p.total)el.textContent='در حال دریافت کتاب: '+Math.round(p.loaded/p.total*100)+'٪'};const pdf=await task.promise;let page=1,scale=1.15;wrap.innerHTML='<div class="pdf-reader-toolbar"><button type="button" data-pdf-prev>صفحه قبل</button><span data-pdf-count></span><button type="button" data-pdf-next>صفحه بعد</button><button type="button" data-pdf-zoom-out>−</button><button type="button" data-pdf-zoom-in>+</button><a data-pdf-open target="_blank" rel="noopener noreferrer">بازکردن فایل اصلی</a></div><div class="pdf-reader-stage"><div class="pdf-reader-status" role="status">در حال آماده‌سازی صفحه…</div><canvas class="pdf-reader-canvas"></canvas></div>';const canvas=wrap.querySelector('canvas'),stage=wrap.querySelector('.pdf-reader-stage'),count=wrap.querySelector('[data-pdf-count]'),status=wrap.querySelector('.pdf-reader-status');wrap.querySelector('[data-pdf-open]').href=url;async function draw(){count.textContent='صفحه '+page+' از '+pdf.numPages;wrap.querySelector('[data-pdf-prev]').disabled=page<=1;wrap.querySelector('[data-pdf-next]').disabled=page>=pdf.numPages;status.textContent='در حال آماده‌سازی صفحه '+page+'…';const p=await pdf.getPage(page),base=p.getViewport({scale:1}),available=Math.max(280,stage.clientWidth-24),fit=Math.min(1.8,available/base.width),viewport=p.getViewport({scale:fit*scale}),ratio=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.floor(viewport.width*ratio);canvas.height=Math.floor(viewport.height*ratio);canvas.style.width=Math.floor(viewport.width)+'px';canvas.style.height=Math.floor(viewport.height)+'px';const ctx=canvas.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);await p.render({canvasContext:ctx,viewport}).promise;status.textContent='صفحه '+page+' آماده است.'}wrap.querySelector('[data-pdf-prev]').onclick=()=>{if(page>1){page--;draw().catch(fail)}};wrap.querySelector('[data-pdf-next]').onclick=()=>{if(page<pdf.numPages){page++;draw().catch(fail)}};wrap.querySelector('[data-pdf-zoom-in]').onclick=()=>{scale=Math.min(2.5,scale+.2);draw().catch(fail)};wrap.querySelector('[data-pdf-zoom-out]').onclick=()=>{scale=Math.max(.7,scale-.2);draw().catch(fail)};await draw();}catch(err){wrap.innerHTML='<div class="pdf-reader-error">نمایشگر نتوانست این PDF را درون سایت باز کند.<br><small></small><div class="reader-fallback"><a target="_blank" rel="noopener noreferrer">بازکردن فایل در صفحه جداگانه</a></div></div>';const note=wrap.querySelector('small');if(note)note.textContent=String(err?.message||err).slice(0,220);const link=wrap.querySelector('a');if(link)link.href=url;}}
function openGlobalBookReader(b){const readerUrl=safeReaderUrl(b?.readerUrl);if(!readerUrl)return;const modal=$('globalReaderModal'),wrap=$('globalReaderFrameWrap');$('globalReaderTitle').textContent=b.title||'مطالعه کتاب';$('globalReaderNote').textContent='نمایش کتاب در دیدبان؛ اگر منبع خارجی اجازه نمایش درون‌سایتی ندهد، لینک اصلی در دسترس است.';if(isPdfBookUrl(readerUrl)){renderPdfReader(readerUrl,b.title);recordGlobalHistory(b);return}wrap.innerHTML='';const frame=document.createElement('iframe');frame.className='reader-frame';frame.title='مطالعه '+(b.title||'کتاب');frame.loading='eager';frame.referrerPolicy='no-referrer';frame.src=readerUrl;wrap.appendChild(frame);const fallback=document.createElement('div');fallback.className='reader-fallback';const a=document.createElement('a');a.href=readerUrl;a.target='_blank';a.rel='noopener noreferrer';a.textContent='بازکردن در صفحه جداگانه';fallback.appendChild(a);wrap.appendChild(fallback);open('globalReaderModal');recordGlobalHistory(b)}

$('globalSearchForm')?.addEventListener('submit',searchGlobalBooks);$('savedLibraryBtn')?.addEventListener('click',showSavedGlobalBooks);

async function loadBooks(){if(!db)return;const {data,error}=await db.from("books").select("*").eq("is_published",true).order("created_at",{ascending:false}).limit(100);if(error){if($("booksGrid"))$("booksGrid").innerHTML='<div class="empty">خطا در دریافت کتابخانه: '+esc(error.message)+'</div>';return}books=data||[];if($("booksGrid"))renderLocalBooks()}
function renderLocalBooks(){if(!$("booksGrid"))return;const q=($("localBookSearch")?.value||"").trim().toLowerCase();const rows=books.filter(b=>!q||[b.title,b.author,b.description].join(" ").toLowerCase().includes(q));$("booksGrid").innerHTML=rows.length?rows.map(b=>`<article class="card bookrow"><div class="bookcover">▤</div><div style="min-width:0;flex:1"><b>${esc(b.title||"کتاب بدون عنوان")}</b><small class="muted" style="display:block">${esc(b.author||"نویسنده نامشخص")}</small><small class="muted">${esc(b.description||"فایل آموزشی PDF")}</small><div class="global-book-actions"><button type="button" class="primary-action" data-read-book="${b.id}">مطالعه در دیدبان</button><button type="button" data-download-book="${b.id}">دانلود PDF</button></div><div class="download-progress" data-local-progress="${b.id}" hidden><div class="download-track"><span></span></div><small>آماده دانلود...</small></div></div></article>`).join(""):'<div class="empty">کتابی با این مشخصات پیدا نشد.</div>';document.querySelectorAll("[data-read-book]").forEach(b=>b.onclick=()=>readLocalBook(b.dataset.readBook));document.querySelectorAll("[data-download-book]").forEach(b=>b.onclick=()=>downloadBook(b.dataset.downloadBook))}
async function readLocalBook(id){const b=books.find(x=>x.id===id);if(!b||!db)return;const wrap=$("globalReaderFrameWrap");$("globalReaderTitle").textContent=b.title||"مطالعه کتاب";$("globalReaderNote").textContent="کتاب از فضای ذخیره‌سازی امن دیدبان دریافت می‌شود؛ پیشرفت بارگذاری در نمایشگر نشان داده خواهد شد.";open("globalReaderModal");wrap.innerHTML='<div class="pdf-reader-status">در حال دریافت لینک امن کتاب…</div>';try{const {data,error}=await db.storage.from("library-files").createSignedUrl(b.file_path,900);if(error)throw error;if(!data?.signedUrl)throw new Error("لینک امن فایل ساخته نشد.");const link=data.signedUrl;if(isPdfBookUrl(link)){await renderPdfReader(link,b.title||"کتاب");return}wrap.innerHTML='';const frame=document.createElement("iframe");frame.className="reader-frame";frame.title="مطالعه "+(b.title||"کتاب");frame.referrerPolicy="no-referrer";frame.src=link;wrap.appendChild(frame);const tools=document.createElement("div");tools.className="reader-fallback";const a=document.createElement("a");a.href=link;a.target="_blank";a.rel="noopener noreferrer";a.textContent="اگر نمایشگر باز نشد، کتاب را جداگانه باز کنید";tools.appendChild(a);wrap.appendChild(tools)}catch(e){wrap.innerHTML='<div class="pdf-reader-error">بازکردن کتاب ناموفق بود.<br><small></small></div>';wrap.querySelector("small").textContent=e.message||String(e)}}
async function downloadBook(id){const b=books.find(x=>x.id===id);if(!b||!db)return;const ui=document.querySelector('[data-local-progress="'+id+'"]'),button=document.querySelector('[data-download-book="'+id+'"]');if(button)button.disabled=true;showDownloadProgress(ui,'در حال ساخت لینک امن و دریافت فایل...',null,true);const filename=(b.title||'book').replace(/[\\/:*?"<>|]+/g,' ').trim().slice(0,90)+'.pdf';try{if(!b.file_path)throw new Error('مسیر فایل این کتاب در پایگاه داده ثبت نشده است.');const {data,error}=await db.storage.from('library-files').createSignedUrl(b.file_path,300,{download:filename});if(error)throw error;if(!data?.signedUrl)throw new Error('لینک دانلود از فضای ذخیره‌سازی دریافت نشد.');await streamBookDownload(data.signedUrl,filename,ui)}catch(e){showDownloadProgress(ui,'دانلود ناموفق بود: '+(e.message||e),0,false)}}
async function loadNotifications(){if(!db||!session)return;const {data,error}=await db.from("notifications").select("*").eq("user_id",session.user.id).order("created_at",{ascending:false}).limit(80);if(error)return;const rows=data||[],unread=rows.filter(x=>!x.read_at).length;$("notifCount").textContent=fa(unread);$("notifCount").classList.toggle("hidden",unread===0);$("notifList").innerHTML=rows.length?rows.map(n=>`<div class="listrow"><div><b>${esc(n.title)}</b><small>${esc(n.body||"خبر تازه منتشر شد")} • ${fmt(n.created_at)}</small></div><span class="tag ${n.read_at?"":"urgent"}">${n.read_at?"خوانده‌شده":"جدید"}</span></div>`).join(""):'<div class="empty">اعلانی ندارید.</div>';}
function can(permission){if(!admin)return false;if(admin.role==="super_admin")return true;return admin.permissions?.[permission]===true||({content_manager:["news_manage","media_manage","notifications_manage"],library_manager:["books_manage"],moderator:["comments_moderate"],user_manager:["users_manage"]}[admin.role]||[]).includes(permission)}
function renderAdminGate(){$("adminGate").classList.toggle("hidden",!!admin);$("adminPanel").classList.toggle("hidden",!admin);if(admin){$("adminRole").textContent="سطح دسترسی: "+({super_admin:"مدیر ارشد",content_manager:"مدیر محتوا",library_manager:"مدیر کتابخانه",moderator:"ناظر نظرات",user_manager:"مدیر کاربران"}[admin.role]||admin.role);renderAdminTabs()}else{const gate=$("adminGate");let msg=adminCheckError?"خطا در بررسی دسترسی: "+adminCheckError:session?"این حساب هنوز در جدول admin_members مدیر ثبت نشده است.":"برای ورود به پنل، ابتدا وارد حساب کاربری شوید.";let line=$("adminGateMsg");if(!line){line=document.createElement("p");line.id="adminGateMsg";line.className="statusline";gate.appendChild(line)}line.textContent=msg}}
function renderAdminTabs(){const items=[["overview","داشبورد","users_manage"],["users","کاربران","users_manage"],["visitors","بازدیدکنندگان","users_manage"],["groups","گروه‌ها","admins_manage"],["news","اخبار","news_manage"],["books","کتابخانه","books_manage"],["yadgar","یادگار","media_manage"],["comments","نظرات","comments_moderate"],["activity","گزارش فعالیت","admins_manage"],["managers","مدیران","admins_manage"]].filter(x=>can(x[2]));$("adminTabs").innerHTML=items.map(x=>`<button class="tab ${adminTab===x[0]?"active":""}" data-atab="${x[0]}">${x[1]}</button>`).join("");document.querySelectorAll("[data-atab]").forEach(b=>b.onclick=()=>{adminTab=b.dataset.atab;renderAdminTabs();renderAdminView()});renderAdminView()}
async function renderAdminView(){const v=$("adminView");if(adminTab==="overview"&&can("users_manage")){await renderAdminOverview(v)}
else if(adminTab==="users"&&can("users_manage")){await renderAdminUsers(v)}
else if(adminTab==="visitors"&&can("users_manage")){await renderAdminVisitors(v)}
else if(adminTab==="groups"&&can("users_manage")){await renderAdminGroups(v)}
else if(adminTab==="news"&&can("news_manage")){
v.innerHTML=`<form id="newsForm">
<div class="field"><label>عنوان خبر</label><input id="nTitle" required maxlength="150"></div>
<div class="row"><div class="field"><label>دسته‌بندی</label><select id="nCategory">${cats.slice(1).map(c=>`<option>${c}</option>`).join("")}</select></div>
<div class="field"><label>اهمیت</label><select id="nImportance"><option value="normal">عادی</option><option value="urgent">فوری</option></select></div></div>
<div class="field"><label>متن کامل خبر</label><textarea id="nBody" required maxlength="20000"></textarea></div>
<div class="field"><label>تصویر خبر (اختیاری، حداکثر ۵ مگابایت)</label><input id="nImage" type="file" accept="image/jpeg,image/png,image/webp"></div>
<button class="btn primary" id="publishNewsBtn">انتشار خبر و اعلان به اعضا</button><p class="statusline" id="newsFormMsg"></p></form>
<h3>اخبار منتشرشده</h3><div id="manageNews" class="list"></div>`;
$("newsForm").onsubmit=publishNews;
const rows=news.map(n=>`<div class="listrow"><div style="min-width:0"><b>${esc(n.title)}</b><small>${fmt(n.created_at)} • ${esc(n.category||"عمومی")}</small></div><div class="actions"><button class="btn small" data-edit="${n.id}">ویرایش کامل</button><button class="btn danger small" data-delnews="${n.id}">حذف</button></div></div>`).join("");
$("manageNews").innerHTML=rows||"خبری موجود نیست.";
document.querySelectorAll("[data-delnews]").forEach(b=>b.onclick=()=>deleteNews(b.dataset.delnews));
document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editNews(b.dataset.edit));
}
else if(adminTab==="books"&&can("books_manage")){await renderAdminBooks(v);}
else if(adminTab==="yadgar"&&can("media_manage")){await renderAdminYadgar(v);}
else if(adminTab==="comments"&&can("comments_moderate")){
const {data,error}=await db.from("comments").select("id,body,created_at,announcement_id,user_id").eq("status","pending").order("created_at");
if(error){console.warn("Admin comments loading:",error.message);v.innerHTML="دریافت نظرات ناموفق: "+esc(error.message);return}
const rows=await loadCommentAuthors(data||[]);
v.innerHTML=rows.map(c=>`<div class="listrow"><div><b>${esc(c.author_name)}</b><small>${esc(c.body)} • ${fmt(c.created_at)}</small></div><div class="actions"><button class="btn small" data-approve="${c.id}">تأیید</button><button class="btn danger small" data-reject="${c.id}">رد</button></div></div>`).join("")||'<div class="empty">نظر در انتظار بررسی وجود ندارد.</div>';
document.querySelectorAll("[data-approve]").forEach(b=>b.onclick=()=>moderateComment(b.dataset.approve,"approved"));
document.querySelectorAll("[data-reject]").forEach(b=>b.onclick=()=>moderateComment(b.dataset.reject,"rejected"));
}
else if(adminTab==="activity"&&can("admins_manage")){await renderAdminActivity(v)}
else if(adminTab==="managers"&&can("admins_manage")){v.innerHTML=`<p>افزودن و لغو دسترسی مدیران فقط با اختیار مدیر ارشد انجام می‌شود.</p><button class="btn primary" id="openManagers">مدیریت مدیران</button>`;$("openManagers").onclick=loadManagers;}
else v.innerHTML='<div class="empty">برای این بخش دسترسی ندارید.</div>'}
async function renderAdminYadgar(v){
 v.innerHTML='<div class="notice">در حال دریافت یادگارها…</div>';
 const {data:rows,error}=await db.from("yadgar_photos").select("id,title,caption,storage_path,created_at,updated_at").order("created_at",{ascending:false}).limit(100);
 if(error){v.innerHTML='<div class="notice">دریافت عکس‌ها ناموفق بود: '+esc(error.message)+'</div>';return}
 const photos=rows||[];
 v.innerHTML=`<section class="didban-dash-panel"><div class="didban-dash-panel-head"><div><span class="didban-eyebrow">CLASS MEMORIES</span><h3>افزودن عکس به یادگار صنف</h3><p>عکس‌های این بخش در اسلایدشوی صفحهٔ اصلی نمایش داده می‌شوند.</p></div><span class="didban-dash-pill">${fa(photos.length)} عکس</span></div>
 <form id="yadgarAdminForm" class="admin-form"><div class="field"><label>عنوان عکس</label><input id="yaTitle" maxlength="100" placeholder="عنوان کوتاه عکس"></div><div class="field"><label>توضیح عکس (اختیاری)</label><textarea id="yaCaption" maxlength="500" rows="2" placeholder="شرح کوتاه خاطره"></textarea></div><div class="field"><label>انتخاب عکس</label><input id="yaFile" type="file" accept="image/jpeg,image/png,image/webp" required></div><p class="muted">فرمت JPG، PNG یا WebP؛ حداکثر ۸ مگابایت.</p><img id="yaPreview" alt="پیش‌نمایش عکس" style="display:none;max-width:100%;max-height:190px;object-fit:contain;border-radius:12px"><button class="btn primary" id="yaUpload">＋ آپلود عکس</button><p class="statusline" id="yaMsg"></p></form></section>
 <section class="didban-dash-panel" style="margin-top:16px"><div class="didban-dash-panel-head"><div><h3>عکس‌های ثبت‌شده</h3><p>برای حذف عکس از اسلایدشو، آن را حذف کنید.</p></div></div><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>عکس</th><th>عنوان</th><th>تاریخ</th><th>عملیات</th></tr></thead><tbody>${photos.map(p=>`<tr><td><span>تصویر یادگار</span></td><td>${esc(p.title||"بدون عنوان")}</td><td>${p.created_at?fmt(p.created_at):"—"}</td><td><button class="btn danger small" data-yadel="${p.id}">حذف</button></td></tr>`).join("")||'<tr><td colspan="4">هنوز عکسی ثبت نشده است.</td></tr>'}</tbody></table></div></section>`;
 const file=$("yaFile"),preview=$("yaPreview");
 file.onchange=()=>{const f=file.files?.[0];if(!f){preview.style.display="none";return}preview.src=URL.createObjectURL(f);preview.style.display="block"};
 $("yadgarAdminForm").onsubmit=async e=>{e.preventDefault();if(!can("media_manage"))return;const f=file.files?.[0];if(!f)return;const msg=$("yaMsg"),btn=$("yaUpload");if(!["image/jpeg","image/png","image/webp"].includes(f.type)||f.size>8*1024*1024){msg.textContent="فقط JPG، PNG یا WebP تا ۸ مگابایت مجاز است.";return}btn.disabled=true;msg.textContent="در حال آپلود…";let path=null;try{const ext=f.type==="image/png"?"png":f.type==="image/webp"?"webp":"jpg";path=session.user.id+"/"+crypto.randomUUID()+"."+ext;const up=await db.storage.from("yadgar-photos").upload(path,f,{contentType:f.type,cacheControl:"31536000",upsert:false});if(up.error)throw up.error;const ins=await db.from("yadgar_photos").insert({title:$("yaTitle").value.trim(),caption:$("yaCaption").value.trim(),storage_path:path,created_by:session.user.id});if(ins.error)throw ins.error;msg.textContent="عکس با موفقیت ثبت شد و در اسلایدشوی صفحهٔ اصلی نمایش داده می‌شود.";e.target.reset();preview.removeAttribute("src");preview.style.display="none";await renderAdminYadgar(v)}catch(err){if(path)await db.storage.from("yadgar-photos").remove([path]);msg.textContent="آپلود ناموفق: "+(err.message||"خطای ناشناخته")}finally{btn.disabled=false}};
 v.querySelectorAll("[data-yadel]").forEach(b=>b.onclick=async()=>{const p=photos.find(x=>x.id===b.dataset.yadel);if(!p||!confirm("این عکس از یادگارها حذف شود؟"))return;const d=await db.from("yadgar_photos").delete().eq("id",p.id);if(d.error){alert("حذف ناموفق: "+d.error.message);return}await db.storage.from("yadgar-photos").remove([p.storage_path]);await renderAdminYadgar(v)});
}
function adminDashKey(x){return afghanDayKey(x)}
function adminDashAction(x){return ({INSERT:"ایجاد",UPDATE:"ویرایش",DELETE:"حذف"}[x.action]||x.action)+" "+({announcements:"اطلاعیه",books:"کتاب",profiles:"پروفایل",comments:"نظر",honeycomb_groups:"گروه"}[x.table_name]||x.table_name||"رکورد")}
function adminDashChart(points){const w=600,h=170,p=22,m=Math.max(1,...points.map(x=>x.n)),a=points.map((x,i)=>({x:p+i*(w-2*p)/6,y:h-p-x.n/m*(h-2*p)})),line=a.map((x,i)=>(i?"L":"M")+x.x+" "+x.y).join(" ");return `<svg viewBox="0 0 ${w} ${h}" class="didban-chart-svg" role="img" aria-label="بازدید هفت روز اخیر"><path d="${line}" fill="none" stroke="#327e98" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${a.map((x,i)=>`<circle cx="${x.x}" cy="${x.y}" r="4" fill="#327e98"><title>${points[i].label}: ${fa(points[i].n)}</title></circle>`).join("")}</svg><div class="didban-chart-labels">${points.map(x=>`<span>${x.label}</span>`).join("")}</div>`}
async function renderAdminOverview(v){
 v.innerHTML='<div class="didban-dashboard-loading">در حال دریافت آمار واقعی دیدبان…</div>';
 const from=new Date();from.setDate(from.getDate()-6);from.setHours(0,0,0,0);const auditAllowed=can("admins_manage");
 const jobs=[db.from("profiles").select("id",{count:"exact",head:true}),db.from("announcements").select("id",{count:"exact",head:true}).eq("is_published",true),db.from("books").select("id",{count:"exact",head:true}).eq("is_published",true),db.from("comments").select("id",{count:"exact",head:true}).eq("status","pending"),db.from("honeycomb_groups").select("id",{count:"exact",head:true}).eq("is_active",true),db.from("honeycomb_group_members").select("user_id",{count:"exact",head:true}),db.from("didban_page_visits").select("id,session_key,created_at").gte("created_at",from.toISOString()).order("created_at",{ascending:false}).limit(2000),db.from("didban_page_visits").select("id",{count:"exact",head:true}),db.storage.from("library-files").list("books",{limit:1000,sortBy:{column:"name",order:"asc"}})];
 if(auditAllowed)jobs.push(db.from("audit_logs").select("id,actor_id,action,table_name,record_id,created_at").order("created_at",{ascending:false}).limit(6));
 const r=await Promise.all(jobs),[u,n,b,c,g,m,vr,all,files]=r,ct=x=>x&&!x.error&&typeof x.count==="number"?x.count:null;
 const vals=[ct(u),ct(n),ct(b),ct(c),ct(g),ct(m),ct(all)],vis=vr.error?[]:(vr.data||[]),objs=files.error?[]:(files.data||[]),bytes=objs.reduce((s,x)=>s+Number(x.metadata?.size||0),0);
 const days=Array.from({length:7},(_,i)=>{const d=new Date(from);d.setDate(from.getDate()+i);const k=adminDashKey(d);return {label:d.toLocaleDateString("fa-AF",{weekday:"short"}),n:vis.filter(x=>adminDashKey(x.created_at)===k).length}});
 const unique=new Set(vis.map(x=>x.session_key).filter(Boolean)).size,logs=auditAllowed&&!r[9].error?(r[9].data||[]):[];let names=new Map();const ids=[...new Set(logs.map(x=>x.actor_id).filter(Boolean))];if(ids.length){const q=await db.from("profiles").select("id,display_name").in("id",ids);if(!q.error)names=new Map((q.data||[]).map(x=>[x.id,x.display_name||"مدیر دیدبان"]))}
 const val=x=>x===null?"—":fa(x),card=(ico,label,num,desc,cl)=>`<article class="didban-metric ${cl}"><div class="didban-metric-top"><span class="didban-metric-icon">${ico}</span>${label}</div><strong>${num}</strong><small>${desc}</small></article>`;
 const activity=auditAllowed?`<section class="didban-dash-panel"><div class="didban-dash-panel-head"><div><span class="didban-eyebrow">ACTIVITY LOG</span><h3>آخرین فعالیت مدیران</h3></div><button class="didban-dash-link" id="openAdminActivity">مشاهده همه</button></div>${logs.length?logs.map(x=>`<div class="didban-activity-item"><span class="didban-activity-mark">${x.action==="DELETE"?"−":x.action==="UPDATE"?"↻":"+"}</span><div><b>${esc(names.get(x.actor_id)||"مدیر دیدبان")}</b><small>${esc(adminDashAction(x))}</small></div><time>${x.created_at?fmt(x.created_at):"—"}</time></div>`).join(""):'<div class="didban-dash-empty">هنوز گزارشی ثبت نشده است.</div>'}</section>`:'<section class="didban-dash-panel"><h3>گزارش فعالیت مدیران</h3><div class="didban-dash-empty">این گزارش فقط برای مدیر دارای دسترسی مدیریت مدیران قابل مشاهده است.</div></section>';
 v.innerHTML=`<div class="didban-dashboard"><section class="didban-dash-welcome"><div><span class="didban-eyebrow">DIDBAN CONTROL CENTER</span><h2>داشبورد مدیریتی</h2><p>نمای کلی عملکرد و فعالیت‌های دیدبان</p></div><div class="didban-dash-welcome-side"><span class="didban-live"><i></i> آمار پایگاه داده</span><button class="didban-refresh" id="refreshAdminStats">↻ تازه‌سازی</button></div></section>
 <div class="didban-metrics-grid">${card("♙","کاربران",val(vals[0]),"حساب‌های ثبت‌شده","base")}${card("◉","بازدید کل",val(vals[6]),"از آغاز رهگیری","base")}${card("▤","اطلاعیه‌ها",val(vals[1]),"منتشرشده","base")}${card("▣","کتاب‌ها",val(vals[2]),files.error?"فضا نامشخص":fa(objs.length)+" فایل","base")}${card("◎","گروه‌های فعال",val(vals[4]),"گروه‌های کنونی","base")}${card("♧","عضویت گروهی",val(vals[5]),"مجموع عضویت‌ها","base")}${card("◷","نظرات منتظر",val(vals[3]),"نیازمند بررسی","base")}${card("◌","بازدیدکننده یکتا",vr.error?"—":fa(unique),"هفت روز اخیر؛ حداکثر ۲۰۰۰ بازدید","base")}</div>
 <div class="didban-dash-columns"><section class="didban-dash-panel"><div class="didban-dash-panel-head"><div><span class="didban-eyebrow">TRAFFIC ANALYTICS</span><h3>روند بازدید هفت روز اخیر</h3></div><span class="didban-dash-pill">۷ روز</span></div><div class="didban-chart-total"><strong>${fa(vis.length)}</strong><span>بازدید در بازه</span></div>${vr.error?`<div class="didban-dash-empty">${esc(vr.error.message)}</div>`:adminDashChart(days)}<p class="didban-chart-note">بر اساس بازدیدهای ذخیره‌شده در پایگاه داده.</p></section>
 <section class="didban-dash-panel"><div class="didban-dash-panel-head"><div><span class="didban-eyebrow">CONTENT OVERVIEW</span><h3>وضعیت محتوای دیدبان</h3></div></div>${[["کاربران",vals[0]],["اطلاعیه‌ها",vals[1]],["کتاب‌ها",vals[2]],["گروه‌ها",vals[4]]].map(x=>`<div class="didban-content-row"><div><span>${x[0]}</span><b>${val(x[1])}</b></div><div class="didban-content-track"><i style="width:${x[1]===null?0:Math.max(x[1]?3:0,Math.round(x[1]/Math.max(1,...vals.filter(y=>y!==null))*100))}%;background:#438f9e"></i></div></div>`).join("")}<div class="didban-storage-box"><span>حجم فایل‌های کتابخانه</span><strong>${files.error?"—":(bytes/1048576).toFixed(2)+" MB"}</strong></div></section></div>${activity}<div class="didban-dash-footnote">${r.slice(0,8).some(x=>x.error)?"برخی شاخص‌ها به‌دلیل خطای دسترسی با خط تیره نمایش داده شده‌اند؛ صفر فرض نشده‌اند.":"آمار از جداول واقعی دیدبان دریافت شده است."}</div></div>`;
 $("refreshAdminStats").onclick=()=>renderAdminOverview(v);$("openAdminActivity")?.addEventListener("click",()=>{adminTab="activity";renderAdminTabs()});
}
async function renderAdminActivity(v){
 v.innerHTML='<div class="didban-dashboard-loading">در حال دریافت گزارش فعالیت مدیران…</div>';
 const {data,error}=await db.from("audit_logs").select("id,actor_id,action,table_name,record_id,created_at").order("created_at",{ascending:false}).limit(100);
 if(error){v.innerHTML=`<div class="didban-dash-empty">دریافت گزارش ناموفق بود: ${esc(error.message)}</div>`;return}
 const rows=data||[],ids=[...new Set(rows.map(x=>x.actor_id).filter(Boolean))];let names=new Map();if(ids.length){const q=await db.from("profiles").select("id,display_name").in("id",ids);if(!q.error)names=new Map((q.data||[]).map(x=>[x.id,x.display_name||"مدیر دیدبان"]))}
 v.innerHTML=`<div class="didban-dashboard"><section class="didban-dash-panel"><div class="didban-dash-panel-head"><div><span class="didban-eyebrow">AUDIT HISTORY</span><h3>گزارش فعالیت مدیران</h3><p>۱۰۰ رویداد اخیر ثبت‌شده</p></div><span class="didban-dash-pill">${fa(rows.length)} رویداد</span></div>${rows.map(x=>`<div class="didban-activity-item"><span class="didban-activity-mark">${x.action==="DELETE"?"−":x.action==="UPDATE"?"↻":"+"}</span><div><b>${esc(names.get(x.actor_id)||"مدیر ناشناس")}</b><small>${esc(adminDashAction(x))} · شناسه: ${esc(x.record_id||"—")}</small></div><time>${x.created_at?fmt(x.created_at):"—"}</time></div>`).join("")||'<div class="didban-dash-empty">فعالیتی ثبت نشده است.</div>'}</section></div>`;
}
async function renderAdminUsers(v){
 v.innerHTML='<div class="notice">در حال دریافت فهرست کاربران...</div>';
 const [pr,am]=await Promise.all([db.from('profiles').select('*').order('created_at',{ascending:false}).limit(500),db.from('admin_members').select('user_id,role')]);
 if(pr.error){v.innerHTML='دریافت کاربران ناموفق: '+esc(pr.error.message);return}
 const admins=new Map((am.data||[]).map(x=>[x.user_id,x.role]));const rows=pr.data||[];
 v.innerHTML=`<div class="admin-kpis"><div class="admin-kpi"><small>کل کاربران قابل مشاهده</small><strong>${fa(rows.length)}</strong></div><div class="admin-kpi"><small>مدیران</small><strong>${fa(admins.size)}</strong></div></div><div class="admin-toolbar"><input id="userSearch" placeholder="جستجو بر اساس نام یا شناسه..."><select id="userFilter"><option value="all">همه کاربران</option><option value="admin">فقط مدیران</option><option value="member">اعضای عادی</option></select></div><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>نام کاربر</th><th>شناسه</th><th>تاریخ عضویت</th><th>نقش</th><th>عملیات</th></tr></thead><tbody id="adminUsersBody"></tbody></table></div><p class="statusline">فهرست تا ۵۰۰ حساب آخر را نشان می‌دهد. ایمیل حساب‌ها به‌دلیل محدودیت امنیتی Supabase Auth از مرورگر قابل خواندن نیست.</p>`;
 const paint=()=>{const q=$('userSearch').value.trim().toLowerCase(),f=$('userFilter').value;const filtered=rows.filter(x=>((x.display_name||'').toLowerCase().includes(q)||x.id.toLowerCase().includes(q))&&(f==='all'||(f==='admin'?admins.has(x.id):!admins.has(x.id))));$('adminUsersBody').innerHTML=filtered.map(x=>{const role=admins.get(x.id);return `<tr><td><b>${esc(x.display_name||'بدون نام')}</b></td><td>${esc(x.id.slice(0,8))}…</td><td>${x.created_at?fmt(x.created_at):'—'}</td><td>${esc(role||'عضو')}</td><td><div class="actions">${!role&&can('admins_manage')?`<button class="btn small" data-make-admin="${x.id}">مدیر کردن</button>`:''}${role&&role!=='super_admin'&&can('admins_manage')?`<button class="btn danger small" data-remove-admin="${x.id}">لغو مدیریت</button>`:''}${can('admins_manage')?`<button class="btn small" data-user-groups="${x.id}">گروه‌ها</button>`:''}</div></td></tr>`}).join('')||'<tr><td colspan="5">کاربری پیدا نشد.</td></tr>';
 document.querySelectorAll('[data-make-admin]').forEach(btn=>btn.onclick=async()=>{const role=prompt('نقش را وارد کنید: content_manager / library_manager / moderator / user_manager','user_manager');if(!role)return;const {error}=await db.rpc('admin_set_user_role',{target_user_id:btn.dataset.makeAdmin,target_role:role.trim()});if(error)alert(error.message);else renderAdminUsers(v)});
 document.querySelectorAll('[data-remove-admin]').forEach(btn=>btn.onclick=async()=>{if(!confirm('دسترسی مدیریتی این کاربر لغو شود؟'))return;const {error}=await db.rpc('revoke_admin_member',{target_user_id:btn.dataset.removeAdmin});if(error)alert(error.message);else renderAdminUsers(v)});
 document.querySelectorAll('[data-user-groups]').forEach(btn=>btn.onclick=()=>renderUserGroups(btn.dataset.userGroups));};
 $('userSearch').oninput=paint;$('userFilter').onchange=paint;paint();
 async function renderUserGroups(uid){const [gs,ms,ls]=await Promise.all([db.from('honeycomb_groups').select('id,name,is_active').order('name'),db.from('honeycomb_group_members').select('group_id').eq('user_id',uid),db.from('honeycomb_leaders').select('group_id').eq('user_id',uid)]);if(gs.error||ms.error)return alert((gs.error||ms.error).message);const memberSet=new Set((ms.data||[]).map(x=>x.group_id)),leaderSet=new Set((ls.data||[]).map(x=>x.group_id));const opts=(gs.data||[]).map(g=>`<div class="listrow"><div><b>${esc(g.name)}</b><small>${memberSet.has(g.id)?(leaderSet.has(g.id)?'رهبر':'عضو گروه'):'عضو نیست'}</small></div><div class="actions">${memberSet.has(g.id)?`<button class="btn danger small" data-gremove="${g.id}">حذف از گروه</button>`:`<button class="btn small" data-gadd="${g.id}">افزودن به گروه</button>`}${memberSet.has(g.id)&&can('admins_manage')&&!leaderSet.has(g.id)?`<button class="btn small" data-glead="${g.id}">تعیین رهبر</button>`:''}</div></div>`).join('');const html=`<div class="overlay show" id="userGroupsDialog"><div class="modal"><div class="mhead"><h3>مدیریت عضویت گروه‌ها</h3><button class="close" id="closeUserGroups">×</button></div>${opts||'گروهی موجود نیست.'}</div></div>`;document.body.insertAdjacentHTML('beforeend',html);$('closeUserGroups').onclick=()=>$('userGroupsDialog').remove();document.querySelectorAll('[data-gadd]').forEach(b=>b.onclick=async()=>{const {error}=await db.rpc('admin_manage_group_member',{target_group_id:b.dataset.gadd,target_user_id:uid,action:'add'});if(error)alert(error.message);else{$('userGroupsDialog').remove();alert('عضویت ثبت شد؛ برای مدیریت مجدد روی «گروه‌ها» بزنید.')}});document.querySelectorAll('[data-gremove]').forEach(b=>b.onclick=async()=>{const {error}=await db.rpc('admin_manage_group_member',{target_group_id:b.dataset.gremove,target_user_id:uid,action:'remove'});if(error)alert(error.message);else{$('userGroupsDialog').remove();alert('عضویت حذف شد.')}});document.querySelectorAll('[data-glead]').forEach(b=>b.onclick=async()=>{const {error}=await db.rpc('admin_manage_group_member',{target_group_id:b.dataset.glead,target_user_id:uid,action:'leader'});if(error)alert(error.message);else alert('کاربر به‌عنوان رهبر گروه تعیین شد.');});}
}
async function renderAdminVisitors(v){
 v.innerHTML='<div class="notice">در حال دریافت بازدیدکنندگان اخیر...</div>';
 const {data,error}=await db.from('didban_page_visits').select('id,session_key,user_id,path,created_at').order('created_at',{ascending:false}).limit(250);
 if(error){v.innerHTML='آمار بازدیدکنندگان در دسترس نیست: '+esc(error.message)+'؛ فایل admin_push_setup.sql را اجرا کنید.';return}
 const rows=data||[],ids=[...new Set(rows.map(x=>x.user_id).filter(Boolean))];let profiles=[];if(ids.length){const r=await db.from('profiles').select('id,display_name').in('id',ids);if(!r.error)profiles=r.data||[]}
 const names=new Map(profiles.map(x=>[x.id,x.display_name||'عضو دیدبان']));const unique=new Set(rows.map(x=>x.session_key)).size;
 v.innerHTML=`<div class="admin-kpis"><div class="admin-kpi"><small>بازدیدهای ثبت‌شده</small><strong>${fa(rows.length)}</strong></div><div class="admin-kpi"><small>بازدیدکننده‌های یکتا در این فهرست</small><strong>${fa(unique)}</strong></div><div class="admin-kpi"><small>اعضای واردشده</small><strong>${fa(new Set(rows.map(x=>x.user_id).filter(Boolean)).size)}</strong></div><div class="admin-kpi"><small>مهمان‌ها</small><strong>${fa(rows.filter(x=>!x.user_id).length)}</strong></div></div><div class="admin-toolbar"><input id="visitorSearch" placeholder="جستجوی نام یا مسیر صفحه..."></div><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>بازدیدکننده</th><th>نوع</th><th>صفحه</th><th>زمان</th><th>شناسه نشست</th></tr></thead><tbody id="visitorRows"></tbody></table></div><p class="statusline">فقط ۲۵۰ بازدید اخیر نمایش داده می‌شود. برای حفظ حریم خصوصی IP و اطلاعات دستگاه ذخیره نمی‌شود؛ از این نسخه فقط بازدید کاربران واردشده ثبت می‌شود؛ بازدیدهای مهمان قدیمی ممکن است در سوابق باقی مانده باشند.</p>`;
 const paint=()=>{const q=$('visitorSearch').value.trim().toLowerCase();const filtered=rows.filter(x=>(names.get(x.user_id)||'مهمان').toLowerCase().includes(q)||(x.path||'').toLowerCase().includes(q));$('visitorRows').innerHTML=filtered.map(x=>`<tr><td>${esc(names.get(x.user_id)||'بازدیدکننده مهمان')}</td><td>${x.user_id?'عضو':'مهمان'}</td><td>${esc(x.path||'/')}</td><td>${x.created_at?fmt(x.created_at):'—'}</td><td>${esc((x.session_key||'').slice(0,8))}…</td></tr>`).join('')||'<tr><td colspan="5">موردی پیدا نشد.</td></tr>'};$('visitorSearch').oninput=paint;paint();
}
async function renderAdminGroups(v){const {data:groups,error}=await db.from('honeycomb_groups').select('*').order('created_at',{ascending:false});if(error){v.innerHTML='دریافت گروه‌ها ناموفق: '+esc(error.message);return}const rows=groups||[];v.innerHTML=`<div class="admin-kpi"><small>تعداد گروه‌ها</small><strong>${fa(rows.length)}</strong></div><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>نام گروه</th><th>ظرفیت</th><th>وضعیت</th><th>عملیات</th></tr></thead><tbody>${rows.map(g=>`<tr><td>${esc(g.name)}</td><td>${fa(g.capacity||0)}</td><td>${g.is_active?'فعال':'بایگانی'}</td><td><button class="btn small" data-group-members="${g.id}">اعضا</button>${g.is_active?` <button class="btn danger small" data-group-archive="${g.id}">بایگانی</button>`:''}</td></tr>`).join('')}</tbody></table></div>`;document.querySelectorAll('[data-group-members]').forEach(b=>b.onclick=async()=>{const id=b.dataset.groupMembers;const {data:mem,error}=await db.from('honeycomb_group_members').select('user_id,created_at').eq('group_id',id);if(error)return alert(error.message);const ids=(mem||[]).map(x=>x.user_id);const pr=ids.length?await db.from('profiles').select('id,display_name').in('id',ids):{data:[]};alert((pr.data||[]).map(x=>x.display_name||x.id).join('\n')||'این گروه عضوی ندارد.')});document.querySelectorAll('[data-group-archive]').forEach(b=>b.onclick=async()=>{if(!confirm('این گروه بایگانی شود؟'))return;const {error}=await db.from('honeycomb_groups').update({is_active:false}).eq('id',b.dataset.groupArchive);if(error)alert(error.message);else renderAdminGroups(v)});}

async function publishNews(e){
e.preventDefault();
if(!session||!admin||!can("news_manage"))return alert("دسترسی انتشار ندارید.");
const btn=$("publishNewsBtn");btn.disabled=true;
try{
let image_url=null;
const f=$("nImage").files[0];
if(f){
if(f.size>5*1024*1024)throw new Error("حجم تصویر بیشتر از ۵ مگابایت است.");
if(!["image/jpeg","image/png","image/webp"].includes(f.type))throw new Error("فقط تصویر JPG، PNG یا WEBP مجاز است.");
const ext=f.name.split(".").pop().toLowerCase();
const path="news/"+crypto.randomUUID()+"."+ext;
const up=await db.storage.from("news-media").upload(path,f,{contentType:f.type,upsert:false});
if(up.error)throw new Error("آپلود تصویر ناموفق: "+up.error.message);
image_url=db.storage.from("news-media").getPublicUrl(path).data.publicUrl;
}
const payload={
title:$("nTitle").value.trim(),category:$("nCategory").value,
importance:$("nImportance").value,body:$("nBody").value.trim(),
image_url,is_published:true,author_id:session.user.id,
author_name:profile?.display_name||session.user.email
};
const {error}=await db.from("announcements").insert(payload);
if(error)throw new Error("انتشار ناموفق: "+error.message);
let pushInfo='';try{const push=await db.functions.invoke('send-push',{body:{title:payload.title,body:payload.body.slice(0,180),url:location.origin+location.pathname}});pushInfo=push.error?' ارسال Push هنوز تنظیم/فعال نیست.':' ارسال اعلان Push درخواست شد.';}catch(_){pushInfo=' ارسال Push هنوز تنظیم/فعال نیست.';}
e.target.reset();
await loadNews();await renderAdminView();
alert("خبر با موفقیت منتشر شد. اعلان داخلی برای کاربران ثبت‌شده ایجاد می‌شود."+pushInfo);
}catch(err){alert(err.message||"خطای ناشناخته هنگام انتشار.");}
finally{if($("publishNewsBtn"))$("publishNewsBtn").disabled=false;}
}
async function deleteNews(id){if(!confirm("این خبر حذف شود؟"))return;const {error}=await db.from("announcements").delete().eq("id",id);if(error)return alert(error.message);await loadNews();renderAdminView()}
async function editNews(id){
const n=news.find(x=>x.id===id);if(!n)return;
if(!can("news_manage"))return alert("دسترسی ویرایش ندارید.");
const v=$("adminView");
v.innerHTML=`<div class="mhead"><h3>ویرایش کامل اطلاعیه</h3><button class="btn ghost small" id="cancelEditNews">بازگشت</button></div>
<form id="editNewsForm">
<div class="field"><label>عنوان خبر</label><input id="editNTitle" required maxlength="150"></div>
<div class="row"><div class="field"><label>دسته‌بندی</label><select id="editNCategory">${cats.slice(1).map(c=>`<option>${c}</option>`).join("")}</select></div>
<div class="field"><label>اهمیت</label><select id="editNImportance"><option value="normal">عادی</option><option value="urgent">فوری</option></select></div></div>
<div class="field"><label>متن کامل خبر</label><textarea id="editNBody" required maxlength="20000"></textarea></div>
${n.image_url?`<div class="field"><label>تصویر فعلی</label><img src="${esc(n.image_url)}" alt="" style="max-width:220px;max-height:150px;object-fit:contain;border-radius:12px"></div>`:""}
<div class="field"><label>تغییر تصویر (اختیاری، حداکثر ۵ مگابایت)</label><input id="editNImage" type="file" accept="image/jpeg,image/png,image/webp"></div>
<label style="display:flex;gap:8px;align-items:center"><input id="removeNImage" type="checkbox"> حذف تصویر فعلی</label>
<div class="actions" style="margin-top:14px"><button class="btn primary" id="saveEditNews">ذخیره تمام تغییرات</button><button type="button" class="btn" id="cancelEditNews2">انصراف</button></div>
<p class="statusline" id="editNewsMsg"></p></form>`;
$("editNTitle").value=n.title||"";$("editNCategory").value=n.category||"عمومی";
$("editNImportance").value=n.importance||"normal";$("editNBody").value=n.body||"";
$("cancelEditNews").onclick=()=>renderAdminView();$("cancelEditNews2").onclick=()=>renderAdminView();
$("editNewsForm").onsubmit=async e=>{
e.preventDefault();const btn=$("saveEditNews");btn.disabled=true;
try{
let image_url=n.image_url||null;const f=$("editNImage").files[0];
if(f){
if(f.size>5*1024*1024)throw new Error("حجم تصویر بیشتر از ۵ مگابایت است.");
if(!["image/jpeg","image/png","image/webp"].includes(f.type))throw new Error("فقط تصویر JPG، PNG یا WEBP مجاز است.");
const path="news/"+crypto.randomUUID()+"."+f.name.split(".").pop().toLowerCase();
const up=await db.storage.from("news-media").upload(path,f,{contentType:f.type,upsert:false});
if(up.error)throw new Error("آپلود تصویر جدید ناموفق: "+up.error.message);
image_url=db.storage.from("news-media").getPublicUrl(path).data.publicUrl;
}else if($("removeNImage").checked){image_url=null;}
const patch={title:$("editNTitle").value.trim(),category:$("editNCategory").value,
importance:$("editNImportance").value,body:$("editNBody").value.trim(),
image_url,updated_at:new Date().toISOString()};
const {error}=await db.from("announcements").update(patch).eq("id",id);
if(error)throw new Error("ذخیره تغییرات ناموفق: "+error.message);
await loadNews();await renderAdminView();alert("تمام تغییرات اطلاعیه ذخیره شد.");
}catch(err){say("editNewsMsg",err.message||"خطای ناشناخته.");btn.disabled=false;}
};
}
async function renderAdminBooks(v){v.innerHTML='<div class="notice">در حال دریافت کتاب‌ها و آمار فضای ذخیره‌سازی...</div>';const [br,files]=await Promise.all([db.from("books").select("*").order("created_at",{ascending:false}).limit(500),db.storage.from("library-files").list("books",{limit:1000,sortBy:{column:"name",order:"asc"}})]);if(br.error){v.innerHTML="دریافت کتاب‌ها ناموفق: "+esc(br.error.message);return}const rows=br.data||[],objects=files.data||[],used=objects.reduce((n,x)=>n+Number(x.metadata?.size||0),0);v.innerHTML=`<div class="admin-kpis"><div class="admin-kpi"><small>کتاب‌های ثبت‌شده</small><strong>${fa(rows.length)}</strong></div><div class="admin-kpi"><small>فایل‌های PDF موجود</small><strong>${fa(objects.length)}</strong></div><div class="admin-kpi"><small>حجم مصرف‌شده کتابخانه</small><strong>${(used/1048576).toFixed(2)} MB</strong></div><div class="admin-kpi"><small>حداکثر حجم هر فایل</small><strong>20 MB</strong></div></div><p class="statusline">حجم مصرف‌شده از اندازه واقعی فایل‌های ذخیره‌شده محاسبه شده است. سقف کل فضای پروژه از این رابط قابل دریافت نیست؛ بنابراین عدد فضای باقی‌مانده حدس زده نمی‌شود.</p><form id="bookForm" class="admin-form"><h3>افزودن کتاب تازه</h3><div class="field"><label>نام کتاب / جزوه</label><input id="bTitle" required maxlength="180"></div><div class="row"><div class="field"><label>نویسنده</label><input id="bAuthor" maxlength="150"></div><div class="field"><label>توضیح کوتاه</label><input id="bDesc" maxlength="500"></div></div><div class="field"><label>فایل PDF (حداکثر ۲۰ مگابایت)</label><input id="bFile" type="file" accept="application/pdf,.pdf" required></div><button class="btn primary">بارگذاری و انتشار کتاب</button><div class="statusline" id="bookMsg"></div></form><div class="admin-section-title"><h3>مدیریت کتاب‌های منتشرشده</h3><small class="muted">${fa(rows.length)} مورد</small></div><div class="list" id="adminBookList">${rows.map(b=>`<div class="listrow"><div style="min-width:0"><b>${esc(b.title||"کتاب بدون عنوان")}</b><small>${esc(b.author||"نویسنده نامشخص")} · ${b.is_published?"منتشرشده":"پیش‌نویس"}</small></div><div class="actions"><button class="btn small" data-edit-book="${b.id}">ویرایش</button><button class="btn danger small" data-delete-book="${b.id}">حذف</button></div></div>`).join("")||'<div class="empty">کتابی ثبت نشده است.</div>'}</div>`;$("bookForm").onsubmit=publishBook;v.querySelectorAll("[data-edit-book]").forEach(b=>b.onclick=()=>editBook(b.dataset.editBook));v.querySelectorAll("[data-delete-book]").forEach(b=>b.onclick=()=>deleteBook(b.dataset.deleteBook))}
async function publishBook(e){e.preventDefault();if(!can("books_manage"))return say("bookMsg","دسترسی مدیریت کتابخانه ندارید.");const f=$("bFile").files[0];if(!f)return;if(f.size>20*1024*1024)return say("bookMsg","حجم PDF باید کمتر از ۲۰ مگابایت باشد.");if(f.type!=="application/pdf"&&!f.name.toLowerCase().endsWith(".pdf"))return say("bookMsg","فقط فایل PDF مجاز است.");const path="books/"+crypto.randomUUID()+".pdf";const up=await db.storage.from("library-files").upload(path,f,{contentType:"application/pdf",upsert:false});if(up.error)return say("bookMsg","آپلود ناموفق: "+up.error.message);const {error}=await db.from("books").insert({title:$("bTitle").value.trim(),author:$("bAuthor").value.trim(),description:$("bDesc").value.trim(),file_path:path,is_published:true,created_by:session.user.id});if(error){await db.storage.from("library-files").remove([path]);return say("bookMsg","ثبت کتاب ناموفق: "+error.message)}e.target.reset();await loadBooks();say("bookMsg","کتاب منتشر شد.");await renderAdminBooks($("adminView"))}
async function editBook(id){if(!can("books_manage"))return alert("دسترسی ویرایش کتاب ندارید.");const {data:b,error}=await db.from("books").select("*").eq("id",id).single();if(error||!b)return alert("دریافت مشخصات کتاب ناموفق بود.");const v=$("adminView");v.innerHTML=`<div class="mhead"><h3>ویرایش مشخصات کتاب</h3><button class="btn ghost small" id="cancelBookEdit">بازگشت</button></div><form id="editBookForm"><div class="field"><label>نام کتاب</label><input id="editBTitle" required maxlength="180"></div><div class="row"><div class="field"><label>نویسنده</label><input id="editBAuthor" maxlength="150"></div><div class="field"><label>توضیح</label><input id="editBDesc" maxlength="500"></div></div><div class="field"><label>جایگزینی PDF (اختیاری)</label><input id="editBFile" type="file" accept="application/pdf,.pdf"></div><label><input id="editBPublished" type="checkbox"> انتشار کتاب</label><div class="actions"><button class="btn primary">ذخیره تغییرات</button><button class="btn" type="button" id="cancelBookEdit2">انصراف</button></div><p class="statusline" id="editBookMsg"></p></form>`;$("editBTitle").value=b.title||"";$("editBAuthor").value=b.author||"";$("editBDesc").value=b.description||"";$("editBPublished").checked=!!b.is_published;$("cancelBookEdit").onclick=$("cancelBookEdit2").onclick=()=>renderAdminBooks(v);$("editBookForm").onsubmit=async e=>{e.preventDefault();const btn=e.submitter;btn.disabled=true;let path=b.file_path,newPath=null;try{const f=$("editBFile").files[0];if(f){if(f.size>20*1024*1024)throw Error("حجم PDF باید کمتر از ۲۰ مگابایت باشد.");if(f.type!=="application/pdf"&&!f.name.toLowerCase().endsWith(".pdf"))throw Error("فقط فایل PDF مجاز است.");newPath="books/"+crypto.randomUUID()+".pdf";const up=await db.storage.from("library-files").upload(newPath,f,{contentType:"application/pdf",upsert:false});if(up.error)throw up.error;path=newPath}const {error}=await db.from("books").update({title:$("editBTitle").value.trim(),author:$("editBAuthor").value.trim(),description:$("editBDesc").value.trim(),file_path:path,is_published:$("editBPublished").checked}).eq("id",id);if(error)throw error;if(newPath&&b.file_path)await db.storage.from("library-files").remove([b.file_path]);await loadBooks();await renderAdminBooks(v)}catch(err){if(newPath)await db.storage.from("library-files").remove([newPath]);$("editBookMsg").textContent="ذخیره ناموفق: "+(err.message||err);btn.disabled=false}}}
async function deleteBook(id){if(!can("books_manage"))return alert("دسترسی حذف کتاب ندارید.");const {data:b,error}=await db.from("books").select("id,title,file_path").eq("id",id).single();if(error||!b)return alert("کتاب پیدا نشد.");if(!confirm("کتاب «"+(b.title||"بدون عنوان")+"» و فایل PDF آن حذف شود؟ این کار برگشت‌پذیر نیست."))return;const {error:delError}=await db.from("books").delete().eq("id",id);if(delError)return alert("حذف رکورد ناموفق: "+delError.message);let storageMessage="";if(b.file_path){const {error:storageError}=await db.storage.from("library-files").remove([b.file_path]);if(storageError)storageMessage=" رکورد حذف شد، اما حذف فایل با خطا روبه‌رو شد: "+storageError.message}await loadBooks();await renderAdminBooks($("adminView"));if(storageMessage)alert(storageMessage)}

async function moderateComment(id,status){const {error}=await db.from("comments").update({status,moderated_by:session.user.id,moderated_at:new Date().toISOString()}).eq("id",id);if(error)return alert(error.message);renderAdminView()}
async function loadManagers(){if(!can("admins_manage"))return;open("managerModal");const {data,error}=await db.from("admin_members").select("user_id,role,created_at");$("managerList").innerHTML=error?"خطا در دریافت مدیران":(data||[]).map(m=>`<div class="listrow"><div><b>${esc(m.user_id)}</b><small>${esc(m.role)}</small></div>${m.role!=="super_admin"?`<button class="btn danger small" data-revoke="${m.user_id}">لغو دسترسی</button>`:""}</div>`).join("");document.querySelectorAll("[data-revoke]").forEach(b=>b.onclick=async()=>{if(!confirm("دسترسی این مدیر لغو شود؟"))return;const {error}=await db.rpc("revoke_admin_member",{target_user_id:b.dataset.revoke});say("managerMsg",error?error.message:"دسترسی لغو شد.");loadManagers()})}
$("managerForm").onsubmit=async e=>{e.preventDefault();const {error}=await db.rpc("grant_admin_by_email",{target_email:$("managerEmail").value.trim(),target_role:$("managerRole").value});say("managerMsg",error?"افزودن مدیر ناموفق: "+error.message:"مدیر اضافه شد.");if(!error){e.target.reset();loadManagers()}};
$("adminLoginOpen").onclick=()=>{authMode="login";renderAuth();open("authModal")};
$("adminOpen")?.addEventListener("click",()=>open("adminModal"));
// ثبت آمار بازدید بدون ذخیره IP یا اطلاعات حساس
async function trackDidbanVisit(){if(!db)return;try{let sid=sessionStorage.getItem('didban-visit-session');if(!sid){sid=crypto.randomUUID();sessionStorage.setItem('didban-visit-session',sid)}const {error}=await db.rpc('didban_record_visit',{p_session_key:sid,p_path:location.pathname});if(error)console.debug('visit tracking unavailable',error.message)}catch(e){console.debug('visit tracking unavailable',e)}}
const PUSH_VAPID_PUBLIC_KEY=window.MOEDSH_CONFIG?.VAPID_PUBLIC_KEY||'';
function b64urlToBytes(s){const pad='='.repeat((4-s.length%4)%4),raw=atob((s+pad).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from([...raw].map(c=>c.charCodeAt(0)))}
async function enableMobilePush(){const box=$('pushSettings');if(!session)return say('pushSettings','برای فعال‌سازی اعلان ابتدا وارد حساب شوید.');if(!('serviceWorker'in navigator)||!('PushManager'in window))return say('pushSettings','این مرورگر اعلان Push را پشتیبانی نمی‌کند.');if(!PUSH_VAPID_PUBLIC_KEY||PUSH_VAPID_PUBLIC_KEY.includes('PASTE_'))return say('pushSettings','کلید عمومی VAPID هنوز در config.js تنظیم نشده است؛ راهنمای PUSH_SETUP_FA را ببینید.');try{const perm=await Notification.requestPermission();if(perm!=='granted')return say('pushSettings','اجازه اعلان داده نشد. از تنظیمات مرورگر/موبایل اجازه اعلان را فعال کنید.');const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64urlToBytes(PUSH_VAPID_PUBLIC_KEY)});const {error}=await db.functions.invoke('push-subscription',{body:{action:'save',subscription:sub.toJSON()}});if(error)throw error;say('pushSettings','اعلان موبایل فعال شد. از این پس پیام‌های جدید می‌توانند به‌صورت Push ارسال شوند.');}catch(e){say('pushSettings','فعال‌سازی ناموفق: '+(e.message||e));}}
async function updatePushStatus(){if(!$('pushSettings'))return;if(!session)return say('pushSettings','برای دریافت اعلان موبایل وارد حساب شوید.');if(!('Notification'in window))return say('pushSettings','اعلان مرورگر پشتیبانی نمی‌شود.');say('pushSettings',Notification.permission==='granted'?'اجازه اعلان داده شده است. برای ثبت اشتراک Push دکمه فعال‌سازی را بزنید.':Notification.permission==='denied'?'اعلان در تنظیمات مرورگر مسدود است؛ از تنظیمات سایت آن را مجاز کنید.':'برای فعال‌سازی اعلان موبایل، دکمه زیر را بزنید.');}
$('enablePushBtn')?.addEventListener('click',enableMobilePush);

function showGuestSignupNudge(){
 if(!db||session||document.querySelector(".guest-signup-nudge"))return;
 let dismissed=false;try{dismissed=sessionStorage.getItem("didban-signup-nudge-dismissed")==="1"}catch(e){}
 if(dismissed)return;
 const anchor=document.querySelector(".yadgar-slideshow")||document.querySelector("main.wrap");
 if(!anchor)return;
 const card=document.createElement("section");
 card.className="guest-signup-nudge";
 card.innerHTML='<div class="guest-nudge-copy"><span class="guest-nudge-icon">✦</span><div><b>عضویت رایگان در دیدبان</b><p>با ساخت حساب، نظر بگذارید، عضو گروه‌های صنفی شوید و اعلان‌های تازه را دریافت کنید. دیدن خبرها بدون حساب آزاد است.</p></div></div><div class="guest-nudge-actions"><button type="button" class="btn primary" id="guestSignupBtn">ساخت حساب رایگان</button><button type="button" class="guest-nudge-dismiss" id="guestNudgeDismiss" aria-label="بستن">×</button></div>';
 anchor.insertAdjacentElement("afterend",card);
 $("guestSignupBtn").onclick=()=>{authMode="signup";renderAuth();open("authModal")};
 $("guestNudgeDismiss").onclick=()=>{card.remove();try{sessionStorage.setItem("didban-signup-nudge-dismissed","1")}catch(e){}};
}
async function boot(){
 document.body.classList.remove("auth-locked");
 if(!db){setAuthGate(false);say("connection",configured?"کتابخانه ارتباط با پایگاه داده بارگذاری نشد؛ اتصال اینترنت یا بارگذاری Supabase را بررسی کنید.":"تنظیمات اتصال پایگاه داده در config.js کامل نیست.");return}
 try{const {data,error}=await db.auth.getSession();if(error)console.warn("Auth session:",error.message);session=data?.session||null}catch(e){console.warn("Auth session unavailable:",e);session=null}
 setAuthGate(!!session);
 db.auth.onAuthStateChange(async(_event,s)=>{session=s;setAuthGate(!!s);if(s){try{await afterAuth(s);await loadNews();await loadBooks();try{await trackDidbanVisit()}catch(e){console.debug("Visit tracking skipped",e)}}catch(e){console.error("Authenticated initialization failed:",e);await updateAccountButton()}}else{profile=null;admin=null;renderAdminGate();await updateAccountButton();await loadNews();await loadBooks()}});
 if(session){try{await afterAuth(session)}catch(e){console.error("Profile initialization failed:",e);await updateAccountButton()}}
 else{await updateAccountButton();showGuestSignupNudge()}
 await loadNews();
 await loadBooks();
 if(session){try{await trackDidbanVisit()}catch(e){console.debug("Visit tracking skipped",e)}}
}
$("todayLabel").textContent=new Intl.DateTimeFormat("fa-AF",{weekday:"long",timeZone:"Asia/Kabul"}).format(new Date())+"، "+afghanDate(new Date());
boot();
if("serviceWorker"in navigator){
 window.addEventListener("load",async()=>{
  try{
   const hadController=!!navigator.serviceWorker.controller;
   const reg=await navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"});
   const refreshOnce=()=>{if(hadController&&!window.__didbanSwRefreshed){window.__didbanSwRefreshed=true;window.location.reload()}};
   navigator.serviceWorker.addEventListener("controllerchange",refreshOnce);
   if(reg.waiting)reg.waiting.postMessage("SKIP_WAITING");
   reg.addEventListener("updatefound",()=>{
    const worker=reg.installing;
    if(worker)worker.addEventListener("statechange",()=>{
     if(worker.state==="installed"&&navigator.serviceWorker.controller)reg.waiting?.postMessage("SKIP_WAITING");
    });
   });
   const check=()=>{if(document.visibilityState==="visible")reg.update().catch(()=>{})};
   check();
   setInterval(check,180000);
   document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")check()});
   window.addEventListener("focus",check);
  }catch(error){console.warn("Didban automatic update check failed:",error)}
 });
}
