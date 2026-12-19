let sample=[
{ticker:"فملی",name:"ملی صنایع مس ایران",price:"۸٬۴۵۰",change:1.8,score:82,sector:"فلزات اساسی · مس",about:"شرکت فعال در زنجیره استخراج، تولید و فروش محصولات مسی. درآمد چنین شرکتی معمولاً از نرخ‌های جهانی مس، نرخ ارز و مقدار تولید اثر می‌گیرد.",why:["امتیاز نمونه در محدوده بالا قرار دارد.","در مدل آموزشی، روند قیمت و قدرت نسبی سهم وزن مثبت گرفته‌اند.","برای شرکت‌های صادرات‌محور، نرخ جهانی کالا و نرخ ارز از متغیرهای مهم بررسی هستند."],strengths:["حساسیت مثبت احتمالی به رشد قیمت جهانی مس","اهمیت ظرفیت تولید و فروش صادراتی"],risks:["نوسان قیمت جهانی مس و نرخ ارز","هزینه انرژی، تولید و ریسک‌های مقرراتی"],metrics:[["امتیاز روند", "۲۶ از ۳۰"],["قدرت نسبی", "۲۲ از ۲۵"],["ریسک و نوسان", "۱۷ از ۲۰"],["عامل بنیادی", "۱۷ از ۲۵"]]},
{ticker:"فولاد",name:"فولاد مبارکه",price:"۵٬۲۱۰",change:0.7,score:76,sector:"فلزات اساسی · فولاد",about:"تولیدکننده محصولات فولادی؛ عملکرد آن به مقدار تولید و فروش، نرخ فروش داخلی و صادراتی، بهای مواد اولیه و انرژی وابسته است.",why:["امتیاز نمونه در بازه نسبتاً قوی است.","در مدل نمایشی، روند و قدرت نسبی سهم سهم بیشتری در امتیاز گرفته‌اند.","برای ارزیابی واقعی باید گزارش تولید و فروش و حاشیه سود بررسی شود."],strengths:["مقیاس تولید و تنوع محصولات","امکان اثرپذیری از نرخ‌های جهانی فولاد"],risks:["محدودیت انرژی و مواد اولیه","نوسان تقاضا و قیمت‌های جهانی"],metrics:[["امتیاز روند","۲۴ از ۳۰"],["قدرت نسبی","۲۰ از ۲۵"],["ریسک و نوسان","۱۶ از ۲۰"],["عامل بنیادی","۱۶ از ۲۵"]]},
{ticker:"شپنا",name:"پالایش نفت اصفهان",price:"۳٬۹۸۰",change:-0.9,score:61,sector:"فرآورده‌های نفتی · پالایش",about:"شرکت پالایشی که سودآوری آن به ترکیب خوراک و فرآورده‌ها، کرک‌اسپرد، نرخ تسعیر و فرمول‌های قیمت‌گذاری وابسته است.",why:["امتیاز نمونه در محدوده میانه است.","در داده نمایشی، افت روزانه باعث کاهش برداشت کوتاه‌مدت می‌شود؛ به‌تنهایی مبنای تصمیم نیست.","برای توضیح بنیادی باید صورت‌های مالی و نرخ‌های فرآورده بررسی شوند."],strengths:["تنوع فرآورده‌های پالایشی","اهمیت مقیاس عملیاتی"],risks:["تغییر مقررات و فرمول‌های نرخ‌گذاری","نوسان حاشیه پالایش و موجودی‌ها"],metrics:[["امتیاز روند","۱۸ از ۳۰"],["قدرت نسبی","۱۵ از ۲۵"],["ریسک و نوسان","۱۴ از ۲۰"],["عامل بنیادی","۱۴ از ۲۵"]]},
{ticker:"وبملت",name:"بانک ملت",price:"۲٬۷۴۰",change:1.2,score:73,sector:"بانک‌ها · خدمات مالی",about:"بانک تجاری؛ بررسی عملکرد آن به کیفیت دارایی‌ها، درآمد مشاع و غیرمشاع، هزینه پول، کفایت سرمایه و مطالبات غیرجاری نیاز دارد.",why:["امتیاز نمونه در محدوده نسبتاً قوی است.","در مدل نمایشی، روند و قدرت نسبی وضعیت بهتری نشان می‌دهند.","برای قضاوت بنیادی، کیفیت تسهیلات و ترکیب درآمدها ضروری است."],strengths:["تنوع خدمات بانکی و درآمدی","قابلیت تحلیل با صورت‌های مالی و نسبت‌های بانکی"],risks:["مطالبات غیرجاری و ریسک اعتباری","تغییر نرخ سود و مقررات بانکی"],metrics:[["امتیاز روند","۲۳ از ۳۰"],["قدرت نسبی","۱۹ از ۲۵"],["ریسک و نوسان","۱۵ از ۲۰"],["عامل بنیادی","۱۶ از ۲۵"]]},
{ticker:"خودرو",name:"ایران خودرو",price:"۳٬۱۵۰",change:-1.4,score:48,sector:"خودرو و قطعات · خودروسازی",about:"خودروساز بزرگ داخلی؛ تحلیل آن به تیراژ و ترکیب تولید، قیمت‌گذاری، بهای تمام‌شده، زیان انباشته و وضعیت نقدینگی وابسته است.",why:["امتیاز نمونه پایین‌تر از سایر نمادهای این فهرست است.","در مدل نمایشی، روند ضعیف‌تر و ریسک بالاتر امتیاز را محدود کرده‌اند.","این امتیاز به معنی توصیه فروش نیست و داده واقعی شرکت را منعکس نمی‌کند."],strengths:["برخورداری از شبکه تولید و بازار داخلی گسترده"],risks:["ریسک قیمت‌گذاری و ساختار هزینه","بدهی، نقدینگی و زیان انباشته"],metrics:[["امتیاز روند","۱۲ از ۳۰"],["قدرت نسبی","۱۱ از ۲۵"],["ریسک و نوسان","۱۰ از ۲۰"],["عامل بنیادی","۱۵ از ۲۵"]]}
];
let marketLoaded=false;
const $=s=>document.querySelector(s);let query="";
async function loadMarket(){
 $("#marketState").textContent="در حال دریافت فهرست کامل بازار…";
 try {
  const urls=["https://raw.githubusercontent.com/alitamizi/tse-data/main/data/all.md","https://cdn.jsdelivr.net/gh/alitamizi/tse-data@main/data/all.md"];
  let md="", lastError=null;
  for(const url of urls){
   try {
    const response=await fetch(url,{cache:"no-store"});
    if(!response.ok) throw new Error("HTTP "+response.status);
    md=await response.text();
    if(md.includes("| نماد |") && md.includes("| قیمت پایانی |")) break;
    md="";
    throw new Error("ساختار منبع نامعتبر است");
   } catch(e){lastError=e;}
  }
  if(!md) throw lastError||new Error("source unavailable");
  const parsed=[];
  for(const line of md.split(/\r?\n/)){
   if(!/^\s*\|\s*\[[^\]]+\]\(/.test(line)) continue;
   const c=line.split("|").map(v=>v.trim());
   const m=(c[1].match(/^\[([^\]]+)\]/)||[])[1];
   const priceText=(c[4]||"").replace(/,/g,"").trim();
   const price=Number(priceText);
   const change=Number((c[5]||"").replace(/,/g,"").trim());
   if(!m||!c[2]||!Number.isFinite(price)) continue;
   parsed.push({ticker:m,name:m,price:price.toLocaleString("fa-IR"),change:Number.isFinite(change)?change:0,score:null,sector:c[3],type:c[2]});
  }
  if(parsed.length<50) throw new Error("تعداد نمادهای دریافت‌شده غیرعادی است: "+parsed.length);
  sample=parsed; marketLoaded=true;
  $("#marketState").textContent="فهرست کامل بازار دریافت شد · "+parsed.length.toLocaleString("fa-IR")+" نماد";
  $("#dataNote").textContent="فهرست نمادها و قیمت پایانی از منبع داده بازار دریافت شده است. این داده ممکن است با تابلو لحظه‌ای اختلاف داشته باشد؛ امتیاز تحلیلی هنوز محاسبه نمی‌شود.";
  render();
 } catch(e) {
  marketLoaded=false;
  $("#marketState").textContent="دریافت فهرست بازار ناموفق بود";
  $("#dataNote").textContent="منبع فهرست نمادها در دسترس نیست یا داده ناقص است. اتصال اینترنت را بررسی کن و دوباره «بروزرسانی» را بزن.";
 }
}
function showDetail(ticker){
 const x=sample.find(v=>v.ticker===ticker); if(!x)return;
 $("#detailTitle").textContent=x.ticker+" · "+x.name;
 $("#detailSector").textContent=(x.sector||"")+(x.type?" · "+x.type:"");
 if(x.about){
  $("#detailScore").textContent=x.score.toLocaleString("fa-IR")+" از ۱۰۰";
  $("#detailAbout").textContent=x.about;
  $("#detailWhy").innerHTML=x.why.map(t=>"<li>"+t+"</li>").join("");
  $("#detailStrengths").innerHTML=x.strengths.map(t=>"<li>"+t+"</li>").join("");
  $("#detailRisks").innerHTML=x.risks.map(t=>"<li>"+t+"</li>").join("");
  $("#detailMetrics").innerHTML=x.metrics.map(m=>"<div class='metric'><span>"+m[0]+"</span><b>"+m[1]+"</b></div>").join("");
 } else {
  $("#detailScore").textContent="امتیاز تحلیلی موجود نیست";
  $("#detailAbout").textContent="این نماد از فهرست بازار دریافت شده؛ تحلیل بنیادی و امتیاز اختصاصی آن هنوز در برنامه محاسبه نمی‌شود.";
  $("#detailWhy").innerHTML="<li>قیمت پایانی: "+x.price+"</li><li>تغییر پایانی: "+x.change.toLocaleString("fa-IR")+"٪</li>";
  $("#detailStrengths").innerHTML=""; $("#detailRisks").innerHTML=""; $("#detailMetrics").innerHTML="";
 }
 $("#detailPanel").hidden=false; $("#detailPanel").scrollIntoView({behavior:"smooth",block:"start"});
}
window.showDetail=showDetail;
function render(){const rows=sample.filter(x=>(x.ticker+" "+x.name).includes(query));$("#symbolsBody").innerHTML=rows.map(x=>`<tr class="symbol-row" tabindex="0" role="button" data-ticker="${x.ticker}" onclick="window.showDetail(this.dataset.ticker)" aria-label="جزئیات ${x.ticker}"><td><button type="button" class="detail-trigger" onclick="window.showDetail('${x.ticker}')" aria-label="نمایش جزئیات ${x.ticker}"><span class="ticker">${x.ticker}</span><br><small>${x.name}</small><span class="detail-hint">مشاهده جزئیات ←</span></button></td><td>${x.price}</td><td class="${x.change>=0?"positive":"negative"}">${x.change>0?"+":""}${x.change.toLocaleString("fa-IR")}٪</td><td>${x.type||"نمونه"}</td><td>${marketLoaded?"دریافت‌شده":"نمونه"}</td></tr>`).join("")||'<tr><td colspan="5">نمادی پیدا نشد.</td></tr>';$("#symbolCount").textContent=sample.length.toLocaleString("fa-IR");$("#bestScore").textContent=(marketLoaded?"دریافت شد":"—");$("#updatedAt").textContent=new Date().toLocaleTimeString("fa-IR",{hour:"2-digit",minute:"2-digit"});}
$("#symbolsBody").addEventListener("click",e=>{const row=e.target.closest("[data-ticker]");if(row)showDetail(row.dataset.ticker)});$("#symbolsBody").addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){const row=e.target.closest("[data-ticker]");if(row){e.preventDefault();showDetail(row.dataset.ticker)}}});
$("#searchInput").addEventListener("input",e=>{query=e.target.value.trim();render()});$("#refreshBtn").addEventListener("click",()=>loadMarket());$("#themeBtn").addEventListener("click",()=>document.body.classList.toggle("light"));$("#closeDetail").addEventListener("click",()=>$("#detailPanel").hidden=true);render();loadMarket();if("serviceWorker"in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}