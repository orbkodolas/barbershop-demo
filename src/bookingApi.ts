// Booking API client. Without VITE_BOOKING_API_URL the site stays in demo mode.
const apiUrl = (import.meta as any).env?.VITE_BOOKING_API_URL as string | undefined

export const bookingApiConfigured = Boolean(apiUrl)

export type BookingRequest = {
  service: number
  barber: string
  date: string // YYYY-MM-DD, Europe/Budapest
  minute: number // minutes from midnight, Europe/Budapest
  name: string
  phone: string
  email: string
}

export async function submitBooking(data: BookingRequest): Promise<{demo?: boolean; emailStatus?: string}> {
  if (!apiUrl) return {demo: true}
  const res = await fetch(apiUrl.replace(/\/$/, '') + '/bookings', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(data),
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body?.error || 'Hiba történt a foglaláskor. Próbáld újra.')
  return body
}
