import type { Metadata } from "next";
import { Footer, Header } from "@/components/chrome";
import { LegalDoc } from "@/components/legal-doc";
import { STUDIO } from "@/lib/site";

export const metadata: Metadata = { title: "Aviso legal" };

export default function LegalPage() {
  return (
    <>
      <Header />
      <main>
        <LegalDoc
          eyebrow={STUDIO.name}
          title="Aviso legal"
          sections={[
            {
              title: "Titular",
              list: [
                `Titular: ${STUDIO.owner}`,
                `NIF: ${STUDIO.taxId}`,
                `Domicilio: ${STUDIO.address}`,
                `Correo: ${STUDIO.email}`,
              ],
            },
            {
              title: "Esta web",
              body: [
                "Esta web presenta el estudio y sus productos. No usa cookies, no tiene analítica y no recoge datos personales. Si nos escribes por correo, usamos tu dirección solo para contestarte.",
              ],
            },
            {
              title: "Productos",
              body: [
                "Cada producto tiene su propia política de privacidad, enlazada desde su página. Es la que se aplica a los datos que maneja esa aplicación.",
              ],
            },
            {
              title: "Propiedad intelectual",
              body: [
                "Los nombres, logotipos, textos e imágenes de esta web son de su titular, salvo que se indique otra cosa.",
              ],
            },
          ]}
        />
      </main>
      <Footer />
    </>
  );
}
