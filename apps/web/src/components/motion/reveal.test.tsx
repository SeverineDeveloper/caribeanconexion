import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Reveal, RevealGroup, RevealItem, startsHidden } from "./reveal";

// El HTML del servidor es lo que ve el visitante hasta que carga el JavaScript (y para
// siempre si falla o va lento). Nada puede llegar oculto ahí.
function serverHtml(node: React.ReactNode) {
  return renderToString(node);
}

describe("Reveal en el HTML del servidor", () => {
  it("muestra el contenido sin esperar al JavaScript", () => {
    const html = serverHtml(<Reveal>Hola</Reveal>);
    expect(html).toContain("Hola");
    expect(html).not.toMatch(/opacity:\s*0/);
  });

  it("muestra los elementos de un grupo sin esperar al JavaScript", () => {
    const html = serverHtml(
      <RevealGroup>
        <RevealItem>Uno</RevealItem>
        <RevealItem>Dos</RevealItem>
      </RevealGroup>,
    );
    expect(html).toContain("Uno");
    expect(html).toContain("Dos");
    expect(html).not.toMatch(/opacity:\s*0/);
  });

  it("conserva la etiqueta y las clases pedidas", () => {
    const html = serverHtml(
      <RevealGroup as="div" className="grid">
        <RevealItem as="div" className="card">
          x
        </RevealItem>
      </RevealGroup>,
    );
    expect(html).toMatch(/^<div[^>]*class="[^"]*grid/);
    expect(html).toMatch(/<div[^>]*class="[^"]*card/);
  });
});

describe("startsHidden: qué se oculta al cargar", () => {
  const viewport = 900;

  it("oculta lo que está por debajo de la zona de disparo", () => {
    expect(startsHidden({ top: 2000, viewportHeight: viewport, reducedMotion: false })).toBe(true);
  });

  it("no toca lo que ya está a la vista", () => {
    expect(startsHidden({ top: 300, viewportHeight: viewport, reducedMotion: false })).toBe(false);
  });

  it("no toca lo que quedó por encima al recargar a mitad de página", () => {
    expect(startsHidden({ top: -1500, viewportHeight: viewport, reducedMotion: false })).toBe(
      false,
    );
  });

  it("con movimiento reducido no oculta nada", () => {
    expect(startsHidden({ top: 2000, viewportHeight: viewport, reducedMotion: true })).toBe(false);
  });
});
