# Barber Shop · Budapest, XVIII. kerület

[Weboldal](https://orbkodolas.github.io/barbershop-demo/)

React és TypeScript alapú weboldal Vite-tal, GSAP-animációkkal, Lenis görgetéssel, galériával és időpontválasztóval.

## Helyi fejlesztés

Node.js 24 és npm szükséges.

```sh
npm ci
npm run dev
```

Az `npm run build` a `dist` könyvtárat állítja elő. A GitHub Actions a `main` ágra küldött változtatásokat automatikusan lefordítja és közzéteszi a GitHub Pages felületén.

## Foglalás

Az időpontválasztó jelenleg helyi mintaadatokat használ a `src/demoSlots.ts` fájlból. Az űrlap nem továbbít vendégadatokat, és nem rögzít időpontot. Az éles foglaláshoz szerveroldali kapcsolat szükséges.

## Zene

A Barber Radio rövidített, egymásba kevert részleteket tartalmaz, módosított hangerővel, tempóval és hangmagassággal.

- [Night City](https://freemusicarchive.org/music/beat-mekanik/single/night-city/) – JMHBM, Johnathon M. Horner, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Bap Boom](https://freemusicarchive.org/music/Ketsa/the-unveiling/bap-boom/) – Ketsa, [Ketsa.uk](https://ketsa.uk/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Freestyle Old School](https://freemusicarchive.org/music/yona-marie/yonas-beats/freestyle-old-school/) – Yona Marie, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
