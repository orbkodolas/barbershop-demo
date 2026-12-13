// ICON Barber Shop booking backend, Neon Function (Node.js 24).
// POST /bookings  -> validate, save to Neon Postgres, send confirmation email via Brevo (Resend fallback).
// GET  /health    -> liveness check.
// GET  /availability?barber=gergo&date=2026-12-20 -> booked ranges that day.
import pg from 'pg'

const {Pool} = pg
const pool = new Pool({connectionString: process.env.DATABASE_URL})

const BARBERS: Record<string, string> = {
  roland: 'Roland',
  marko: 'Márkó',
  gergo: 'Gergő',
  roli: 'Roli',
}
// Mirrors src/demoSlots.ts offers: [minutes, priceHuf]
const SERVICES: Array<[string, number, number]> = [
  ['Hajvágás', 45, 5600],
  ['Hajvágás és szakálligazítás', 60, 7100],
  ['Szakálligazítás', 30, 4100],
  ['Hosszú vagy kreatív hajvágás', 60, 6600],
  ['Basic / diák hajvágás', 45, 5100],
  ['Apa-fia hajvágás', 90, 9700],
]
function offer(service: number, barber: string) {
  if (!SERVICES[service]) return null
  if (barber === 'marko' && service === 3) return null
  if (barber === 'roli' && service === 4) return null
  const [title, minutes, price] = SERVICES[service]
  return {title, minutes, price}
}
// Opening hours mirror src/demoSlots.ts: [openMinute, closeMinute]
function hours(dateStr: string, barber: string): [number, number] {
  const dow = new Date(dateStr + 'T00:00:00Z').getUTCDay()
  if (dow === 0) return [480, 1260]
  if (barber === 'roland') return [570, 1080]
  if (dow >= 5) return [570, 1230]
  return [540, 1200]
}
const ALLOWED_ORIGINS = [
  'https://orbkodolas.github.io',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]
function cors(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') || ''
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json; charset=utf-8',
  }
}
function json(req: Request, status: number, body: unknown) {
  return new Response(JSON.stringify(body), {status, headers: cors(req)})
}

let schemaReady: Promise<void> | null = null
function ensureSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      await pool.query('CREATE EXTENSION IF NOT EXISTS btree_gist')
      await pool.query(`
        CREATE TABLE IF NOT EXISTS bookings (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          barber_id text NOT NULL,
          service_index int NOT NULL,
          service_title text NOT NULL,
          starts_at timestamptz NOT NULL,
          ends_at timestamptz NOT NULL,
          price_huf int NOT NULL,
          customer_name text NOT NULL,
          customer_phone text NOT NULL,
          customer_email text NOT NULL,
          status text NOT NULL DEFAULT 'confirmed',
          email_status text NOT NULL DEFAULT 'pending',
          created_at timestamptz NOT NULL DEFAULT now(),
          EXCLUDE USING gist (
            barber_id WITH =,
            tstzrange(starts_at, ends_at) WITH &&
          ) WHERE (status = 'confirmed')
        )`)
    })()
  }
  return schemaReady
}

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c] as string))
const time = (m: number) => [Math.floor(m / 60), m % 60].map(n => String(n).padStart(2, '0')).join(':')

async function sendConfirmation(b: {
  name: string; email: string; barberId: string; barberName: string; serviceTitle: string
  date: string; minute: number; minutes: number; price: number
}): Promise<string> {
  const brevoKey = process.env.BREVO_API_KEY
  const resendKey = process.env.RESEND_API_KEY
  if (!brevoKey && !resendKey) return 'skipped-no-email-key'
  const fromName = process.env.EMAIL_FROM_NAME || 'ICON Booking Demo'
  const fromEmail = process.env.EMAIL_FROM_ADDRESS || 'frszoltan21@gmail.com'
  const from = process.env.EMAIL_FROM || `${fromName} <${fromEmail}>`
  const dateHu = new Date(b.date + 'T00:00:00Z').toLocaleDateString('hu-HU', {
    year: 'numeric', month: 'long', day: 'numeric', weekday: 'long', timeZone: 'UTC',
  })
  // Email design mirrors the live site but is dark end to end: Gmail dark
  // mode inverts light sections, so there is no paper/white part. The hero
  // is one composited img (public/icon/hero-email-v4.jpg): the studio photo
  // cropped from its middle downwards (chair and floor), darkened, with the
  // website logo centered on top of it. Gmail drops CSS background images,
  // so photo-behind-logo only works baked into a single image. No marquee
  // tape (removed on request). Layout is fluid: full width on phones,
  // max-width centered on tablet and desktop, media queries shrink the
  // headline and the time so 12:00 - 13:00 never wraps to two lines.
  // The logo is the website's own Logo() component from src/App.tsx on main,
  // paths copied verbatim into public/icon/logo.svg. The email image
  // (public/icon/logo-email-v2.png) is that exact SVG rendered to PNG with
  // the site's hero lockup, BARBER SHOP justified under the full logo width
  // (h1 span in src/index.css), because Gmail and Outlook block SVG in email.
  const site = 'https://orbkodolas.github.io/iconbarbershop'
  const logoPng = 'https://raw.githubusercontent.com/orbkodolas/iconbarbershop/main/public/icon/logo-email-v2.png'
  const heroPng = 'https://raw.githubusercontent.com/orbkodolas/iconbarbershop/main/public/icon/hero-email-v4.jpg'
  const head = "'Oswald','Arial Narrow',Impact,Arial,sans-serif"
  const body = "'Manrope',Arial,Helvetica,sans-serif"
  const html = `<!doctype html>
<html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>ICON Booking Demo</title>
<style>
html,body{margin:0!important;padding:0!important;width:100%!important}
img{border:0;height:auto;line-height:100%;outline:none;text-decoration:none}
table{border-collapse:collapse!important}
.wrap{width:100%!important;max-width:640px!important}
.fluid{width:100%!important;max-width:100%!important;height:auto!important}
@media only screen and (max-width:680px){
.wrap{max-width:100%!important}
.pad{padding-left:20px!important;padding-right:20px!important}
.tpad{padding-left:18px!important;padding-right:18px!important}
.h1{font-size:44px!important}
.time{font-size:42px!important}
}
@media only screen and (max-width:400px){
.pad{padding-left:16px!important;padding-right:16px!important}
.tpad{padding-left:16px!important;padding-right:16px!important}
.h1{font-size:38px!important}
.time{font-size:36px!important;letter-spacing:-1px!important}
.barber{font-size:28px!important}
}
</style></head>
<body bgcolor="#101010" style="margin:0;padding:0;width:100%;background-color:#101010">
<div style="display:none;max-height:0;overflow:hidden">DEMÓ foglalás visszaigazolás, ${esc(b.serviceTitle)}, ${dateHu} ${time(b.minute)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#101010" style="width:100%;background-color:#101010">
<tr><td align="center" bgcolor="#101010" style="padding:0;background-color:#101010">
<table role="presentation" class="wrap" width="100%" cellpadding="0" cellspacing="0" bgcolor="#101010" style="width:100%;max-width:640px;background-color:#101010;font-family:${body}">

<!-- HERO: one composited image, studio photo (bottom half) darkened with
     the website logo centered on it, full bleed edge to edge. -->
<tr><td bgcolor="#101010" style="background-color:#101010;padding:0;font-size:0;line-height:0">
<img class="fluid" src="${heroPng}" width="640" alt="ICON Barber Shop, Male Hairdressing and Barbering, Orosh&aacute;za" style="display:block;width:100%;max-width:100%;height:auto;border:0;background-color:#101010;color:#ffffff;font-family:${head};font-size:40px;font-weight:700;letter-spacing:4px;text-align:center">
</td></tr>

<!-- CONFIRMATION: dark section on purpose. Gmail dark mode inverts light
     sections, so the whole letter is ink with white text and looks the
     same in dark and light mode. -->
<tr><td class="pad" bgcolor="#161616" style="background-color:#161616;padding:34px 28px 6px">
<div style="font-size:11px;font-weight:800;letter-spacing:3px;color:#aaaaaa">&#8212;&nbsp;&nbsp;VISSZAIGAZOL&Aacute;S</div>
<h1 class="h1" style="margin:14px 0 10px;font-family:${head};font-size:50px;line-height:1.02;font-weight:550;letter-spacing:-2px;text-transform:uppercase;color:#ffffff">Lefoglalva.</h1>
<p style="margin:0;font-size:16px;line-height:1.65;color:#cccccc">Szia ${esc(b.name)}! Az id&#337;pontodat lefoglaltuk.<br><strong style="color:#ffffff">Ez dem&oacute; foglal&aacute;s, val&oacute;s id&#337;pont nem j&ouml;tt l&eacute;tre.</strong></p>
</td></tr>

<!-- TICKET -->
<tr><td class="pad" bgcolor="#161616" style="background-color:#161616;padding:24px 28px 38px">
<!-- Ticket frame: border and radius on ONE cell. The global
     border-collapse:collapse made the table border draw square corners
     around the rounded cell backgrounds (square stroke). Here the outer
     table is separate, the single wrapper cell carries bg+border+radius,
     and the inner rows are transparent so nothing paints square corners
     over the rounding. -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:separate!important;border-spacing:0">
<tr><td bgcolor="#1e1e1e" style="background-color:#1e1e1e;border:1px solid #3a3a3a;border-radius:18px;padding:0;overflow:hidden">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%">
<tr><td class="tpad" style="padding:24px 24px 20px">
<div style="font-size:14px;font-weight:650;color:#ffffff">${dateHu}</div>
<div class="time" style="font-family:${head};font-size:46px;line-height:1.15;font-weight:550;letter-spacing:-2px;color:#ffffff;white-space:nowrap">${time(b.minute)}<span style="color:#999999">&nbsp;&ndash;&nbsp;</span>${time(b.minute + b.minutes)}</div>
<div style="font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#d4d4d4">${esc(b.serviceTitle)} &middot; ${b.minutes} perc</div>
</td></tr>
<tr><td class="tpad" style="padding:0 24px"><div style="border-top:1px dashed #555555;font-size:0;line-height:0">&nbsp;</div></td></tr>
<tr><td class="tpad" style="padding:18px 24px 20px">
<!-- Label above the barber name, next to the photo: Manrope light
     (weight 300, body stack with Arial/sans-serif fallback), small
     size and tight letter-spacing. -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr>
<td width="74" valign="middle"><img src="https://raw.githubusercontent.com/orbkodolas/iconbarbershop/main/public/icon/${b.barberId}-email-color-v1.png" width="74" height="74" alt="${esc(b.barberName)}" style="display:block;width:74px;height:74px;border-radius:50%;border:0;background-color:#222222"></td>
<td valign="middle" style="padding-left:16px">
<div style="font-family:'Manrope',Arial,sans-serif;font-size:9px;line-height:1.2;font-weight:300;letter-spacing:1px;text-transform:uppercase;color:#aaaaaa;margin-bottom:7px">Borb&eacute;lyod</div>
<div class="barber" style="font-family:${head};font-size:32px;line-height:1.1;font-weight:500;letter-spacing:-1px;text-transform:uppercase;color:#ffffff">${esc(b.barberName)}</div>
</td>
</tr>
</table>
</td></tr>
<tr><td class="tpad" style="padding:0 24px"><div style="border-top:1px dashed #555555;font-size:0;line-height:0">&nbsp;</div></td></tr>
<tr><td class="tpad" style="padding:16px 24px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;table-layout:fixed">
<tr>
<td width="38%" valign="top" style="width:38%;font-size:15px;font-weight:700;color:#aaaaaa">Szolg&aacute;ltat&aacute;s</td>
<td width="62%" valign="top" align="right" style="width:62%;padding-left:16px;font-size:15px;font-weight:800;color:#ffffff">${esc(b.serviceTitle)}</td>
</tr>
</table>
</td></tr>
<tr><td class="tpad" style="padding:0 24px"><div style="border-top:1px dashed #555555;font-size:0;line-height:0">&nbsp;</div></td></tr>
<tr><td class="tpad" style="padding:16px 24px 22px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;table-layout:fixed">
<tr>
<td width="38%" valign="middle" style="width:38%;font-size:15px;font-weight:700;color:#aaaaaa">&Aacute;r</td>
<td width="62%" valign="middle" align="right" style="width:62%;padding-left:16px;font-family:${head};font-size:26px;font-weight:550;letter-spacing:-1px;color:#ffffff">${b.price.toLocaleString('hu-HU')} Ft</td>
</tr>
</table>
</td></tr>
</table>
</td></tr>
</table>
<div style="margin-top:22px;text-align:center">
<a href="${site}/" style="display:inline-block;background-color:#ffffff;color:#101010;text-decoration:none;font-size:15px;font-weight:800;letter-spacing:-.3px;border-radius:999px;padding:16px 46px">Weboldal megnyit&aacute;sa&nbsp;&nbsp;&#8599;</a>
</div>
</td></tr>

<!-- FOOTER -->
<tr><td class="pad" bgcolor="#101010" style="background-color:#101010;padding:32px 28px;border-top:1px solid #333333">
<img src="${logoPng}" width="120" alt="ICON Barber Shop" style="display:block;width:120px;height:auto;border:0;color:#ffffff;font-family:${head};font-size:26px;font-weight:700;letter-spacing:3px">
<p style="margin:22px 0 4px;font-size:14px;line-height:1.6;color:#cccccc">5900 Orosh&aacute;za, Kossuth Lajos utca 28.<br>+36 30 388 3128</p>
<p style="margin:14px 0 0;font-size:11px;font-weight:700;letter-spacing:3px;color:#888888">ICON BOOKING DEMO &middot; DEM&Oacute; LEV&Eacute;L</p>
</td></tr>

</table>
</td></tr></table>
</body></html>`
  const subject = `ICON Booking Demo, időpont visszaigazolás: ${dateHu} ${time(b.minute)}`
  if (brevoKey) {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {'api-key': brevoKey, 'Content-Type': 'application/json', accept: 'application/json'},
      body: JSON.stringify({
        sender: {name: fromName, email: fromEmail},
        to: [{email: b.email, name: b.name}],
        replyTo: {name: fromName, email: fromEmail},
        subject,
        htmlContent: html,
      }),
    })
    if (!res.ok) {
      console.error('Brevo error', res.status, await res.text())
      return 'failed'
    }
    return 'sent'
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json'},
    body: JSON.stringify({from, to: [b.email], subject, html}),
  })
  if (!res.ok) {
    console.error('Resend error', res.status, await res.text())
    return 'failed'
  }
  return 'sent'
}

async function createBooking(req: Request) {
  let data: any
  try { data = await req.json() } catch { return json(req, 400, {error: 'Érvénytelen kérés.'}) }
  const {service, barber, date, minute, name, phone, email} = data ?? {}
  const item = offer(Number(service), String(barber || ''))
  if (!item || !BARBERS[barber]) return json(req, 400, {error: 'Érvénytelen szolgáltatás vagy borbély.'})
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date)) || !Number.isInteger(minute))
    return json(req, 400, {error: 'Érvénytelen időpont.'})
  const today = new Date().toLocaleDateString('en-CA', {timeZone: 'Europe/Budapest'})
  const maxDay = new Date(Date.now() + 28 * 86400000).toLocaleDateString('en-CA', {timeZone: 'Europe/Budapest'})
  if (date < today || date > maxDay) return json(req, 400, {error: 'Ez a nap nem foglalható.'})
  const [open, close] = hours(date, barber)
  if (minute < open || minute + item.minutes > close)
    return json(req, 400, {error: 'Ez az időpont nyitvatartáson kívül esik.'})
  if (!String(name || '').trim() || String(name).length > 100)
    return json(req, 400, {error: 'Add meg a neved.'})
  if (!/^[+]?([ ]*[0-9]){8,15}$/.test(String(phone || '')))
    return json(req, 400, {error: 'Érvénytelen telefonszám.'})
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '')))
    return json(req, 400, {error: 'Érvénytelen e-mail-cím.'})

  await ensureSchema()
  let row: any
  try {
    const result = await pool.query(
      `INSERT INTO bookings
         (barber_id, service_index, service_title, starts_at, ends_at, price_huf,
          customer_name, customer_phone, customer_email)
       VALUES ($1,$2,$3,
         (($4::date + make_interval(mins => $5)) AT TIME ZONE 'Europe/Budapest'),
         (($4::date + make_interval(mins => $6)) AT TIME ZONE 'Europe/Budapest'),
         $7,$8,$9,$10)
       RETURNING id`,
      [barber, Number(service), item.title, date, minute, minute + item.minutes,
       item.price, String(name).trim(), String(phone).trim(), String(email).trim()],
    )
    row = result.rows[0]
  } catch (e: any) {
    if (e?.code === '23P01') return json(req, 409, {error: 'Ez az időpont már foglalt. Válassz másikat.'})
    console.error(e)
    return json(req, 500, {error: 'Hiba történt a foglaláskor. Próbáld újra.'})
  }

  const emailStatus = await sendConfirmation({
    name: String(name).trim(), email: String(email).trim(),
    barberId: barber, barberName: BARBERS[barber], serviceTitle: item.title,
    date, minute, minutes: item.minutes, price: item.price,
  }).catch(() => 'failed')
  await pool.query('UPDATE bookings SET email_status=$1 WHERE id=$2', [emailStatus, row.id])
    .catch(() => undefined)

  return json(req, 201, {ok: true, bookingId: row.id, emailStatus})
}

async function availability(req: Request, url: URL) {
  const barber = url.searchParams.get('barber') || ''
  const date = url.searchParams.get('date') || ''
  if (!BARBERS[barber] || !/^\d{4}-\d{2}-\d{2}$/.test(date))
    return json(req, 400, {error: 'Érvénytelen kérés.'})
  await ensureSchema()
  const {rows} = await pool.query(
    `SELECT extract(hour from starts_at AT TIME ZONE 'Europe/Budapest')::int * 60
          + extract(minute from starts_at AT TIME ZONE 'Europe/Budapest')::int AS start_minute,
            extract(hour from ends_at AT TIME ZONE 'Europe/Budapest')::int * 60
          + extract(minute from ends_at AT TIME ZONE 'Europe/Budapest')::int AS end_minute
     FROM bookings
     WHERE barber_id=$1 AND status='confirmed'
       AND (starts_at AT TIME ZONE 'Europe/Budapest')::date = $2::date
     ORDER BY starts_at`,
    [barber, date],
  )
  return json(req, 200, {booked: rows})
}

export default {
  async fetch(req: Request) {
    const url = new URL(req.url)
    if (req.method === 'OPTIONS') return new Response(null, {status: 204, headers: cors(req)})
    try {
      if (url.pathname.endsWith('/health')) return json(req, 200, {ok: true, service: 'icon-booking'})
      if (url.pathname.endsWith('/availability') && req.method === 'GET') return await availability(req, url)
      if (req.method === 'POST') return await createBooking(req)
      return json(req, 404, {error: 'Nem található.'})
    } catch (e) {
      console.error(e)
      return json(req, 500, {error: 'Szerverhiba.'})
    }
  },
}
