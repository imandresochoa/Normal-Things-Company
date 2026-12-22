# Normal Things Company

Public letter site for Normal Things Company. The layout matches the Figma desktop and mobile frames. The handwritten logo draws along its vector paths on load. Selecting text copies it to the clipboard.

## Run locally

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:43123](http://127.0.0.1:43123).

## Stack

- Next.js and TypeScript
- Tailwind CSS
- Inter from [Google Fonts](https://fonts.google.com/specimen/Inter) via `next/font`
- Logo vectors exported from Figma

Desktop: centered letter, 620px text column, 17px type.  
Mobile: same type and logo, content starts from the top with 16px side padding.

## Home

The home page is a film you move through by scrolling: a static page in `public/pelicula/`, served at `/` by a rewrite in
`next.config.ts`. It is built in Blender in another repository; do not edit its files by hand. The letter that used to be the home
page is at `/letter`, linked from `/pelicula/legal.html`.
The film is drawn live with WebGL2 (`directo.js`, data in `escena/`). When a device is too slow or has no WebGL2, `entrada.js`
switches to the video version (`pelicula.js`, data in `datos/`). `?medir` shows frames per second, `?video` forces the video.

## Products

The letter ends with the products the studio is building, read from `lib/products.ts`. A product with a
`landing` gets a link in the letter and three pages in the same reading column:

- `/<product>`: what it is, what it does and the download links (`href: null` shows «Próximamente»).
- `/<product>/privacidad`: privacy policy, the URL App Store Connect asks for.
- `/<product>/soporte`: FAQ and contact, the support URL for the App Store.

`/legal` is the studio's legal notice. The owner's details live in `lib/site.ts`. Colors, type and spacing come from the foundations in `foundations/tokens.json`.

### Tinta y papel, the product palette

Every product uses Tinta y papel (`foundations/product_tokens.json`): six warm neutrals and orange-electric as
the only accent. It has two themes, `claro` (paper canvas) and `gris` (graphite canvas, for dark mode).

| Color | Hex | Share | Use |
| --- | --- | --- | --- |
| Papel | `#F6F4EE` | 54% | Canvas |
| Arena | `#E6E1D7` | 22% | Cards, fields, chips |
| Tinta | `#111111` | 9% | Primary text, strong blocks |
| Piedra | `#BEB8AD` | 7% | Hairlines, dividers |
| Niebla | `#777777` | 5% | Icons, placeholders. Not small text on paper |
| Grafito | `#333333` | 2% | Secondary text; the gris canvas |
| orange-electric 700 | `#F7452A` | ≤ 1% | The one primary action, selection or focus |

One orange thing per screen. Text on orange is Tinta, never white (white is 3.6:1). Orange that is read as text
uses `text-accent` (orange-electric 900). The roles and their contrast are in the file; to change them, edit
`foundations/build_product_palette.py` and run it. `npm test` checks that the file is up to date.

## Tests

```bash
npm test
```
