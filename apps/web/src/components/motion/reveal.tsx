"use client";

import { type CSSProperties, type ReactNode, useEffect, useState } from "react";

/*
 * Aparición al hacer scroll (docs/DESIGN.md §8).
 *
 * El HTML del servidor llega siempre visible: si el JavaScript tarda o falla, la página se
 * lee igual. Ya en el navegador, solo se ocultan los bloques que aún están por debajo de la
 * pantalla, y aparecen cuando su borde superior entra en el 85 % inferior. Lo que ya está a
 * la vista (o por encima, al recargar a mitad de página) se queda como llegó. Con
 * movimiento reducido no se oculta nada. La transición está en globals.css ([data-reveal]).
 */

type Phase = "static" | "hidden" | "shown";

/** Borde inferior de la zona de disparo, igual al `rootMargin` del observador. */
const TRIGGER = 0.85;
/** Escalonado entre elementos de un grupo, con tope para que las listas largas no esperen. */
const STAGGER_MS = 90;
const STAGGER_MAX = 8;
/**
 * Tras aparecer, el bloque vuelve a "static" y deja de tener transición y retraso propios
 * (si no, sus efectos hover heredarían el retraso). Cubre la transición más larga:
 * 0,7 s + 0,15 s de retraso, o 0,6 s + 8 × 90 ms de escalonado.
 */
const SETTLE_MS = 1500;

/**
 * Se oculta al cargar solo lo que aún está por debajo de la zona de disparo. Lo que ya se
 * ve, o quedó por encima (recarga a mitad de página), no se toca.
 */
export function startsHidden({
  top,
  viewportHeight,
  reducedMotion,
}: {
  top: number;
  viewportHeight: number;
  reducedMotion: boolean;
}): boolean {
  return !reducedMotion && top >= viewportHeight * TRIGGER;
}

/**
 * Devuelve un ref de función (sirve para cualquier etiqueta) y la fase actual.
 * `onHide` (una función estable, de módulo) prepara el elemento justo antes de ocultarlo.
 */
function useReveal(onHide?: (el: HTMLElement) => void) {
  const [el, setEl] = useState<HTMLElement | null>(null);
  const [phase, setPhase] = useState<Phase>("static");

  useEffect(() => {
    if (
      !el ||
      !startsHidden({
        top: el.getBoundingClientRect().top,
        viewportHeight: window.innerHeight,
        reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      })
    ) {
      return;
    }
    onHide?.(el);
    setPhase("hidden");
    let settle: number | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setPhase("shown");
        observer.disconnect();
        settle = window.setTimeout(() => setPhase("static"), SETTLE_MS);
      },
      { rootMargin: `0px 0px -${Math.round((1 - TRIGGER) * 100)}% 0px` },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      window.clearTimeout(settle);
    };
  }, [el, onHide]);

  return [setEl, phase] as const;
}

/** Aparece suavemente (fade + subida) al entrar en pantalla, una sola vez. */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  /** Retraso en segundos. */
  delay?: number;
}) {
  const [ref, phase] = useReveal();
  const style = delay ? ({ "--reveal-delay": `${delay}s` } as CSSProperties) : undefined;
  return (
    <div ref={ref} className={className} data-reveal={phase} style={style}>
      {children}
    </div>
  );
}

function staggerChildren(group: HTMLElement) {
  for (const [i, child] of Array.from(group.children).entries()) {
    if (child instanceof HTMLElement) {
      child.style.setProperty("--reveal-delay", `${Math.min(i, STAGGER_MAX) * STAGGER_MS}ms`);
    }
  }
}

type ListTag = "ul" | "ol" | "div";

/** Contenedor que escalona la aparición de sus RevealItem. */
export function RevealGroup({
  children,
  className,
  as: Tag = "ul",
}: {
  children: ReactNode;
  className?: string;
  as?: ListTag;
}) {
  const [ref, phase] = useReveal(staggerChildren);
  return (
    <Tag ref={ref} className={className} data-reveal-group={phase}>
      {children}
    </Tag>
  );
}

export function RevealItem({
  children,
  className,
  as: Tag = "li",
}: {
  children: ReactNode;
  className?: string;
  as?: "li" | "div";
}) {
  return (
    <Tag className={className} data-reveal-item="">
      {children}
    </Tag>
  );
}
