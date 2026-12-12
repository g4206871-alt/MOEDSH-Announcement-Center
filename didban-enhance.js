
try{(()=>{
const rm=matchMedia("(prefers-reduced-motion: reduce)").matches;
const h=document.querySelector(".hero h1");let i=0;
const split=n=>[...n.childNodes].forEach(c=>{if(c.nodeType===3){const f=document.createDocumentFragment();c.textContent.split(/(\s+)/).forEach(t=>{if(!t)return;if(!t.trim()){f.append(t);return}const w=document.createElement("span");w.className="w";w.style.setProperty("--i",i++);w.textContent=t;f.append(w)});c.replaceWith(f)}else if(c.nodeName!=="BR")split(c)});
if(h&&!rm)split(h);
const t=document.getElementById("typer");
if(t&&!rm){const ws=["خبرها و اطلاعیه‌ها","کتابخانه دیجیتال","مطالب آموزشی"];let a=0,b=ws[0].length,del=false;(function tick(){const w=ws[a];t.textContent=w.slice(0,b);if(!del&&b===w.length){del=true;return setTimeout(tick,1800)}if(del&&b===0){del=false;a=(a+1)%ws.length}b+=del?-1:1;setTimeout(tick,del?35:85)})()}
document.addEventListener("pointerdown",e=>{const b=e.target.closest(".btn,.filter,.tab,.read");if(!b||rm)return;const r=b.getBoundingClientRect(),s=Math.max(r.width,r.height)*2,x=document.createElement("span");x.className="rip";x.style.cssText=`width:${s}px;height:${s}px;left:${e.clientX-r.left-s/2}px;top:${e.clientY-r.top-s/2}px`;b.append(x);setTimeout(()=>x.remove(),650)});
const tb=document.getElementById("themeBtn");tb.addEventListener("click",()=>{tb.classList.remove("spin");void tb.offsetWidth;tb.classList.add("spin")});
const hd=document.querySelector("header");addEventListener("scroll",()=>hd.classList.toggle("scrolled",scrollY>8),{passive:true});
if("IntersectionObserver"in window&&!rm){const els=document.querySelectorAll(".stat,.section-head,.about");document.documentElement.classList.add("js");els.forEach(e=>e.classList.add("reveal"));const io=new IntersectionObserver(en=>en.forEach(x=>{if(x.isIntersecting){x.target.classList.add("in");io.unobserve(x.target)}}),{threshold:.12});els.forEach(e=>io.observe(e));setTimeout(()=>els.forEach(e=>e.classList.add("in")),2500)}
})()}catch(e){console.warn("enhance:",e)}
