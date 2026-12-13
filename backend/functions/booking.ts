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
  name: string; email: string; barberName: string; serviceTitle: string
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
  const html = `<div style="font-family:Arial,sans-serif;background:#111;color:#eee;padding:32px">
    <h1 style="letter-spacing:4px">ICON</h1>
    <p>Szia ${esc(b.name)}!</p>
    <p>Az időpontodat lefoglaltuk.</p>
    <p><strong>Ez demó foglalás, valós időpont nem jött létre.</strong></p>
    <p><strong>${esc(b.serviceTitle)}</strong><br>
    Borbély: ${esc(b.barberName)}<br>
    Időpont: ${dateHu}, ${time(b.minute)} – ${time(b.minute + b.minutes)}<br>
    Ár: ${b.price.toLocaleString('hu-HU')} Ft<br>
    Cím: 5900 Orosháza, Kossuth Lajos utca 28.</p>
    <p>Várunk szeretettel!<br>ICON Barber Shop</p></div>`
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
    barberName: BARBERS[barber], serviceTitle: item.title,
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
