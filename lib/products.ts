import { STUDIO } from "@/lib/site";

// Un producto por entrada. Los que tienen `landing` generan /<slug>, /<slug>/privacidad y /<slug>/soporte.
// Un enlace de descarga a null se muestra como «Próximamente».

export type LegalSection = {
  title: string;
  body?: string[];
  list?: string[];
};

export type Download = {
  platform: string;
  label: string;
  href: string | null;
};

/** The blurred photographic backdrop behind a scene. */
export type Tone = "moss" | "ochre" | "mist" | "clay" | "night";

/** Which product mock a scene shows. Mocks live in components/scenes. */
export type SceneKind = "save" | "search" | "cards" | "recipe" | "private";

export type Feature = { title: string; text: string; tone: Tone; scene: SceneKind };

export type Landing = {
  headline: string;
  summary: string;
  icon: string;
  accent: string;
  /** Each feature is one scene of the scrolling story on the landing. */
  features: Feature[];
  downloads: Download[];
  requirements: string;
  privacy: { updated: string; sections: LegalSection[] };
  support: { faq: { q: string; a: string }[] };
};

export type Product = {
  slug: string;
  name: string;
  kind: string;
  status: "disponible" | "beta" | "en desarrollo";
  landing?: Landing;
};

export const PRODUCTS: Product[] = [
  {
    slug: "musgo",
    name: "Musgo",
    kind: "Biblioteca visual",
    status: "beta",
    landing: {
      headline: "Guarda todo lo que te inspira. Encuéntralo como lo recuerdas.",
      summary:
        "Imágenes, webs, posts, vídeos, productos y notas en un mosaico. Musgo los ordena por ti y los encuentra aunque solo recuerdes una idea suelta.",
      icon: "/musgo/icon.svg",
      accent: "#4cc38a",
      features: [
        {
          title: "Guarda desde cualquier sitio",
          tone: "moss",
          scene: "save",
          text: "Pega un enlace, arrastra una imagen o compártelo desde el iPhone. Musgo saca el título, la descripción y la imagen.",
        },
        {
          title: "Busca por ideas",
          tone: "ochre",
          scene: "search",
          text: "Describe lo que buscas, aunque no recuerdes el nombre. La búsqueda mira en títulos, resúmenes, notas, etiquetas y dominios.",
        },
        {
          title: "Cada card, a su manera",
          tone: "mist",
          scene: "cards",
          text: "Una receta enseña ingredientes y pasos. Una imagen se ve grande, sobre su propio color.",
        },
        {
          title: "Recetas que se leen como recetas",
          tone: "clay",
          scene: "recipe",
          text: "Guarda una receta de una web, una nota o un texto y Musgo separa los ingredientes y los pasos. Lo hace en tu propio dispositivo, con Apple Intelligence.",
        },
        {
          title: "Tuyo, en tu dispositivo",
          tone: "night",
          scene: "private",
          text: "Sin cuenta, todo se queda en tu Mac o tu iPhone. La sincronización es opcional. Sin anuncios ni analítica.",
        },
      ],
      downloads: [
        { platform: "mac", label: "Descargar para Mac", href: null },
        { platform: "ios", label: "App Store", href: null },
      ],
      requirements: "macOS 15 o posterior · iPhone y iPad",
      privacy: {
        updated: "16 de diciembre de 2026",
        sections: [
          {
            title: "Responsable",
            body: [`${STUDIO.owner} · ${STUDIO.email}`],
          },
          {
            title: "Qué guarda Musgo y dónde",
            list: [
              "Sin cuenta, todo lo que guardas (enlaces, imágenes, notas, recetas) se queda en tu dispositivo. Musgo no lo envía a ningún sitio.",
              "Para completar un enlace, Musgo descarga la página que tú guardas, desde tu dispositivo, para sacar su título, su descripción y su imagen.",
              "Con cuenta (opcional), Musgo guarda en su servidor tu correo electrónico, tus cards (textos, notas, etiquetas, espacios, recetas) y copias de tus imágenes, para sincronizarlas entre tus dispositivos. El servidor es Supabase, en París (Francia), dentro de la Unión Europea. Nadie más que tú puede leer tus datos.",
            ],
          },
          {
            title: "Recetas",
            list: [
              "Si guardas una web que publica su receta en formato estándar (schema.org), Musgo saca de ella los ingredientes y los pasos, sin inteligencia artificial y desde tu dispositivo.",
              "Si conviertes en receta una nota, un texto o un post, Musgo usa el modelo de Apple Intelligence que funciona dentro de tu dispositivo. El contenido no se envía a Apple, a Normal Things Company ni a nadie más.",
              "Sin cuenta, tus recetas se quedan en tu dispositivo. Con cuenta, se sincronizan como el resto de tus cards.",
              "Musgo no guarda en sus registros el contenido de tus recetas ni sus enlaces.",
            ],
          },
          {
            title: "Qué no hace",
            list: [
              "No hay publicidad, seguimiento ni analítica. No vendemos ni compartimos tus datos.",
              "Las fotos y la cámara solo se usan cuando eliges añadir una imagen.",
            ],
          },
          {
            title: "Tus derechos",
            list: [
              "Puedes borrar tu cuenta desde la app: se borran tu usuario y todas tus cards e imágenes del servidor.",
              `Para acceder a tus datos, corregirlos, llevártelos o cualquier otra petición, escribe a ${STUDIO.email}.`,
              "Si no te atendemos bien, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).",
            ],
          },
          {
            title: "Cambios",
            body: ["Si esta política cambia, lo diremos en la app antes de que se aplique."],
          },
        ],
      },
      support: {
        faq: [
          {
            q: "¿Necesito una cuenta?",
            a: "No. Sin cuenta, Musgo funciona entero en tu dispositivo. La cuenta solo sirve para sincronizar entre dispositivos.",
          },
          {
            q: "¿Puedo traer lo que tengo en myMind?",
            a: "Sí. Exporta tu mente desde los ajustes de myMind y ábrela desde el botón de importar de la barra lateral de Musgo en el Mac.",
          },
          {
            q: "¿Por qué no puedo convertir algo en receta?",
            a: "Convertir una nota o un texto en receta necesita Apple Intelligence activado. Las recetas de webs que publican su receta en formato estándar funcionan en cualquier dispositivo.",
          },
          {
            q: "¿Cómo borro mi cuenta?",
            a: "Desde los ajustes de la app. Se borran tu usuario y todas tus cards e imágenes del servidor.",
          },
        ],
      },
    },
  },
  { slug: "guiso", name: "Guiso", kind: "Cocina", status: "en desarrollo" },
  { slug: "teckel", name: "Teckel", kind: "Música", status: "en desarrollo" },
  { slug: "mota", name: "Mota", kind: "Videojuego", status: "en desarrollo" },
];

export const withLanding = () => PRODUCTS.filter((p): p is Product & { landing: Landing } => !!p.landing);

export const getProduct = (slug: string) => withLanding().find((p) => p.slug === slug);
