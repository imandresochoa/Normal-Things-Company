# Normal Things Co.

Web del estudio: una portada con el índice de productos y una landing por producto, con su política de privacidad
y su página de soporte. Estática, sin cookies ni analítica.

## Arrancar

```bash
npm install
npm run dev
```

Abre [http://localhost:43123](http://localhost:43123).

## Rutas

- `/` — el estudio y la lista de productos.
- `/<producto>` — landing: qué es, qué hace y enlaces de descarga.
- `/<producto>/privacidad` — política de privacidad (la URL que pide el App Store).
- `/<producto>/soporte` — preguntas frecuentes y contacto (la URL de soporte del App Store).
- `/legal` — aviso legal del estudio.

## Añadir un producto

Todo sale de `lib/products.ts`. Un producto sin `landing` aparece en la portada sin enlace; con `landing`, se
generan sus tres páginas. Un enlace de descarga a `null` se ve como «Próximamente». El icono va en
`public/<producto>/`.

Los datos del estudio (titular, NIF, correo) están en `lib/site.ts`. Lo que va entre corchetes hay que rellenarlo
antes de publicar.
