"use strict";
(()=> {
 const host=document.getElementById("yfPhotos"),slidesEl=document.getElementById("yfSlides"),dotsEl=document.getElementById("yfDots"),caption=document.getElementById("yfCaption"),empty=document.getElementById("yfEmpty");
 if(!host||!slidesEl)return;
 const cfg=window.MOEDSH_CONFIG||{};
 // Reuse the exact Supabase client used by the main application. Creating a
 // second client for the same auth storage can race session initialization.
 const db=window.__didbanSupabase||(window.supabase?.createClient&&cfg.SUPABASE_URL&&cfg.SUPABASE_ANON_KEY?window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null);
 let photos=[],active=0,timer=null,lightbox=null,loading=false,reloadPending=false,objectUrls=[];
 const cacheName="didban-yadgar-images-v2";
 const safe=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function message(s){empty.hidden=false;empty.textContent=s;slidesEl.innerHTML="";dotsEl.innerHTML="";caption.textContent="";}
 function cacheKey(p){return new Request(location.origin+"/__didban_yadgar_cache__/"+encodeURIComponent(p.id)+"?v="+encodeURIComponent(p.storage_path));}
 async function imageUrl(p,cache){
   const key=cacheKey(p),hit=await cache.match(key);
   if(hit){const u=URL.createObjectURL(await hit.blob());objectUrls.push(u);return u;}
   let url="";
   try{url=db.storage.from("yadgar-photos").getPublicUrl(p.storage_path).data?.publicUrl||"";}catch(e){console.warn("Yadgar public URL:",e);}
   let res=url?await fetch(url,{mode:"cors",cache:"default"}):null;
   if(!res||!res.ok){const signed=await db.storage.from("yadgar-photos").createSignedUrl(p.storage_path,3600);if(signed.error)throw signed.error;res=await fetch(signed.data.signedUrl,{mode:"cors",cache:"no-store"});}
   if(!res.ok)throw new Error("HTTP "+res.status+" هنگام دریافت تصویر");
   await cache.put(key,res.clone());
   const u=URL.createObjectURL(await res.blob());objectUrls.push(u);return u;
 }
 function show(n){
   if(!photos.length)return;
   active=(n+photos.length)%photos.length;
   slidesEl.querySelectorAll(".ys-slide").forEach((el,i)=>el.classList.toggle("active",i===active));
   dotsEl.querySelectorAll("button").forEach((el,i)=>el.classList.toggle("active",i===active));
   caption.textContent=photos[active].title||"یادگارهای صنف";
 }
 function restart(){clearInterval(timer);if(photos.length>1)timer=setInterval(()=>show(active+1),5500);}
 function openViewer(n){
   if(!photos.length)return;
   active=(n+photos.length)%photos.length;
   if(!lightbox){
     lightbox=document.createElement("div");lightbox.className="ys-lightbox";
     lightbox.innerHTML='<button class="ys-close" aria-label="بستن">×</button><button class="ys-prev" aria-label="عکس قبلی">‹</button><figure><img alt=""><figcaption></figcaption></figure><button class="ys-next" aria-label="عکس بعدی">›</button>';
     document.body.appendChild(lightbox);
     lightbox.querySelector(".ys-close").onclick=()=>lightbox.classList.remove("show");
     lightbox.querySelector(".ys-prev").onclick=()=>openViewer(active-1);
     lightbox.querySelector(".ys-next").onclick=()=>openViewer(active+1);
     lightbox.onclick=e=>{if(e.target===lightbox)lightbox.classList.remove("show");};
   }
   const p=photos[active],slide=slidesEl.querySelectorAll(".ys-slide")[active];
   lightbox.querySelector("img").src=slide?.querySelector("img")?.src||"";
   lightbox.querySelector("figcaption").textContent=[p.title,p.caption].filter(Boolean).join(" — ");
   lightbox.classList.add("show");
 }
 async function load(){
   if(!db||loading)return;
   loading=true;
   try{
     const r=await db.from("yadgar_photos").select("id,title,caption,storage_path,created_at,updated_at").order("created_at",{ascending:false}).limit(100);
     if(r.error)throw r.error;
     if(!r.data?.length){photos=[];message("هنوز تصویری در بخش یادگار ثبت نشده است.");return;}
     const cache=await caches.open(cacheName);
     const loaded=await Promise.all(r.data.map(async p=>{try{return {...p,url:await imageUrl(p,cache)};}catch(e){console.warn("Yadgar image failed:",p.storage_path,e);return null;}}));
     photos=loaded.filter(Boolean);
     if(!photos.length){message("تصاویر ثبت شده‌اند، اما دریافت آن‌ها ناموفق بود. اتصال اینترنت یا مجوز ذخیره‌سازی را بررسی کنید.");return;}
     empty.hidden=true;
     slidesEl.innerHTML=photos.map((p,i)=>'<div class="ys-slide'+(i===0?' active':'')+'" data-open="'+i+'"><img src="'+safe(p.url)+'" alt="'+safe(p.title||"یادگار صنف")+'" '+(i===0?'fetchpriority="high"':'loading="lazy"')+'></div>').join("");
     dotsEl.innerHTML=photos.map((p,i)=>'<button type="button" aria-label="نمایش عکس '+(i+1)+'" class="'+(i===0?'active':'')+'" data-slide="'+i+'"></button>').join("");
     show(0);
     slidesEl.querySelectorAll(".ys-slide").forEach((el,i)=>el.addEventListener("click",()=>openViewer(i)));
     dotsEl.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{show(Number(b.dataset.slide));restart();}));
     document.getElementById("yfPrev")?.addEventListener("click",()=>{show(active-1);restart();});
     document.getElementById("yfNext")?.addEventListener("click",()=>{show(active+1);restart();});
     host.addEventListener("mouseenter",()=>clearInterval(timer),{once:true});
     host.addEventListener("mouseleave",restart);
     document.addEventListener("visibilitychange",()=>document.hidden?clearInterval(timer):restart());
     document.addEventListener("keydown",e=>{if(!lightbox?.classList.contains("show"))return;if(e.key==="Escape")lightbox.classList.remove("show");if(e.key==="ArrowLeft")openViewer(active+1);if(e.key==="ArrowRight")openViewer(active-1);});
     restart();
   }catch(e){console.error("Yadgar slideshow:",e);message("بارگذاری یادگارها ناموفق شد: "+(e.message||"خطای ناشناخته"));}
   finally{loading=false;if(reloadPending){reloadPending=false;setTimeout(load,0);}}
 }
 if(db){
   db.auth.onAuthStateChange((_event,session)=>{if(session)setTimeout(load,0);else setTimeout(load,0);});
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",load,{once:true});else load();
})();