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

## Products

The letter ends with the products the studio is building, read from `lib/products.ts`. A product with a
`landing` gets a link in the letter and three pages in the same reading column:

- `/<product>`: what it is, what it does and the download links (`href: null` shows «Próximamente»).
- `/<product>/privacidad`: privacy policy, the URL App Store Connect asks for.
- `/<product>/soporte`: FAQ and contact, the support URL for the App Store.

`/legal` is the studio's legal notice. Studio details live in `lib/site.ts`; fill in everything in brackets
before publishing. Colors, type and spacing come from the foundations in `foundations/tokens.json`.

## Tests

```bash
npm test
```
