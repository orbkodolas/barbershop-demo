# Barber Shop foglalási backend

Neon Function, Node.js 24, Neon PostgreSQL, Brevo e-mail visszaigazolás (Resend tartalék).

## Működés

A weboldal Lefoglalom gombja POST kérést küld a booking funkcióra.
A funkció ellenőrzi az adatokat, elmenti a foglalást a Neon adatbázisba,
a dupla foglalást adatbázis szintű kizárás akadályozza meg, majd
visszaigazoló e-mailt küld a foglalónak Brevón keresztül. Küldő név: Barber Shop Demo, küldő cím: a Brevóban hitelesített frszoltan21@gmail.com. Saját domain nem kell a demóhoz, a Brevo ingyenes csomagja napi 300 levelet enged.

Végpontok:

- `GET /health`
- `POST /bookings` törzs: service, barber, date (YYYY-MM-DD), minute, name, phone, email
- `GET /availability?barber=barber1&date=2026-12-20`

## Telepítés a dev branchre

A Neon CLI bejelentkezve kell legyen. A backend mappában:

```sh
npm install
cp .env.example .env   # töltsd ki a BREVO_API_KEY értékét
neon link --project-id red-queen-01951498 --branch-id br-lucky-wildflower-bh4su4j2
neon deploy --env .env
neon functions get booking
```

A kapott invocation URL kerül a frontend `.env.production` fájljába
`VITE_BOOKING_API_URL` néven. Enélkül a weboldal demó módban marad,
nem küld adatot sehova.

## Élesítéshez kell még

- Brevo API kulcs a backend .env fájljában (~/brevo-api-key.sh scripttel illeszthető be).
- Élesben saját küldő domain hitelesítése ajánlott, demóban a hitelesített Gmail küldő elég.
- Deploy a production Neon branchre, és a frontend URL átállítása arra.
- A Better Auth nyitott regisztrációjának korlátozása.
