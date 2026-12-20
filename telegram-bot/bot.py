import logging
import os
import re
import statistics
from dataclasses import dataclass
from typing import Optional

import requests
from dotenv import load_dotenv
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup
from telegram.ext import Application, CommandHandler, MessageHandler, CallbackQueryHandler, ContextTypes, filters

load_dotenv()
TOKEN = os.getenv("BOT_TOKEN")
TSETMC_BASE = "https://cdn.tsetmc.com/api"
TIMEOUT = 15
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("iran-stock-bot")

HELP = """📊 راهنمای تحلیل سهم

۱) تحلیل خودکار:
فقط نماد را بفرست؛ مثلاً: فولاد

۲) تحلیل ترکیبی:
نماد: فولاد
قیمت: 3500
EPS: 500
PE: 7
ROE: 25
رشد درآمد: 30
رشد سود: 40
نسبت بدهی: 45
RSI: 55
حمایت: 3300
مقاومت: 3800

درصدها را بدون علامت % وارد کن.
قیمت و حمایت و مقاومت باید هم‌واحد باشند.
اطلاعات بنیادی را همراه با دوره گزارش در نظر بگیر.
"""

ALIASES = {
    "نماد": "symbol", "قیمت": "price", "eps": "eps", "pe": "pe",
    "p/e": "pe", "roe": "roe", "رشد درآمد": "revenue_growth",
    "رشد سود": "profit_growth", "نسبت بدهی": "debt",
    "rsi": "rsi", "حمایت": "support", "مقاومت": "resistance",
}

def norm(value: str) -> str:
    return value.translate(str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")).replace("ي", "ی").replace("ك", "ک").strip()

def parse_message(text: str) -> dict:
    data = {}
    for line in norm(text).splitlines():
        if ":" not in line and "：" not in line:
            continue
        key, value = re.split(r"[:：]", line, maxsplit=1)
        key = key.strip().lower()
        key = ALIASES.get(key)
        if not key:
            continue
        value = value.strip().replace(",", "").replace("٬", "")
        if key == "symbol":
            data[key] = value
        else:
            try:
                data[key] = float(value)
            except ValueError:
                pass
    if "symbol" not in data and len(norm(text).splitlines()) == 1:
        candidate = norm(text).strip()
        if re.fullmatch(r"[\wآ-ی]{2,20}", candidate):
            data["symbol"] = candidate
    return data

def http_json(url: str):
    response = requests.get(url, timeout=TIMEOUT, headers={"User-Agent": "Mozilla/5.0"})
    response.raise_for_status()
    return response.json()

def get_num(obj: dict, *keys) -> Optional[float]:
    for key in keys:
        try:
            val = float(obj.get(key))
            if val > 0:
                return val
        except (TypeError, ValueError):
            continue
    return None

def fetch_market(symbol: str) -> dict:
    search = http_json(f"{TSETMC_BASE}/Instrument/GetInstrumentSearch/{requests.utils.quote(symbol)}")
    candidates = search.get("instrumentSearch", []) if isinstance(search, dict) else []
    if not candidates:
        raise ValueError("نماد در جست‌وجوی TSETMC پیدا نشد.")
    normalized = lambda x: norm(str(x))
    exact = [x for x in candidates if normalized(x.get("lVal18AFC", "")) == normalized(symbol)]
    if len(exact) == 1:
        instrument = exact[0]
    elif len(candidates) == 1:
        instrument = candidates[0]
    else:
        names = [str(x.get("lVal18AFC", "?")) for x in candidates[:8]]
        raise ValueError("چند نماد مشابه پیدا شد: " + "، ".join(names) + "؛ نماد دقیق را وارد کن.")

    code = instrument.get("insCode")
    if not code:
        raise ValueError("کد معاملاتی نماد از منبع داده دریافت نشد.")

    raw = http_json(f"{TSETMC_BASE}/ClosingPrice/GetClosingPriceDailyList/{code}/60")
    items = raw.get("closingPriceDaily", []) if isinstance(raw, dict) else []
    rows = []
    for item in items:
        close = get_num(item, "pClosing", "pDrCotVal")
        if close:
            rows.append({
                "close": close,
                "low": get_num(item, "priceMin") or close,
                "high": get_num(item, "priceMax") or close,
            })
    if not rows:
        raise ValueError("تاریخچه قیمت از TSETMC دریافت نشد.")
    rows.reverse()
    return {"symbol": instrument.get("lVal18AFC", symbol), "price": rows[-1]["close"], "history": rows}

def rsi(closes, period=14):
    if len(closes) <= period:
        return None
    changes = [closes[i] - closes[i-1] for i in range(1, len(closes))]
    gains = [max(x, 0) for x in changes[-period:]]
    losses = [max(-x, 0) for x in changes[-period:]]
    avg_gain, avg_loss = sum(gains)/period, sum(losses)/period
    if avg_loss == 0:
        return 100.0 if avg_gain else 50.0
    return 100 - 100 / (1 + avg_gain / avg_loss)

def fmt(value):
    return f"{value:,.0f}" if value is not None else "نامشخص"

def analyze(symbol: str, manual: dict, market: Optional[dict]) -> str:
    history = market.get("history", []) if market else []
    closes = [x["close"] for x in history]
    lows = [x["low"] for x in history]
    highs = [x["high"] for x in history]
    price = manual.get("price") or (market.get("price") if market else None)
    if not price:
        return "برای تحلیل دستی، قیمت سهم را هم وارد کن."

    good, bad, missing = [], [], []
    score, available = 50, 0

    def judge(key, positive, negative, positive_text, negative_text, points=8):
        nonlocal score, available
        value = manual.get(key)
        if value is None:
            missing.append(key)
            return
        available += 1
        if positive(value):
            score += points
            good.append(positive_text)
        elif negative(value):
            score -= points
            bad.append(negative_text)

    judge("pe", lambda x: 0 < x <= 8, lambda x: x <= 0 or x > 20,
          "P/E پایین‌تر (نیازمند مقایسه با صنعت)", "P/E بالا یا نامعتبر", 10)
    judge("roe", lambda x: x >= 20, lambda x: x < 8,
          "ROE مناسب", "ROE ضعیف", 8)
    judge("revenue_growth", lambda x: x >= 20, lambda x: x < 0,
          "رشد درآمد مناسب", "کاهش درآمد", 8)
    judge("profit_growth", lambda x: x >= 20, lambda x: x < 0,
          "رشد سود مناسب", "کاهش سود", 8)
    judge("debt", lambda x: x < 40, lambda x: x > 70,
          "نسبت بدهی پایین‌تر", "نسبت بدهی بالا", 7)

    current_rsi = manual.get("rsi") or rsi(closes)
    if current_rsi is not None:
        available += 1
        if 40 <= current_rsi <= 65:
            score += 7
            good.append("RSI در محدوده میانی")
        elif current_rsi > 75:
            score -= 9
            bad.append("RSI بالا و احتمال فشار فروش پس از رشد")
        elif current_rsi < 25:
            bad.append("RSI بسیار پایین؛ احتمال تداوم فشار فروش یا برگشت نیازمند تأیید")
    else:
        missing.append("RSI")

    if len(closes) >= 20:
        short_avg = statistics.mean(closes[-5:])
        long_avg = statistics.mean(closes[-20:])
        available += 1
        if short_avg > long_avg:
            score += 7
            good.append("میانگین ۵ روزه بالاتر از میانگین ۲۰ روزه")
        else:
            score -= 5
            bad.append("میانگین ۵ روزه پایین‌تر از میانگین ۲۰ روزه")
    else:
        missing.append("تاریخچه کافی برای روند")

    support = manual.get("support")
    resistance = manual.get("resistance")
    if support is None and lows:
        support = min(lows[-20:])
    if resistance is None and highs:
        resistance = max(highs[-20:])

    score = max(0, min(100, score))
    verdict = "🟢 امتیاز نسبتاً مثبت؛ بررسی بیشتر" if score >= 75 else (
        "🟡 شرایط مختلط؛ نیازمند بررسی بیشتر" if score >= 55 else "🔴 ریسک/ضعف بیشتر؛ احتیاط"
    )

    # محدوده‌ها صرفاً سناریوی مکانیکی مبتنی بر قیمت و حمایت‌اند، نه سیگنال.
    if support and 0 < support < price:
        entry_low = max(support, price * 0.98)
        entry_high = min(price * 1.005, support * 1.03)
        if entry_high <= entry_low:
            entry_low, entry_high = price * 0.99, price * 1.01
    else:
        entry_low, entry_high = price * 0.99, price * 1.01
    entry_mid = (entry_low + entry_high) / 2
    stop = (support * 0.97) if support and support < entry_mid else entry_low * 0.97
    risk = max(0, entry_mid - stop)
    target1 = entry_mid + 1.5 * risk if risk else None
    target2 = entry_mid + 2.5 * risk if risk else None
    if resistance and target1 and resistance > entry_mid:
        target1 = min(target1, resistance)
        if target2:
            target2 = max(target1, min(target2, resistance * 1.02))

    strengths = "\n".join("• " + x for x in good) or "• داده مثبت کافی ثبت نشده"
    weaknesses = "\n".join("• " + x for x in bad) or "• ضعف مشخصی از داده‌های موجود استخراج نشد"
    missing_text = "، ".join(missing) if missing else "مورد مهمی ثبت نشده"

    return f"""📊 گزارش نماد {symbol}

💰 قیمت مبنا: {fmt(price)}
⭐ امتیاز ساده: {score}/100
{verdict}

✅ نقاط قوت
{strengths}

⚠️ نقاط ضعف
{weaknesses}

📍 سناریوی سطوح قیمتی (نه سیگنال)
محدوده ورود احتمالی: {fmt(entry_low)} تا {fmt(entry_high)}
حد ضرر محاسباتی: {fmt(stop)}
هدف اول: {fmt(target1)}
هدف دوم: {fmt(target2)}
حمایت تخمینی: {fmt(support)}
مقاومت تخمینی: {fmt(resistance)}
RSI: {f"{current_rsi:.1f}" if current_rsi is not None else "ناموجود"}

🧾 داده‌های ناقص: {missing_text}
منبع قیمت: {"TSETMC + ورودی دستی" if market else "ورودی دستی"}
اطلاعات بنیادی: ورودی دستی کاربر

⚠️ این امتیاز یک غربال‌گر ساده است، نه مدل ارزش‌گذاری.
سطوح تکنیکال از تاریخچه محدود محاسبه می‌شوند و ممکن است تعدیل‌نشده باشند.
قبل از معامله، داده‌ها و شرایط بازار را مستقلاً بررسی کن.
"""

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    keyboard = [[InlineKeyboardButton("🔍 تحلیل نماد", callback_data="analyze"),
                 InlineKeyboardButton("📖 راهنما", callback_data="help")]]
    await update.message.reply_text(
        "سلام! به دستیار تحلیل بورس ایران خوش آمدی.\n\nنماد را تنها بفرست یا اطلاعات را دستی همراه نماد وارد کن.",
        reply_markup=InlineKeyboardMarkup(keyboard)
    )

async def help_cmd(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await update.message.reply_text(HELP)

async def buttons(update: Update, context: ContextTypes.DEFAULT_TYPE):
    q = update.callback_query
    await q.answer()
    await q.message.reply_text(HELP if q.data == "help" else "نماد را بفرست؛ مثلاً فولاد")

async def handle(update: Update, context: ContextTypes.DEFAULT_TYPE):
    data = parse_message(update.message.text or "")
    symbol = data.get("symbol")
    if not symbol:
        await update.message.reply_text(HELP)
        return
    await update.message.reply_text(f"⏳ در حال بررسی {symbol} ...")
    market = None
    error = None
    try:
        market = fetch_market(symbol)
    except Exception as exc:
        error = str(exc)
        log.warning("Market fetch failed for %s: %s", symbol, exc)

    if market is None and "price" not in data:
        await update.message.reply_text(
            "دریافت خودکار اطلاعات ناموفق بود و قیمت دستی هم وارد نشده است.\n"
            f"علت: {error or 'نامشخص'}\n\n"
            "قیمت را در قالب «قیمت: 3500» وارد کن یا بعداً دوباره تلاش کن."
        )
        return
    report = analyze(symbol, data, market)
    if error:
        report += "\n\n⚠️ دریافت خودکار ناموفق بود؛ این گزارش بر پایه اطلاعات دستی است."
    await update.message.reply_text(report)

def main():
    if not TOKEN:
        raise RuntimeError("BOT_TOKEN در فایل .env تنظیم نشده است.")
    app = Application.builder().token(TOKEN).build()
    app.add_handler(CommandHandler("start", start))
    app.add_handler(CommandHandler("help", help_cmd))
    app.add_handler(CallbackQueryHandler(buttons))
    app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, handle))
    log.info("Iran Stock Telegram bot started")
    app.run_polling()

if __name__ == "__main__":
    main()
