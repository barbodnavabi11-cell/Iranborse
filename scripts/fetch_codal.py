import json, os, re, time, urllib.parse, urllib.request
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor, as_completed

API_KEY = os.environ["BRS_API_KEY"]
BASE = "https://api.brsapi.ir/Codal/v2/Announcement.php"
TICKERS_FILE = Path("market.json")
OUT = Path("fundamentals.json")

def fetch_json(url):
    req = urllib.request.Request(url, headers={"User-Agent":"IranSmartTrader/1.0","Accept":"application/json"})
    with urllib.request.urlopen(req, timeout=35) as r:
        return json.loads(r.read().decode("utf-8-sig"))

def records_from(obj):
    found=[]
    def walk(x):
        if isinstance(x, dict):
            keys={str(k).lower() for k in x}
            if keys.intersection({"title","link_excel","link_pdf","l18"}):
                found.append(x)
            for v in x.values(): walk(v)
        elif isinstance(x, list):
            for v in x: walk(v)
    walk(obj)
    seen=set(); out=[]
    for x in found:
        sig=(str(x.get("code") or x.get("title")),str(x.get("date_publish") or x.get("date_send")))
        if sig not in seen:
            seen.add(sig); out.append(x)
    return out

def persian_num(v):
    if v is None: return None
    s=str(v).translate(str.maketrans("۰۱۲۳۴۵۶۷۸۹٬٫", "0123456789,.")).strip()
    if not s or s in {"-","—","نا‌مشخص"}: return None
    s=s.replace(",","").replace("٬","").replace(" ","")
    neg=s.startswith("(") and s.endswith(")")
    s=s.strip("()")
    try:
        n=float(s)
        return -n if neg else n
    except Exception: return None

KEYS = {
 "revenue": ["درآمدهای عملیاتی","درآمد عملیاتی","فروش خالص","درآمد فروش","درآمدهای حاصل از فروش"],
 "cost": ["بهای تمام شده درآمدهای عملیاتی","بهای تمام شده فروش","بهای تمام‌شده"],
 "gross_profit": ["سود (زیان) ناخالص","سود ناخالص"],
 "operating_profit": ["سود (زیان) عملیاتی","سود عملیاتی"],
 "net_profit": ["سود (زیان) خالص","سود خالص"],
 "assets": ["جمع دارایی‌ها","جمع داراییها","جمع دارایی ها"],
 "current_assets": ["جمع دارایی‌های جاری","جمع داراییهای جاری","دارایی‌های جاری"],
 "liabilities": ["جمع بدهی‌ها","جمع بدهیها","جمع بدهی ها"],
 "current_liabilities": ["جمع بدهی‌های جاری","جمع بدهیهای جاری","بدهی‌های جاری"],
 "equity": ["جمع حقوق مالکانه","حقوق صاحبان سهام","جمع حقوق صاحبان سهام"],
 "operating_cashflow": ["خالص جریان‌های نقدی حاصل از فعالیت‌های عملیاتی","جریان نقد حاصل از فعالیت‌های عملیاتی","جریان نقد عملیاتی"],
}
def extract_excel(url):
    if not url or not str(url).startswith("http"): return {}
    try:
        req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0"})
        with urllib.request.urlopen(req,timeout=45) as r: data=r.read()
        if not data: return {}
        from openpyxl import load_workbook
        import io
        wb=load_workbook(io.BytesIO(data),read_only=True,data_only=True)
        extracted={}
        for ws in wb.worksheets:
            for row in ws.iter_rows(values_only=True):
                cells=[str(c).strip() if c is not None else "" for c in row]
                joined=" ".join(cells)
                if not joined.strip(): continue
                nums=[persian_num(c) for c in cells]
                nums=[n for n in nums if n is not None]
                if not nums: continue
                norm=joined.replace("\u200c"," ").replace("ي","ی").replace("ك","ک")
                for key, aliases in KEYS.items():
                    if key not in extracted and any(a.replace("\u200c"," ") in norm for a in aliases):
                        extracted[key]={"label":next((a for a in aliases if a.replace("\u200c"," ") in norm),key),"values":nums[:4],"sheet":ws.title}
        wb.close()
        return extracted
    except Exception as e:
        return {"_error":str(e)[:180]}

def one_symbol(item):
    ticker=item["ticker"]
    result={"ticker":ticker,"name":item.get("name",ticker),"reports":[],"metrics":{}}
    for category in (1,3):
        params={"key":API_KEY,"l18":ticker,"category":category,"page":1,"audited":"true","unaudited":"true","only_main_company":"true","only_subsidiaries":"false"}
        url=BASE+"?"+urllib.parse.urlencode(params)
        try:
            payload=fetch_json(url)
            recs=records_from(payload)
            recs.sort(key=lambda x:str(x.get("date_publish") or x.get("date_send") or x.get("date_title") or ""),reverse=True)
            for rec in recs[:(3 if category==1 else 2)]:
                report={k:rec.get(k) for k in ("title","date_title","date_send","date_publish","time_publish","link","link_pdf","link_excel","code","l18","l30")}
                report["category"]=category
                if category==1 and rec.get("link_excel"):
                    report["extracted"]=extract_excel(rec.get("link_excel"))
                    if not result["metrics"] and report["extracted"] and "_error" not in report["extracted"]:
                        result["metrics"]=report["extracted"]
                result["reports"].append(report)
        except Exception as e:
            result.setdefault("errors",[]).append("category %s: %s"%(category,str(e)[:160]))
        time.sleep(0.12)
    return result

market=json.loads(TICKERS_FILE.read_text(encoding="utf-8"))
items=market.get("items",[]) if isinstance(market,dict) else market
items=items[:100]
results=[]
with ThreadPoolExecutor(max_workers=3) as pool:
    futures=[pool.submit(one_symbol,x) for x in items]
    for f in as_completed(futures):
        try: results.append(f.result())
        except Exception as e: print("symbol failure",str(e)[:200])
results.sort(key=lambda x: next((i for i,v in enumerate(items) if v["ticker"]==x["ticker"]),999))
OUT.write_text(json.dumps({"generatedAt":time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),"source":"BrsApi Codal","count":len(results),"items":results},ensure_ascii=False),encoding="utf-8")
print("Codal data saved:",len(results),"symbols")
print("Reports:",sum(len(x.get("reports",[])) for x in results),"financial rows:",sum(bool(x.get("metrics")) for x in results))
