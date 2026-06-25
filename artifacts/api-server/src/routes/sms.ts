import { Router } from "express";
import { logger } from "../lib/logger";

const router = Router();

const HOTSMS_ERROR_MAP: Record<string, string> = {
  "1000": "لا يوجد رصيد كافٍ في الحساب",
  "2000": "خطأ في عملية التفويض — تحقق من رمز API",
  "3000": "خطأ في نوع المسج",
  "4000": "أحد المدخلات المطلوبة غير موجود",
  "5000": "رقم المحمول غير مدعوم",
  "6000": "اسم المرسل غير معرَّف على الحساب",
  "10000": "هذا الـ IP غير مفوَّض للإرسال من هذا الحساب",
  "15000": "خاصية الإرسال عبر API غير مفعَّلة — فعِّلها من أدوات الأمان",
};

// POST /api/sms/send
router.post("/sms/send", async (req, res) => {
  const { token, sender, mobile, text } = req.body as {
    token?: string;
    sender?: string;
    mobile?: string;
    text?: string;
  };

  if (!token || !sender || !mobile || !text) {
    res.status(400).json({ ok: false, error: "الحقول المطلوبة: token, sender, mobile, text" });
    return;
  }

  const url = new URL("http://hotsms.ps/sendbulksms.php");
  url.searchParams.set("api_token", token);
  url.searchParams.set("sender", sender);
  url.searchParams.set("mobile", mobile);
  url.searchParams.set("type", "0");
  url.searchParams.set("text", text);

  try {
    const resp = await fetch(url.toString());
    const body = await resp.text();
    const trimmed = body.trim();

    logger.info({ mobile, code: trimmed }, "HotSMS response");

    if (trimmed.startsWith("1001")) {
      res.json({ ok: true, code: trimmed });
    } else {
      const errMsg = HOTSMS_ERROR_MAP[trimmed] ?? `خطأ من HotSMS (رمز: ${trimmed})`;
      res.status(200).json({ ok: false, error: errMsg, code: trimmed });
    }
  } catch (err) {
    logger.error({ err }, "HotSMS fetch failed");
    res.status(502).json({ ok: false, error: "تعذَّر الوصول إلى خادم HotSMS" });
  }
});

// POST /api/sms/balance
router.post("/sms/balance", async (req, res) => {
  const { token } = req.body as { token?: string };
  if (!token) {
    res.status(400).json({ ok: false, error: "token مطلوب" });
    return;
  }

  const url = new URL("http://hotsms.ps/getbalance.php");
  url.searchParams.set("api_token", token);

  try {
    const resp = await fetch(url.toString());
    const body = await resp.text();
    res.json({ ok: true, balance: body.trim() });
  } catch {
    res.status(502).json({ ok: false, error: "تعذَّر الوصول إلى خادم HotSMS" });
  }
});

export default router;
