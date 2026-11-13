import type { Env, Order } from './types.ts';

/**
 * И-мэйл (Resend API). RESEND_API_KEY, MAIL_FROM тохируулаагүй бол илгээхгүй (false).
 * Өөр үйлчилгээ рүү шилжихэд зөвхөн энэ файл өөрчлөгдөнө.
 */
async function send(env: Env, to: string, subject: string, html: string): Promise<boolean> {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM) return false;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM, to, subject, html }),
  }).catch(() => null);
  return !!res?.ok;
}

/** Хэрэглэгчийн оруулсан текстийг HTML-д аюулгүй болгоно */
const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const money = (n: number) => `${new Intl.NumberFormat('en-US').format(n)}₮`;
const wrap = (body: string) => `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.55;color:#2b2420">${body}</div>`;

export const sendResetMail = (env: Env, to: string, link: string) =>
  send(env, to, 'monur — нууц үг сэргээх', wrap(
    `<p>Сайн байна уу,</p><p>Нууц үгээ шинэчлэх бол доорх холбоос дээр дарна уу. Холбоос 1 цаг хүчинтэй.</p>
     <p><a href="${esc(link)}">${esc(link)}</a></p><p>Хэрэв та хүсэлт илгээгээгүй бол энэ и-мэйлийг үл тоомсорлоно уу.</p>`,
  ));

export const sendVerifyMail = (env: Env, to: string, link: string) =>
  send(env, to, 'monur — и-мэйл баталгаажуулах', wrap(
    `<p>Сайн байна уу,</p><p>Бүртгэлээ баталгаажуулах бол доорх холбоос дээр дарна уу. Холбоос 24 цаг хүчинтэй.</p>
     <p><a href="${esc(link)}">${esc(link)}</a></p><p>Хэрэв та бүртгүүлээгүй бол энэ и-мэйлийг үл тоомсорлоно уу.</p>`,
  ));

/** Шинэ захиалгын мэдэгдэл (ORDER_NOTIFY_EMAIL руу) */
export function sendOrderMail(env: Env, order: Order, adminUrl: string): Promise<boolean> {
  if (!env.ORDER_NOTIFY_EMAIL) return Promise.resolve(false);
  const c = order.customer;
  const rows = order.lines.map((l) =>
    `<tr><td style="padding:6px 12px 6px 0">${esc(l.name)}${l.color ? ` <span style="color:#8a7c72">(${esc(l.color)})</span>` : ''}</td>
     <td style="padding:6px 12px">× ${l.qty}</td><td style="padding:6px 0;text-align:right">${money(l.price * l.qty)}</td></tr>`).join('');
  return send(env, env.ORDER_NOTIFY_EMAIL, `monur — шинэ захиалга №${order.id.slice(0, 8)}`, wrap(
    `<p><b>Шинэ захиалгын хүсэлт ирлээ.</b></p>
     <p>${esc(c.name)}<br>${esc(c.phone)}<br>${esc(c.email)}<br>${esc(c.address)}</p>
     <table style="border-collapse:collapse">${rows}
       <tr><td colspan="2" style="padding:10px 12px 0 0;border-top:1px solid #e5d9cf"><b>Нийт</b></td>
       <td style="padding:10px 0 0;border-top:1px solid #e5d9cf;text-align:right"><b>${money(order.total)}</b></td></tr></table>
     ${adminUrl ? `<p><a href="${esc(adminUrl)}">Захиалгуудыг харах</a></p>` : ''}`,
  ));
}
