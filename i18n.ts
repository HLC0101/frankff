import { cookies } from "next/headers";
export type Lang = "en" | "ar";
export const T: Record<Lang, Record<string, string>> = {
  en: { app:"Gatepass", title:"Sign in to manage event tickets", google:"Continue with Google", out:"Sign out",
    me:"My page", tickets:"Tickets", scan:"QR scanner", dash:"Dashboard", users:"Users", logs:"Logs", settings:"Settings",
    user:"User", admin:"Admin", super_admin:"Super Admin", hello:"Welcome",
    noperm:"Your account is active but has no admin permissions. Ask the Super Admin to upgrade your role.",
    event:"Event", newEvent:"New event name", addEvent:"Add event", create:"Create ticket", created:"Ticket created",
    lim:"Ticket limit reached. No more tickets can be created.", noEvents:"Add an event first.",
    no:"No.", by:"Created by", at:"Created", st:"Status", valid:"Valid", used:"Used", showQr:"Show QR", del:"Delete",
    total:"Total tickets", rank:"Rank", who:"Admin", count:"Tickets", name:"Name", email:"Email", role:"Role",
    search:"Search users", time:"Time", act:"Action", by2:"By", locked:"Protected",
    ticket_created:"Created a ticket", ticket_scanned:"Scanned a ticket", ticket_deleted:"Deleted a ticket",
    role_changed:"Changed a role", limit_changed:"Changed the ticket limit",
    ok:"✔ Ticket is valid", usedMsg:"✖ This ticket was already used", bad:"✖ Ticket not found or invalid", usedAt:"Used at",
    limit:"Maximum tickets", noLimit:"Leave empty for no limit", save:"Save limit", saved:"Limit saved", lang:"العربية", err:"Something went wrong", holder:"Attendee name", phone:"Phone number", mail:"Gmail / email", emailSt:"Email", sent:"Sent", failed:"Failed", pending:"Pending", resend:"Resend email", okSent:"Ticket created and emailed to the attendee.", okNoMail:"Ticket created, but the email failed. Use Resend email.", invalid:"Check the name, phone number and email." },
  ar: { app:"بوابة", title:"سجّل الدخول لإدارة تذاكر الفعاليات", google:"المتابعة عبر Google", out:"تسجيل الخروج",
    me:"صفحتي", tickets:"التذاكر", scan:"ماسح QR", dash:"لوحة التحكم", users:"المستخدمون", logs:"السجلات", settings:"الإعدادات",
    user:"مستخدم", admin:"مدير", super_admin:"المشرف الرئيسي", hello:"مرحباً",
    noperm:"حسابك مفعّل لكن بلا صلاحيات إدارية. اطلب من المشرف الرئيسي ترقية دورك.",
    event:"الفعالية", newEvent:"اسم فعالية جديدة", addEvent:"إضافة فعالية", create:"إنشاء تذكرة", created:"تم إنشاء التذكرة",
    lim:"تم الوصول إلى الحد الأقصى للتذاكر. لا يمكن إنشاء المزيد.", noEvents:"أضف فعالية أولاً.",
    no:"الرقم", by:"المنشئ", at:"تاريخ الإنشاء", st:"الحالة", valid:"صالحة", used:"مستعملة", showQr:"عرض QR", del:"حذف",
    total:"إجمالي التذاكر", rank:"الترتيب", who:"المسؤول", count:"التذاكر", name:"الاسم", email:"البريد", role:"الدور",
    search:"ابحث عن مستخدم", time:"الوقت", act:"العملية", by2:"بواسطة", locked:"محمي",
    ticket_created:"إنشاء تذكرة", ticket_scanned:"مسح تذكرة", ticket_deleted:"حذف تذكرة",
    role_changed:"تغيير دور", limit_changed:"تغيير الحد الأقصى",
    ok:"✔ التذكرة صالحة", usedMsg:"✖ هذه التذكرة مستعملة مسبقاً", bad:"✖ التذكرة غير موجودة أو غير صالحة", usedAt:"وقت الاستخدام",
    limit:"الحد الأقصى للتذاكر", noLimit:"اتركه فارغاً لبلا حد", save:"حفظ الحد", saved:"تم حفظ الحد", lang:"English", err:"حدث خطأ", holder:"اسم صاحب التذكرة", phone:"رقم الهاتف", mail:"Gmail / البريد", emailSt:"البريد", sent:"أُرسل", failed:"فشل", pending:"قيد الانتظار", resend:"إعادة الإرسال", okSent:"تم إنشاء التذكرة وإرسالها إلى بريد صاحبها.", okNoMail:"تم إنشاء التذكرة لكن فشل إرسال البريد. استخدم إعادة الإرسال.", invalid:"تحقق من الاسم ورقم الهاتف والبريد." },
};
export async function getL() {
  const lang: Lang = (await cookies()).get("lang")?.value === "ar" ? "ar" : "en";
  return { lang, t: T[lang] };
}
