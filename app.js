let sample=[];
let marketFetchedAt=null;
let fundamentalsByTicker={};
let selectedTicker=null;
const LOCAL_KEY="ist-codal-upload-v1";
try{fundamentalsByTicker={...fundamentalsByTicker,...JSON.parse(localStorage.getItem(LOCAL_KEY)||"{}")}}catch(e){}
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
 return "<section class='fundamental-card'><div class='fundamental-heading'><h3>تحلیل بنیادی بر پایه گزارش کدال</h3><div><span>امتیاز بنیادی اولیه</span><strong>"+scoreText+"</strong></div></div><p class='note'>پوشش داده: "+fa(f.known)+" از ۸ قلم اصلی · اجزای امتیاز: "+fa(f.coverage)+" شاخص</p><p>"+note+"</p><h4>اقلام استخراج‌شده از صورت مالی (واحد مطابق فایل کدال)</h4><div class='table-wrap'><table><thead><tr><th>شاخص</th><th>آخرین مقدار استخراج‌شده</th></tr></thead><tbody>"+rows+"</tbody></table></div><h4>نسبت‌های محاسبه‌شده</h4><div class='table-wrap'><table><tbody>"+ratioRows+"</tbody></table></div><h4>گزارش‌ها و اطلاعیه‌های کدال</h4>"+reports+"<p class='note'>مقادیر از فایل بارگذاری‌شده کدال استخراج شده‌اند. قبل از استفاده سرمایه‌گذاری، واحد، دوره مالی، تلفیقی یا اصلی بودن گزارش و اصلاحیه‌ها باید کنترل شوند. شاخص‌های فاقد داده عمداً محاسبه نشده‌اند.</p></section>";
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
 selectedTicker=ticker;
 const x=sample.find(v=>v.ticker===ticker);if(!x)return;
 $("#detailTitle").textContent=x.ticker+" · "+(x.name||x.ticker);
 $("#detailSector").textContent=(x.sector||"")+(x.type?" · "+x.type:"");
 $("#detailScore").textContent=calcFundamental(x).score===null?"—":fa(calcFundamental(x).score)+" از ۱۰۰";
 $("#detailAbout").textContent="قیمت پایانی: "+fa(x.price)+" · تغییر روزانه: "+fa(x.change)+"٪ · ارزش معاملات: "+(x.valueText||"نامشخص")+" · رتبه: "+fa(x.rank);
 $("#detailWhy").innerHTML="<li>اطلاعات بازار از فهرست سهام عادی دریافت شده است.</li><li>امتیاز بنیادی فقط در صورت وجود داده کافی و نسبت‌های قابل محاسبه نمایش داده می‌شود.</li>";
 $("#detailStrengths").innerHTML="";$("#detailRisks").innerHTML="";
 $("#detailMetrics").innerHTML="";
 $("#detailFundamentals").innerHTML=fundamentalHtml(x);
 $("#uploadStatus").textContent=fundamentalsByTicker[ticker]?.uploadedAt?"آخرین فایل بارگذاری‌شده: "+new Date(fundamentalsByTicker[ticker].uploadedAt).toLocaleString("fa-IR")+" · "+(fundamentalsByTicker[ticker].sourceFile||"گزارش محلی"):"فایلی برای این نماد بارگذاری نشده است.";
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

function normalizeDigits(s){return String(s).replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[٬،]/g,",").replace(/−/g,"-")}
const metricPatterns={
 current_assets:/جمع\\s*دارایی\\s*های\\s*جاری|دارایی\\s*های\\s*جاری/i,
 current_liabilities:/بدهی\\s*های\\s*جاری/i,
 revenue:/درآمد\s*(عملیاتی|های\s*عملیاتی)|فروش\s*داخلی|درآمد\s*ارائه\s*خدمات|درآمد\s*های\s*عملیاتی/i,
 cost:/بهای\s*تمام\s*شده|هزینه\s*های?\s*عملیاتی/i,
 gross_profit:/سود\s*ناخالص/i,operating_profit:/سود\s*عملیاتی/i,net_profit:/سود\s*(خالص|زیان\s*خالص)|سود\s*\(زیان\)\s*خالص/i,
 assets:/جمع\s*دارایی|مجموع\s*دارایی/i,current_assets:/جمع\s*دارایی\s*های\s*جاری|دارایی\s*های\s*جاری/i,
 liabilities:/جمع\s*بدهی|مجموع\s*بدهی/i,current_liabilities:/بدهی\s*های\s*جاری/i,
 equity:/حقوق\s*مالکانه|جمع\s*حقوق\s*صاحبان\s*سهام/i,operating_cashflow:/جریان\s*خالص\s*ورودی\s*\(خروجی\)\s*نقد|جریان\s*نقد\s*عملیاتی|خالص\s*وجه\s*نقد\s*حاصل\s*از\s*فعالیت\s*های\s*عملیاتی/i
};
function numericCells(row){
 const vals=[];
 for(const cell of row){if(cell===null||cell===undefined)continue;const s=normalizeDigits(String(cell)).trim();if(typeof cell==="number"&&Number.isFinite(cell)){vals.push(cell);continue}
  const cleaned=s.replace(/,/g,"").replace(/\s/g,"");if(/^-?\d+(?:\.\d+)?$/.test(cleaned)){const n=Number(cleaned);if(Number.isFinite(n))vals.push(n)}
 }
 return vals;
}
function extractMetrics(rows){
 const out={};const seen={};
 for(const row of rows){const cells=Array.isArray(row)?row:[row];const label=cells.map(x=>String(x??"")).join(" ");const nums=numericCells(cells);if(!nums.length)continue;
  for(const [key,re] of Object.entries(metricPatterns)){if(!seen[key]&&re.test(label)){out[key]={values:[nums[nums.length-1]]};seen[key]=true}}
 }
 return out;
}
function loadScript(src){return new Promise((resolve,reject)=>{const s=document.createElement("script");s.src=src;s.onload=resolve;s.onerror=()=>reject(Error("بارگذاری ابزار پردازش فایل ناموفق بود"));document.head.appendChild(s)})}
async function readUploadedFile(file){
 const ext=file.name.toLowerCase().split(".").pop();let rows=[];
 if(ext==="csv"){
  const raw=await file.text();rows=raw.split(/\r?\n/).filter(Boolean).map(line=>line.split(/[;,\t]/));
 }else if(ext==="xlsx"||ext==="xls"){
  if(!window.XLSX)await loadScript("https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js");
  const wb=XLSX.read(await file.arrayBuffer(),{type:"array"});for(const name of wb.SheetNames){rows.push(...XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,raw:true,defval:""}))}
 }else if(ext==="pdf"){
  if(!window.pdfjsLib)await loadScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js");
  pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
  for(let p=1;p<=pdf.numPages;p++){const page=await pdf.getPage(p);const content=await page.getTextContent();const lines={};for(const item of content.items){const y=Math.round(item.transform[5]);(lines[y]??=[]).push(item.str)}for(const y of Object.keys(lines).sort((a,b)=>Number(b)-Number(a)))rows.push([lines[y].join(" ")])}
 }else throw Error("فرمت فایل پشتیبانی نمی‌شود.");
 const metrics=extractMetrics(rows);
 return {metrics,rows:rows.length};
}
async function handleCodalUpload(file){
 if(!file||!selectedTicker)return;
 const status=$("#uploadStatus");status.textContent="در حال خواندن و استخراج اطلاعات از فایل…";
 try{
  const result=await readUploadedFile(file);const count=Object.keys(result.metrics).length;
  if(!count)throw Error("شاخص مالی قابل تشخیصی در فایل پیدا نشد. فایل Excel صورت مالی یا PDF متنی را امتحان کن.");
  const old=fundamentalsByTicker[selectedTicker]||{};
  fundamentalsByTicker[selectedTicker]={...old,metrics:{...(old.metrics||{}),...result.metrics},uploadedAt:new Date().toISOString(),sourceFile:file.name,extractionCount:count};
  localStorage.setItem(LOCAL_KEY,JSON.stringify(fundamentalsByTicker));
  $("#detailFundamentals").innerHTML=fundamentalHtml(sample.find(x=>x.ticker===selectedTicker));
  status.textContent=count+" قلم مالی از فایل «"+file.name+"» استخراج و روی همین دستگاه ذخیره شد. لطفاً مقادیر و واحدها را با گزارش اصلی تطبیق بده.";
  $("#detailScore").textContent=calcFundamental(sample.find(x=>x.ticker===selectedTicker)).score===null?"—":fa(calcFundamental(sample.find(x=>x.ticker===selectedTicker)).score)+" از ۱۰۰";
 }catch(err){status.textContent="پردازش انجام نشد: "+err.message}
}
$("#codalQuickBtn").addEventListener("click",()=>{const ticker=selectedTicker;const url=ticker?"https://www.codal.ir/ReportList.aspx?search&Symbol="+encodeURIComponent(ticker):"https://www.codal.ir/";window.location.href=url;});
$("#openCodalBtn").addEventListener("click",()=>{const ticker=selectedTicker||$("#detailTitle")?.textContent?.split("·")[0]?.trim();if(!ticker){$("#uploadStatus").textContent="اول یک نماد را از فهرست انتخاب کن.";return;}const url="https://www.codal.ir/ReportList.aspx?search&Symbol="+encodeURIComponent(ticker);$("#uploadStatus").textContent="در حال باز کردن جست‌وجوی کدال برای نماد "+ticker+"…";window.location.href=url;});
$("#codalFile").addEventListener("change",e=>{handleCodalUpload(e.target.files?.[0]);e.target.value=""});

render();loadMarket().then(loadFundamentals);
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
