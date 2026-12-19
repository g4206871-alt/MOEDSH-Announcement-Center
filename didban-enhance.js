
try{(()=>{
const rm=matchMedia("(prefers-reduced-motion: reduce)").matches;
const h=document.querySelector(".hero h1");let i=0;
const split=n=>[...n.childNodes].forEach(c=>{if(c.nodeType===3){const f=document.createDocumentFragment();c.textContent.split(/(\s+)/).forEach(t=>{if(!t)return;if(!t.trim()){f.append(t);return}const w=document.createElement("span");w.className="w";w.style.setProperty("--i",i++);w.textContent=t;f.append(w)});c.replaceWith(f)}else if(c.nodeName!=="BR")split(c)});
if(h&&!rm)split(h);
const t=document.getElementById("typer");
if(t&&!rm){const ws=["خبرها و اطلاعیه‌ها","کتابخانه دیجیتال","مطالب آموزشی"];let a=0,b=ws[0].length,del=false;(function tick(){const w=ws[a];t.textContent=w.slice(0,b);if(!del&&b===w.length){del=true;return setTimeout(tick,1800)}if(del&&b===0){del=false;a=(a+1)%ws.length}b+=del?-1:1;setTimeout(tick,del?35:85)})()}
document.addEventListener("pointerdown",e=>{const b=e.target.closest(".btn,.filter,.tab,.read");if(!b||rm)return;const r=b.getBoundingClientRect(),s=Math.max(r.width,r.height)*2,x=document.createElement("span");x.className="rip";x.style.cssText=`width:${s}px;height:${s}px;left:${e.clientX-r.left-s/2}px;top:${e.clientY-r.top-s/2}px`;b.append(x);setTimeout(()=>x.remove(),650)});
const tb=document.getElementById("themeBtn");if(tb){tb.addEventListener("click",()=>{tb.classList.remove("spin");void tb.offsetWidth;tb.classList.add("spin")})}
const hd=document.querySelector("header");addEventListener("scroll",()=>hd.classList.toggle("scrolled",scrollY>8),{passive:true});
if("IntersectionObserver"in window&&!rm){const els=document.querySelectorAll(".stat,.section-head,.about");document.documentElement.classList.add("js");els.forEach(e=>e.classList.add("reveal"));const io=new IntersectionObserver(en=>en.forEach(x=>{if(x.isIntersecting){x.target.classList.add("in");io.unobserve(x.target)}}),{threshold:.12});els.forEach(e=>io.observe(e));setTimeout(()=>els.forEach(e=>e.classList.add("in")),2500)}
})()}catch(e){console.warn("enhance:",e)}


/* Didban: horizontal announcement cards.
   Additive enhancement: preserves the existing .card.news markup and visual design. */
(()=>{
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const controllers = new WeakMap();

  const addStyles = () => {
    if (document.getElementById("didban-card-rail-styles")) return;
    const style = document.createElement("style");
    style.id = "didban-card-rail-styles";
    style.textContent = `
      #newsGrid.news-card-rail {
        display: flex;
        flex-direction: row-reverse;
        direction: ltr;
        align-items: stretch;
        gap: 15px;
        overflow-x: auto;
        overflow-y: hidden;
        padding: 5px 2px 17px;
        scroll-snap-type: x proximity;
        scroll-behavior: auto;
        overscroll-behavior-inline: contain;
        scrollbar-width: thin;
        scrollbar-color: var(--line) transparent;
        touch-action: pan-x pan-y;
        cursor: grab;
        -webkit-overflow-scrolling: touch;
        user-select: none;
      }
      #newsGrid.news-card-rail > .card.news {
        direction: rtl;
        text-align: right;
        flex: 0 0 clamp(320px, 36vw, 390px);
        width: clamp(320px, 36vw, 390px);
        min-width: 0;
        scroll-snap-align: start;
        user-select: text;
      }
      #newsGrid.news-card-rail.is-grabbing { cursor: grabbing; }
      .news-card-rail-hint {
        margin: -5px 0 10px;
        color: var(--muted);
        font-size: 11px;
        text-align: left;
        opacity: .85;
      }
      @media (max-width: 650px) {
        #newsGrid.news-card-rail { gap: 11px; }
        #newsGrid.news-card-rail > .card.news {
          flex-basis: min(84vw, 330px);
          width: min(84vw, 330px);
        }
        .news-card-rail-hint { text-align: center; }
      }
      @media (prefers-reduced-motion: reduce) {
        #newsGrid.news-card-rail { scroll-behavior: auto; }
      }
    `;
    document.head.append(style);
  };

  const initRail = () => {
    const rail = document.getElementById("newsGrid");
    if (!rail) return;

    const cardsExist = () => rail.querySelectorAll(":scope > .card.news").length > 1;
    let hint = rail.previousElementSibling;
    if (!hint?.classList.contains("news-card-rail-hint")) hint = null;

    let controller = controllers.get(rail);
    if (!controller) {
      let raf = 0;
      let lastTime = 0;
      let pauseUntil = 0;
      let direction = 1;
      let pointerDown = false;
      let dragStartX = 0;
      let dragStartScroll = 0;
      let dragged = false;

      const pause = (ms = 1800) => { pauseUntil = performance.now() + ms; };
      const stop = () => {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        lastTime = 0;
      };
      const tick = (now) => {
        if (!rail.isConnected || reducedMotion.matches || document.hidden || !cardsExist()) {
          stop();
          return;
        }
        if (lastTime && now >= pauseUntil && !pointerDown &&
            !rail.matches(":hover") && !rail.contains(document.activeElement)) {
          const max = Math.max(0, rail.scrollWidth - rail.clientWidth);
          if (max > 3) {
            const elapsed = Math.min(50, now - lastTime);
            rail.scrollLeft += direction * elapsed * 0.006; // حدود ۶ پیکسل در ثانیه
            if (rail.scrollLeft >= max - 1) direction = -1;
            if (rail.scrollLeft <= 1) direction = 1;
          }
        }
        lastTime = now;
        raf = requestAnimationFrame(tick);
      };
      const start = () => {
        if (reducedMotion.matches || raf || !cardsExist()) return;
        pause(900);
        raf = requestAnimationFrame(tick);
      };

      rail.addEventListener("pointerdown", (event) => {
        pause(2400);
        if (event.pointerType !== "mouse" || event.button !== 0) return;
        pointerDown = true;
        dragged = false;
        dragStartX = event.clientX;
        dragStartScroll = rail.scrollLeft;
        rail.classList.add("is-grabbing");
        try { rail.setPointerCapture(event.pointerId); } catch (_) {}
      });
      rail.addEventListener("pointermove", (event) => {
        if (!pointerDown) return;
        const delta = event.clientX - dragStartX;
        if (Math.abs(delta) > 5) dragged = true;
        if (dragged) {
          event.preventDefault();
          rail.scrollLeft = dragStartScroll - delta;
          pause(2200);
        }
      });
      const finishDrag = () => {
        if (!pointerDown) return;
        pointerDown = false;
        rail.classList.remove("is-grabbing");
        if (dragged) {
          rail.dataset.suppressClick = "1";
          setTimeout(() => delete rail.dataset.suppressClick, 120);
        }
        pause(2200);
      };
      rail.addEventListener("pointerup", finishDrag);
      rail.addEventListener("pointercancel", finishDrag);
      rail.addEventListener("lostpointercapture", finishDrag);
      rail.addEventListener("click", (event) => {
        if (rail.dataset.suppressClick === "1") {
          event.preventDefault();
          event.stopPropagation();
        }
        pause(1800);
      }, true);
      rail.addEventListener("touchstart", () => pause(2600), { passive: true });
      rail.addEventListener("touchend", () => pause(2200), { passive: true });
      rail.addEventListener("wheel", () => pause(2200), { passive: true });
      rail.addEventListener("focusin", () => pause(5000));
      rail.addEventListener("mouseenter", () => pause(5000));
      rail.addEventListener("mouseleave", () => pause(1200));
      rail.addEventListener("scroll", () => pause(1200), { passive: true });

      if (reducedMotion.addEventListener) {
        reducedMotion.addEventListener("change", () => {
          if (reducedMotion.matches) stop();
          else start();
        });
      }
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) stop();
        else start();
      });
      controller = { start, stop };
      controllers.set(rail, controller);
    }

    if (cardsExist()) {
      rail.classList.add("news-card-rail");
      rail.setAttribute("aria-label", "خبرها؛ برای دیدن خبرهای دیگر به چپ و راست بکشید");
      rail.setAttribute("tabindex", "0");
      if (!hint) {
        hint = document.createElement("div");
        hint.className = "news-card-rail-hint";
        hint.textContent = "برای دیدن خبرهای بیشتر، کارت‌ها را به چپ و راست بکشید  ←  →";
        rail.before(hint);
      }
      hint.hidden = false;
      controller.start();
    } else {
      controller.stop();
      rail.classList.remove("news-card-rail", "is-grabbing");
      if (hint) hint.hidden = true;
    }
  };

  const boot = () => {
    addStyles();
    initRail();
    const rail = document.getElementById("newsGrid");
    if (!rail || !("MutationObserver" in window)) return;
    const observer = new MutationObserver(() => initRail());
    observer.observe(rail, { childList: true });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();


/* تقویم هجری شمسی افغانستان — مستقل از Intl Persian Calendar و تنظیمات مرورگر */
(function(){
 "use strict";
 const root=document.getElementById("calendarDays");
 if(!root)return;
 const months=["حمل","ثور","جوزا","سرطان","اسد","سنبله","میزان","عقرب","قوس","جدی","دلو","حوت"];
 const digits="۰۱۲۳۴۵۶۷۸۹";
 const faNum=n=>String(n).replace(/\d/g,d=>digits[Number(d)]);
 const g2j=(gy,gm,gd)=>{
  const gdm=[0,31,59,90,120,151,181,212,243,273,304,334];
  const gy2=gm>2?gy+1:gy;
  let days=355666+365*gy+Math.floor((gy2+3)/4)-Math.floor((gy2+99)/100)+Math.floor((gy2+399)/400)+gd+gdm[gm-1];
  let jy=-1595+33*Math.floor(days/12053);
  days%=12053;jy+=4*Math.floor(days/1461);days%=1461;
  if(days>365){jy+=Math.floor((days-1)/365);days=(days-1)%365;}
  let jm,jd;
  if(days<186){jm=1+Math.floor(days/31);jd=1+days%31;}
  else{jm=7+Math.floor((days-186)/30);jd=1+(days-186)%30;}
  return{jy,jm,jd};
 };
 const dateKey=d=>d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();
 const yearStart=jy=>{
  const gy=jy+621,probe=new Date(gy,2,19,12);
  for(let i=0;i<7;i++){
   const d=new Date(probe);d.setDate(probe.getDate()+i);
   const p=g2j(d.getFullYear(),d.getMonth()+1,d.getDate());
   if(p.jy===jy&&p.jm===1&&p.jd===1)return d;
  }
  throw new Error("آغاز سال هجری شمسی محاسبه نشد: "+jy);
 };
 const monthStart=(jy,jm)=>{
  const d=yearStart(jy);
  let offset=0;
  for(let m=1;m<jm;m++)offset+=m<=6?31:30;
  d.setDate(d.getDate()+offset);
  return d;
 };
 const getKabulToday=()=>{
  try{
   const p=new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Kabul",year:"numeric",month:"numeric",day:"numeric"}).formatToParts(new Date());
   const v={};p.forEach(x=>{if(x.type!=="literal")v[x.type]=Number(x.value)});
   return new Date(v.year,v.month-1,v.day,12);
  }catch(_){const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate(),12);}
 };
 let today=getKabulToday(),todayJ=g2j(today.getFullYear(),today.getMonth()+1,today.getDate());
 let viewYear=todayJ.jy,viewMonth=todayJ.jm;
 const weekdays=["شنبه","یکشنبه","دوشنبه","سه‌شنبه","چهارشنبه","پنجشنبه","جمعه"];
 function render(){
  try{
   const first=monthStart(viewYear,viewMonth);
   const next= viewMonth===12?monthStart(viewYear+1,1):monthStart(viewYear,viewMonth+1);
   const length=Math.round((next-first)/86400000);
   const offset=(first.getDay()+1)%7;
   const title=document.getElementById("calendarMonthTitle");
   const label=document.getElementById("calendarTodayLabel");
   if(title)title.textContent=months[viewMonth-1]+" "+faNum(viewYear);
   if(label)label.textContent="امروز: "+faNum(todayJ.jd)+" "+months[todayJ.jm-1]+" "+faNum(todayJ.jy)+" · افغانستان";
   root.replaceChildren();
   const cells=Math.ceil((offset+length)/7)*7;
   for(let i=0;i<cells;i++){
    const day=i-offset+1,cell=document.createElement("span");
    cell.className="calendar-day";
    if(day<1||day>length)cell.classList.add("outside");
    else cell.textContent=faNum(day);
    if(day>=1&&day<=length){
     const current=new Date(first);current.setDate(first.getDate()+day-1);
     if(dateKey(current)===dateKey(today))cell.classList.add("today");
     cell.setAttribute("aria-label",day===todayJ.jd&&viewYear===todayJ.jy&&viewMonth===todayJ.jm?"امروز "+faNum(day):faNum(day)+" "+months[viewMonth-1]);
    }
    root.appendChild(cell);
   }
   root.setAttribute("aria-label",months[viewMonth-1]+" "+faNum(viewYear));
  }catch(error){
   root.textContent="نمایش تقویم ممکن نشد؛ صفحه را یک‌بار تازه‌سازی کنید.";
   console.error("Didban Jalali calendar:",error);
  }
 }
 document.getElementById("calendarPrev")?.addEventListener("click",()=>{
  if(viewMonth===1){viewMonth=12;viewYear--;}else viewMonth--;
  render();
 });
 document.getElementById("calendarNext")?.addEventListener("click",()=>{
  if(viewMonth===12){viewMonth=1;viewYear++;}else viewMonth++;
  render();
 });
 render();
})();
