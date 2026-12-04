"use client";

import { Pause, Play } from "lucide-react";
import type { StaticImageData } from "next/image";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

/** "loading" hasta saber si arrancó; luego sigue los eventos reales del video. */
type Status = "off" | "loading" | "playing" | "paused";

/** El video solo se descarga en pantallas anchas, sin movimiento reducido ni ahorro de datos. */
export function videoAllowed({
  wide,
  reducedMotion,
  saveData,
}: {
  wide: boolean;
  reducedMotion: boolean;
  saveData: boolean;
}): boolean {
  return wide && !reducedMotion && !saveData;
}

/**
 * Fondo del hero: foto inmediata (LCP) y video encima cuando conviene cargarlo.
 * El video solo se descarga en pantallas ≥ 768 px, sin "ahorro de datos" y sin movimiento
 * reducido. Se muestra cuando de verdad se reproduce: si el navegador bloquea el autoplay,
 * queda la foto y el botón ofrece reproducirlo. Botón de pausa siempre (WCAG 2.2.2).
 */
export function HeroVideo({
  src,
  poster,
  alt,
}: {
  src: string;
  poster: StaticImageData;
  alt: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<Status>("off");
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection;
    const allowed = videoAllowed({
      wide: window.matchMedia("(min-width: 768px)").matches,
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      saveData: connection?.saveData === true,
    });
    if (allowed) setStatus("loading");
  }, []);

  // El atributo autoplay no basta en todos los casos (React no escribe el atributo
  // `muted`, y algunos navegadores lo exigen): se pide la reproducción explícitamente.
  useEffect(() => {
    const video = videoRef.current;
    if (status !== "loading" || !video) return;
    video.muted = true;
    video.play().catch(() => setStatus("paused"));
  }, [status]);

  function toggle() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => setStatus("paused"));
    else video.pause();
  }

  return (
    <>
      <Image
        src={poster}
        alt={alt}
        fill
        priority
        placeholder="blur"
        sizes="100vw"
        className="-z-20 object-cover"
      />
      {status !== "off" && (
        <video
          ref={videoRef}
          className={`absolute inset-0 -z-20 size-full object-cover transition-opacity duration-1000 ${
            shown ? "opacity-100" : "opacity-0"
          }`}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          onPlaying={() => {
            setShown(true);
            setStatus("playing");
          }}
          onPause={() => setStatus("paused")}
        >
          <source src={src} type="video/mp4" />
        </video>
      )}
      {(status === "playing" || status === "paused") && (
        <VideoToggle playing={status === "playing"} onToggle={toggle} />
      )}
    </>
  );
}

/** Botón de pausa y reproducción del video de fondo (WCAG 2.2.2). */
function VideoToggle({ playing, onToggle }: { playing: boolean; onToggle: () => void }) {
  const t = useTranslations("Common");
  const Icon = playing ? Pause : Play;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={playing ? t("pauseVideo") : t("playVideo")}
      className="glass absolute top-24 right-5 z-20 flex size-11 items-center justify-center rounded-full text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 lg:top-28 lg:right-8"
    >
      <Icon className="size-4" fill="currentColor" />
    </button>
  );
}
