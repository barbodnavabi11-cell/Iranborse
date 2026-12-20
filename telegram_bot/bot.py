import logging
import os
import re
from typing import Any

import requests
from dotenv import load_dotenv
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup
from telegram.ext import Application, CommandHandler, MessageHandler, CallbackQueryHandler, ContextTypes, filters

load_dotenv()
TOKEN = os.getenv("BOT_TOKEN")
TSETMC_BASE = "https://cdn.tsetmc.com/api"
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("iran-stock-bot")
http = requests.Session()
http.headers.update({"User-Agent": "Mozilla/5.0", "Accept": "application/json"})


def fa_to_en(value: str) -> str:
    return value.translate(str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")).replace("٫", ".")


def number(value: Any) -> float | None:
    if value is None:
        return None
    try:
        cleaned = str(value).replace(",", "").replace("٬", "").strip()
        return float(cleaned)
    except (TypeError, ValueError):
        return None


def parse_input(text: str) -> tuple[str | None, dict[str, float]]:
    aliases = {
        "قیمت": "price", "eps": "eps", "pe": "pe", "p/e": "pe",
        "roe": "roe", "رشد درآمد": "revenue_growth",
        "رشد سود": "profit_growth", "نسبت بدهی": "debt",
        "rsi": "rsi", "حمایت": "support", "مقاومت": "resistance",
        "حجم": "volume_ratio"
    }
    symbol = None
    manual: dict[str, float] = {}
    for raw_line in fa_to_en(text).splitlines():
        line = raw_line.strip()
        if not line:
            continue
        if ":" in line or "：" in line:
            key, val = re.split(r"[:：]", line, maxsplit=1)
            key = key.strip().lower()
            val = val.strip()
            if key == "نماد":
                symbol = val
            elif key in aliases:
                parsed = number(val)
                if parsed is not None:
                    manual[aliases[key]] = parsed
        elif symbol is None and len(line.split()) == 1:
            symbol = line
    return symbol, manual


def get_json(path: str) -> dict:
    response = http.get(f"{TSETMC_BASE}/{path}", timeout=15)
    response.raise_for_status()
    payload = response.json()
    if not isinstance(payload, dict):
        raise ValueError("ساختار پاسخ منبع داده قابل تشخیص نیست.")
    return payload


def fetch_stock(symbol: str) -> dict:
    from urllib.parse import quote
    payload = get_json(f"Instrument/GetInstrumentSearch/{quote(symbol)}")
    matches = payload.get("instrumentSearch") or []
    exact = [x for x in matches if str(x.get("lVal18AFC", "")).strip() == symbol.strip()]
    candidates = exact or matches
    if not candidates:
        raise ValueError("نماد در جست‌وجوی TSETMC پیدا نشد.")
    if len(candidates) > 1:
        names = [str(x.get("lVal18AFC", "?")) for x in candidates[:8]]
        raise ValueError("چند نتیجه پیدا شد: " + "، ".join(names) + "؛ نماد دقیق را وارد کنید.")
    instrument = candidates[0]
    code = instrument.get("insCode")
    if not code:
        raise ValueError("کد معاملاتی نماد در پاسخ منبع داده موجود نیست.")
    history_payload = get_json(f"ClosingPrice/GetClosingPriceDailyList/{code}/90")
    raw_rows = history_payload.get("closingPriceDaily") or []
    rows = []
    for row in raw_rows:
        close = number(row.get("pClosing")) or number(row.get("pDrCotVal"))
        low = number(row.get("priceMin")) or close
        high = number(row.get("priceMax")) or close
        if close and close > 0:
            rows.append({"date": str(row.get("dEven", "")), "close": close, "low": low, "high": high})
    if not rows:
        raise ValueError("تاریخچه قیمت برای این نماد دریافت نشد.")
    # TSETMC معمولاً تاریخ را به شکل عدد YYYYMMDD می‌دهد؛ مرتب‌سازی زمانی، نه قیمتی.\n    if all(item["date"].isdigit() for item in rows):\n        rows.sort(key=lambda item: item["date"])\n    return {"symbol": instrument.get("lVal18AFC", symbol), "price": rows[-1]["close"], "history": rows}


def rsi(closes: list[float], period: int = 14) -> float | None:
    if len(closes) <= period:
        return None
    changes = [closes[i] - closes[i - 1] for i in range(1, len(closes))]
    recent = changes[-period:]
    gains = sum(max(x, 0) for x in recent) / period
    losses = sum(max(-x, 0) for x in recent) / period
    if losses == 0:
        return 100.0 if gains else 50.0
    return 100 - 100 / (1 + gains / losses)


def analyze(stock: dict, manual: dict) -> str:
    rows = stock.get("history", [])
    closes = [x["close"] for x in rows]
    lows = [x["low"] for x in rows]
    highs = [x["high"] for x in rows]
    price = manual.get("price", stock.get("price"))
    current_rsi = manual.get("rsi") if "rsi" in manual else rsi(closes)
    support = manual.get("support", min(lows[-20:]) if lows else None)
    resistance = manual.get("resistance", max(highs[-20:]) if highs else None)

    score, positives, negatives, available = 50, [], [], 0
    rules = [
        ("pe", lambda x: 0 < x <= 8, lambda x: x <= 0 or x > 20, 10, "P/E پایین‌تر", "P/E بالا یا نامعتبر"),
        ("roe", lambda x: x >= 20, lambda x: x < 8, 8, "ROE مناسب", "ROE ضعیف"),
        ("revenue_growth", lambda x: x >= 20, lambda x: x < 0, 8, "رشد درآمد مناسب", "کاهش درآمد"),
        ("profit_growth", lambda x: x >= 20, lambda x: x < 0, 8, "رشد سود مناسب", "کاهش سود"),
        ("debt", lambda x: x < 40, lambda x: x > 70, 7, "نسبت بدهی پایین", "نسبت بدهی بالا"),
    ]
    for key, good, bad, points, good_text, bad_text in rules:
        if key not in manual:
            continue
        available += 1
        value = manual[key]
        if good(value):
            score += points
            positives.append(good_text)
        elif bad(value):
            score -= points
            negatives.append(bad_text)

    if current_rsi is not None:
        available += 1
        if 40 <= current_rsi <= 65:
            score += 7
            positives.append("RSI در محدوده میانه")
        elif current_rsi > 75:
            score -= 10
            negatives.append("RSI بالا و احتمال فشار خرید بیش از حد")
        elif current_rsi < 25:
            negatives.append("RSI بسیار پایین؛ احتمال تداوم فشار فروش")
    if len(closes) >= 10:
        available += 1
        if sum(closes[-5:]) / 5 > sum(closes[-10:]) / 10:
            score += 7
            positives.append("میانگین ۵ روزه بالاتر از میانگین ۱۰ روزه")
        else:
            score -= 5
            negatives.append("میانگین کوتاه‌مدت ضعیف‌تر از میانگین ۱۰ روزه")
    score = max(0, min(100, score))

    entry_low = entry_high = stop = target1 = target2 = None
    if price and price > 0:
        entry_low = max(support, price * 0.98) if support and support < price else price * 0.99
        entry_high = min(price * 1.005, support * 1.03) if support and support < price else price * 1.01
        if entry_high <= entry_low:
            entry_low, entry_high = price * .99, price * 1.01
        entry = (entry_low + entry_high) / 2
        stop = (support * .97) if support and support < entry else entry_low * .97
        risk = max(entry - stop, 0)
        if risk:
            target1, target2 = entry + 1.5 * risk, entry + 2.5 * risk
            if resistance and resistance > entry:
                target1 = min(target1, resistance)
                target2 = max(target1, min(target2, resistance * 1.02))

    def fmt(x):
        return f"{x:,.0f}" if x is not None else "نامشخص"

    verdict = "🟢 امتیاز نسبتاً مثبت؛ بررسی بیشتر لازم است" if score >= 75 else ("🟡 وضعیت میانه؛ احتیاط و بررسی بیشتر" if score >= 55 else "🔴 امتیاز پایین؛ ریسک قابل توجه")
    confidence = "کم" if available < 3 else ("متوسط" if available < 6 else "نسبتاً خوب")
    return f"""📊 گزارش نماد {stock['symbol']}
💵 قیمت مبنا: {fmt(price)}
⭐ امتیاز غربالگری: {score}/100
🔎 کفایت داده: {confidence}
{verdict}

✅ نکات مثبت:
{chr(10).join('• ' + x for x in positives) or '• داده مثبت کافی ثبت نشده'}

⚠️ نکات منفی:
{chr(10).join('• ' + x for x in negatives) or '• داده منفی مشخصی ثبت نشده'}

📍 سطوح صرفاً محاسباتی:
محدوده ورود احتمالی: {fmt(entry_low)} تا {fmt(entry_high)}
حد ضرر: {fmt(stop)}
هدف اول: {fmt(target1)}
هدف دوم: {fmt(target2)}
حمایت تاریخی: {fmt(support)}
مقاومت تاریخی: {fmt(resistance)}
RSI: {f'{current_rsi:.1f}' if current_rsi is not None else 'ناموجود'}

منبع قیمت/تاریخچه: TSETMC (در صورت موفقیت دریافت)
اطلاعات بنیادی: فقط فیلدهایی که خودت وارد کرده‌ای.
این امتیاز مدل ساده و آموزشی است؛ P/E پایین لزوماً به معنی ارزندگی نیست.
اهداف و حد ضرر تضمین‌شده نیستند. داده‌های تعدیل‌نشده، دامنه نوسان،
صف معاملات و توقف نماد می‌توانند نتیجه را بی‌اعتبار کنند.
قبل از معامله، اطلاعات را از منبع رسمی بررسی کن.
"""


HELP = """راهنما:
• فقط نماد: فولاد
• یا اطلاعات دستی:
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

درصدها را بدون علامت % وارد کن. قیمت‌ها باید هم‌واحد باشند.
اطلاعات بنیادی را همراه دوره گزارش (مثلاً ۶ماهه/۱۲ماهه) بررسی کن."""


async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    keys = [[InlineKeyboardButton("📖 راهنما", callback_data="help")]]
    await update.message.reply_text("سلام! نماد بورس ایران یا اطلاعات سهم را بفرست.", reply_markup=InlineKeyboardMarkup(keys))


async def help_cmd(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await update.message.reply_text(HELP)


async def callbacks(update: Update, context: ContextTypes.DEFAULT_TYPE):
    q = update.callback_query
    await q.answer()
    await q.message.reply_text(HELP)


async def on_text(update: Update, context: ContextTypes.DEFAULT_TYPE):
    symbol, manual = parse_input(update.message.text or "")
    if not symbol:
        await update.message.reply_text(HELP)
        return
    await update.message.reply_text(f"⏳ در حال بررسی {symbol} ...")
    try:
        stock = fetch_stock(symbol)
    except (requests.RequestException, ValueError, KeyError) as exc:
        log.warning("Market data unavailable for %s: %s", symbol, exc)
        if not manual.get("price"):
            await update.message.reply_text(
                f"دریافت خودکار داده موفق نبود: {exc}\n"
                "برای تحلیل دستی، قیمت را هم وارد کن.\n\n" + HELP
            )
            return
        stock = {"symbol": symbol, "price": manual["price"], "history": []}
    await update.message.reply_text(analyze(stock, manual))


def main():
    if not TOKEN:
        raise RuntimeError("BOT_TOKEN در فایل .env تنظیم نشده است.")
    app = Application.builder().token(TOKEN).build()
    app.add_handler(CommandHandler("start", start))
    app.add_handler(CommandHandler("help", help_cmd))
    app.add_handler(CallbackQueryHandler(callbacks))
    app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, on_text))
    app.run_polling()


if __name__ == "__main__":
    main()
