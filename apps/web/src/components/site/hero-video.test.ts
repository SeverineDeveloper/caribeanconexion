import { describe, expect, it } from "vitest";
import { videoAllowed } from "./hero-video";

describe("videoAllowed: cuándo se descarga el video del hero", () => {
  const desktop = { wide: true, reducedMotion: false, saveData: false };

  it("en pantallas anchas sin restricciones, sí", () => {
    expect(videoAllowed(desktop)).toBe(true);
  });

  it("en móvil, no (se queda la foto)", () => {
    expect(videoAllowed({ ...desktop, wide: false })).toBe(false);
  });

  it("con movimiento reducido, no", () => {
    expect(videoAllowed({ ...desktop, reducedMotion: true })).toBe(false);
  });

  it("con ahorro de datos, no", () => {
    expect(videoAllowed({ ...desktop, saveData: true })).toBe(false);
  });
});
