
(()=>{"use strict";
const db=window.KNIT, key="aftercast-knit-redesign-preview-v1", dialog=document.querySelector("#cart");
const $=(s)=>document.querySelector(s); const money=n=>"NT$"+n.toLocaleString("zh-TW");
let bag={}; let opener=null;
try{const saved=JSON.parse(localStorage.getItem(key)||"{}");for(const [k,n] of Object.entries(saved||{})){const [a,b]=k.split(":");if(db[a]?.colors[b]&&Number.isInteger(n)&&n>0&&n<=99)bag[k]=n}}catch{}
function persist(){try{localStorage.setItem(key,JSON.stringify(bag))}catch{}}
function button(text,label,fn,cls=""){const b=document.createElement("button");b.type="button";b.textContent=text;b.className=cls;b.setAttribute("aria-label",label);b.addEventListener("click",fn);return b}
function render(focus){
 const rows=$("#cartrows");rows.replaceChildren();let sum=0,count=0;
 for(const [k,n] of Object.entries(bag)){
 const [id,i]=k.split(":");const item=db[id];if(!item?.colors[i])continue;
 sum+=item.price*n;count+=n;const li=document.createElement("li");li.className="cartitem";
 const pic=document.createElement("img");pic.src=item.img;pic.alt="";const desc=document.createElement("div");const title=document.createElement("h3");title.textContent=item.name;const meta=document.createElement("p");meta.textContent=item.colors[i][0]+" · "+money(item.price)+"／件";
 const q=document.createElement("div");q.className="qty";const label=item.name+" "+item.colors[i][0];const number=document.createElement("span");number.textContent=String(n);number.setAttribute("aria-label","數量 "+n);
 const change=(name,d)=>{const next=n+d;if(next<=0)delete bag[k];else bag[k]=Math.min(99,next);persist();render(next<=0?"close":k+name);say(label+(next<=0?" 已移除":"，數量 "+Math.min(next,99)))};
 const m=button("−","減少 "+label,()=>change("m",-1));m.dataset.control=k+"m";
 const p=button("+","增加 "+label,()=>change("p",1));p.dataset.control=k+"p";p.disabled=n>=99;
 const x=button("移除","移除 "+label,()=>{delete bag[k];persist();render("close");say(label+" 已移除")},"remove");
 q.append(m,number,p,x);desc.append(title,meta,q);li.append(pic,desc);rows.append(li)
 }
 $("#empty").hidden=count>0; $("#total").textContent=money(sum); $(".count").textContent=count;
 $(".cartopen").setAttribute("aria-label","購物車，"+count+" 件");
 if(focus==="close")((rows.querySelector("button")||$("#closecart"))).focus();
 else if(focus)[...rows.querySelectorAll("button")].find(b=>b.dataset.control===focus)?.focus();
}
function say(text){$("#live").textContent=text;$("#cartlive").textContent=text}
function open(from){if(dialog.open)return;opener=from;render();dialog.showModal();$("#closecart").focus()}
dialog.addEventListener("close",()=>{if(opener?.isConnected)opener.focus()});
dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
$("#closecart").onclick=$("#return").onclick=()=>dialog.close();$(".cartopen").hidden=false;$(".cartopen").onclick=e=>open(e.currentTarget);
document.querySelectorAll("[data-buy]").forEach(f=>{f.hidden=false;f.addEventListener("submit",e=>{
 e.preventDefault();const id=f.dataset.buy,i=new FormData(f).get("color");if(!db[id]?.colors[i])return;
 const k=id+":"+i;bag[k]=Math.min(99,(bag[k]||0)+1);persist();render();say("已加入購物車："+db[id].name+" "+db[id].colors[i][0]);open(e.submitter);
})});
render();
const inline=document.querySelector("[data-offline]");
if(inline){
 const sync=(event)=>{const id=location.hash.slice(1);const panel=document.getElementById(id);const current=panel?.matches(".product-page")?panel:null;
 $("#homecontent").hidden=!!current;
 for(const p of document.querySelectorAll(".product-page"))p.hidden=!current||p!==current;
 document.title=current?current.querySelector("h1").textContent+"｜起針以後":"起針以後｜手工編織";
 if(current){window.scrollTo(0,0);if(event)current.querySelector("h1").focus({preventScroll:true})}
 else if(id&&event)requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({behavior:"instant"}));
 };
 addEventListener("hashchange",sync);sync();
}
})();
