import QRCode from "qrcode";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

// يرسل التذكرة (رمز QR + رسالة) إلى بريد صاحبها عبر Resend. يعيد true عند النجاح.
export async function sendTicketEmail(o: { to: string; name: string; event: string; number: number; token: string }) {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  if (!key || !from) return false;
  const png = await QRCode.toBuffer(o.token, { margin: 2, width: 400 });
  const name = esc(o.name), event = esc(o.event);
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;text-align:center">
    <h2>🎫 ${event}</h2>
    <p>Hello ${name}, your ticket <b>#${o.number}</b> is confirmed. Show this QR code at the entrance. It works once only.</p>
    <img src="cid:qr" width="240" height="240" alt="QR" style="border:1px solid #ddd;padding:8px;border-radius:8px">
    <p dir="rtl" style="margin-top:20px">مرحباً ${name}، تم تأكيد تذكرتك رقم <b>#${o.number}</b>. أظهر رمز QR هذا عند الدخول. يُستخدم مرة واحدة فقط.</p>
  </div>`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from, to: [o.to], subject: `Your ticket · تذكرتك — ${o.event}`, html,
      attachments: [{ filename: `ticket-${o.number}.png`, content: png.toString("base64"), content_id: "qr" }],
    }),
  });
  return res.ok;
}
