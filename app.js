let sample=[];
let marketFetchedAt=null;
let fundamentalsByTicker={};
let marketLoaded=false;
let query="";
const $=s=>document.querySelector(s);
const fa=n=>Number(n).toLocaleString("fa-IR",{maximumFractionDigits:2});
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const metricNames={revenue:"درآمد عملیاتی",cost:"بهای تمام‌شده",gross_profit:"سود ناخالص",operating_profit:"سود عملیاتی",net_profit:"سود خالص",assets:"جمع دارایی‌ها",current_assets:"دارایی‌های جاری",liabilities:"جمع بدهی‌ها",current_liabilities:"بدهی‌های جاری",equity:"حقوق مالکانه",operating_cashflow:"جریان نقد عملیاتی"};
function latest(m,k){const v=m?.[k]?.values;return Array.isArray(v)&&Number.isFinite(Number(v[0]))?Number(v[0]):null}
function calcFundamental(x){
 const data=fundamentalsByTicker[x.ticker]||{};
 const m=data.metrics||{};
 const v=Object.fromEntries(Object.keys(metricNames).map(k=>[k,latest(m,k)]));
 const div=(a,b)=>a!==null&&b!==null&&b!==0?a/b:null;
 const ratios={
  grossMargin:div(v.gross_profit,v.revenue),
  operatingMargin:div(v.operating_profit,v.revenue),
  netMargin:div(v.net_profit,v.revenue),
  currentRatio:div(v.current_assets,v.current_liabilities),
  debtAssets:div(v.liabilities,v.assets),
  equityAssets:div(v.equity,v.assets)
 };
 const sector=(x.sector||"")+" "+(x.name||"");
 const specialist=/بانک|بیمه|سرمایه.?گذاری|لیزینگ|اعتباری/i.test(sector);
 const known=[v.revenue,v.net_profit,v.assets,v.current_assets,v.current_liabilities,v.liabilities,v.equity,v.operating_cashflow].filter(z=>z!==null).length;
 let score=null,coverage=0;
 if(!specialist){
  let s=0,parts=0;
  if(ratios.netMargin!==null){s+=(ratios.netMargin>0.15?30:ratios.netMargin>0.08?24:ratios.netMargin>0?15:0);parts++;}
  if(ratios.currentRatio!==null){s+=(ratios.currentRatio>=1.5?15:ratios.currentRatio>=1?10:3);parts++;}
  if(ratios.debtAssets!==null){s+=(ratios.debtAssets<=.4?20:ratios.debtAssets<=.6?15:ratios.debtAssets<=.8?8:2);parts++;}
  if(v.operating_cashflow!==null){s+=(v.operating_cashflow>0?20:0);parts++;}
  if(ratios.equityAssets!==null){s+=(ratios.equityAssets>=.4?15:ratios.equityAssets>=.2?10:3);parts++;}
  coverage=parts;
  if(parts>=3) score=Math.round(s);
 }
 return {data,m,v,ratios,score,coverage,known,specialist};
}
function ratioText(v){return v===null?"داده موجود نیست":fa(v*100)+"٪"}
function reportList(data){
 const reports=data?.reports||[];
 if(!reports.length)return "<p class='muted'>گزارش کدال برای این نماد دریافت نشده است.</p>";
 return "<ul class='report-list'>"+reports.map(r=>"<li><b>"+esc(r.title||"اطلاعیه کدال")+"</b><small>"+esc(r.date_publish||r.date_send||r.date_title||"تاریخ نامشخص")+"</small><span>"+(r.link?'<a target="_blank" rel="noopener" href="'+esc(r.link)+'">صفحه اطلاعیه</a> ':"")+(r.link_pdf?'<a target="_blank" rel="noopener" href="'+esc(r.link_pdf)+'">PDF</a> ':"")+(r.link_excel?'<a target="_blank" rel="noopener" href="'+esc(r.link_excel)+'">Excel</a>':"")+"</span></li>").join("")+"</ul>";
}
function fundamentalHtml(x){
 const f=calcFundamental(x),m=f.m,v=f.v,r=f.ratios;
 const names=Object.keys(metricNames);
 const rows=names.map(k=>"<tr><td>"+metricNames[k]+"</td><td>"+(v[k]===null?"—":fa(v[k]))+"</td></tr>").join("");
 const ratioRows=[["حاشیه سود ناخالص",ratioText(r.grossMargin)],["حاشیه سود عملیاتی",ratioText(r.operatingMargin)],["حاشیه سود خالص",ratioText(r.netMargin)],["نسبت جاری",r.currentRatio===null?"داده موجود نیست":fa(r.currentRatio)],["بدهی به دارایی",ratioText(r.debtAssets)],["حقوق مالکانه به دارایی",ratioText(r.equityAssets)]].map(a=>"<tr><td>"+a[0]+"</td><td>"+a[1]+"</td></tr>").join("");
 let scoreText=f.specialist?"نیازمند مدل تخصصی صنعت":f.score===null?"داده کافی نیست":fa(f.score)+" از ۱۰۰";
 let note=f.specialist?"برای بانک، بیمه و سرمایه‌گذاری باید مدل و نسبت‌های تخصصی همان صنعت اعمال شود.":f.score===null?"برای امتیاز معتبر حداقل سه شاخص قابل محاسبه لازم است؛ داده ناقص به‌جای امتیازسازی نمایش داده می‌شود.":"امتیاز اولیه بر اساس سودآوری، نقدینگی، اهرم مالی، جریان نقد عملیاتی و نسبت حقوق مالکانه محاسبه شده است؛ هنوز جایگزین تحلیل کامل چنددوره‌ای و مقایسه صنعتی نیست.";
 const reports=reportList(f.data);
 return "<section class='fundamental-card'><div class='fundamental-heading'><h3>تحلیل بنیادی بر پایه گزارش کدال</h3><div><span>امتیاز بنیادی اولیه</span><strong>"+scoreText+"</strong></div></div><p class='note'>پوشش داده: "+fa(f.known)+" از ۸ قلم اصلی · اجزای امتیاز: "+fa(f.coverage)+" شاخص</p><p>"+note+"</p><h4>اقلام استخراج‌شده از صورت مالی (واحد مطابق فایل کدال)</h4><div class='table-wrap'><table><thead><tr><th>شاخص</th><th>آخرین مقدار استخراج‌شده</th></tr></thead><tbody>"+rows+"</tbody></table></div><h4>نسبت‌های محاسبه‌شده</h4><div class='table-wrap'><table><tbody>"+ratioRows+"</tbody></table></div><h4>گزارش‌ها و اطلاعیه‌های کدال</h4>"+reports+"<p class='note'>مقادیر از فایل Excel اطلاعیه‌های کدال استخراج شده‌اند. قبل از استفاده سرمایه‌گذاری، واحد، دوره مالی، تلفیقی یا اصلی بودن گزارش و اصلاحیه‌ها باید کنترل شوند. شاخص‌های فاقد داده عمداً محاسبه نشده‌اند.</p></section>";
}
async function loadMarket(){
 $("#marketState").textContent="در حال دریافت فهرست بازار…";
 try{
  const res=await fetch("./market.json?v="+Date.now(),{cache:"no-store"});
  if(!res.ok)throw Error("market");
  const data=await res.json();
  if(!data||!Array.isArray(data.items))throw Error("market schema");
  sample=data.items.slice(0,100).map((x,i)=>({...x,rank:i+1,price:Number(x.price),change:Number(x.change)||0,valueText:x.valueText||"—"}));
  marketFetchedAt=data.fetchedAt||null;marketLoaded=true;
  $("#marketState").textContent="۱۰۰ سهم برتر بر اساس ارزش معاملات";
  render();
 }catch(e){$("#marketState").textContent="دریافت اطلاعات بازار ناموفق بود";$("#dataNote").textContent="فایل بازار در دسترس نیست یا ساختار آن معتبر نیست."}
}
async function loadFundamentals(){
 try{
  const res=await fetch("./fundamentals.json?v="+Date.now(),{cache:"no-store"});
  if(!res.ok)throw Error("fundamentals");
  const data=await res.json();
  fundamentalsByTicker=Object.fromEntries((data.items||[]).map(x=>[x.ticker,x]));
  $("#dataNote").textContent="اطلاعات بازار هر ۵ دقیقه و داده‌های کدال روزانه به‌روزرسانی می‌شوند. آخرین دریافت بازار: "+(marketFetchedAt?new Date(marketFetchedAt).toLocaleString("fa-IR"):"نامشخص")+" · آخرین دریافت کدال: "+(data.generatedAt||"نامشخص");
  render();
 }catch(e){$("#dataNote").textContent="اطلاعات بازار فعال است؛ داده کدال هنوز دریافت نشده یا اجرای روزانه آن انجام نشده است."}
}
function showDetail(ticker){
 const x=sample.find(v=>v.ticker===ticker);if(!x)return;
 $("#detailTitle").textContent=x.ticker+" · "+(x.name||x.ticker);
 $("#detailSector").textContent=(x.sector||"")+(x.type?" · "+x.type:"");
 $("#detailScore").textContent=calcFundamental(x).score===null?"—":fa(calcFundamental(x).score)+" از ۱۰۰";
 $("#detailAbout").textContent="قیمت پایانی: "+fa(x.price)+" · تغییر روزانه: "+fa(x.change)+"٪ · ارزش معاملات: "+(x.valueText||"نامشخص")+" · رتبه: "+fa(x.rank);
 $("#detailWhy").innerHTML="<li>اطلاعات بازار از فهرست سهام عادی دریافت شده است.</li><li>امتیاز بنیادی فقط در صورت وجود داده کافی و نسبت‌های قابل محاسبه نمایش داده می‌شود.</li>";
 $("#detailStrengths").innerHTML="";$("#detailRisks").innerHTML="";
 $("#detailMetrics").innerHTML="";
 $("#detailFundamentals").innerHTML=fundamentalHtml(x);
 $("#detailPanel").hidden=false;$("#detailPanel").scrollIntoView({behavior:"smooth",block:"start"});
}
window.showDetail=showDetail;
function render(){
 const rows=sample.filter(x=>(x.ticker+" "+(x.name||"")).includes(query));
 $("#symbolsBody").innerHTML=rows.map(x=>"<tr class='symbol-row' tabindex='0' role='button' data-ticker='"+esc(x.ticker)+"'><td class='rank'>"+fa(x.rank)+"</td><td><button type='button' class='detail-trigger' data-open='"+esc(x.ticker)+"'><span class='ticker'>"+esc(x.ticker)+"</span><br><small>"+esc(x.name||"")+"</small><span class='detail-hint'>تحلیل بنیادی ←</span></button></td><td>"+esc(x.valueText||"—")+"</td><td>"+fa(x.price)+"</td><td class='"+(x.change>=0?"positive":"negative")+"'>"+(x.change>0?"+":"")+fa(x.change)+"٪</td></tr>").join("")||"<tr><td colspan='5'>نمادی پیدا نشد.</td></tr>";
 $("#symbolCount").textContent=fa(sample.length);$("#bestScore").textContent=marketLoaded?"۱۰۰ سهم برتر":"—";
 $("#updatedAt").textContent=marketFetchedAt?new Date(marketFetchedAt).toLocaleTimeString("fa-IR",{hour:"2-digit",minute:"2-digit"}):"—";
}
$("#symbolsBody").addEventListener("click",e=>{const b=e.target.closest("[data-open]");const row=e.target.closest("[data-ticker]");if(b)showDetail(b.dataset.open);else if(row)showDetail(row.dataset.ticker)});
$("#symbolsBody").addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){const row=e.target.closest("[data-ticker]");if(row){e.preventDefault();showDetail(row.dataset.ticker)}}});
$("#searchInput").addEventListener("input",e=>{query=e.target.value.trim();render()});
$("#refreshBtn").addEventListener("click",()=>loadMarket());
$("#themeBtn").addEventListener("click",()=>document.body.classList.toggle("light"));
$("#closeDetail").addEventListener("click",()=>$("#detailPanel").hidden=true);
const fundamentalsSlot=document.createElement("div");fundamentalsSlot.id="detailFundamentals";$("#detailPanel").insertBefore(fundamentalsSlot,$("#detailPanel").querySelector(".note"));
render();loadMarket().then(loadFundamentals);
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
