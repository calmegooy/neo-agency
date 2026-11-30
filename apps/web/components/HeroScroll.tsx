"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const INTRO_END = 4 + 16 / 30;
const OUTRO_START = 7 + 16 / 30;
const FALLBACK_DURATION = 286 / 30;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function HeroScroll() {
  const trackRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [seconds, setSeconds] = useState(0);
  const [duration, setDuration] = useState(FALLBACK_DURATION);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(media.matches);
    updatePreference();
    media.addEventListener("change", updatePreference);
    return () => media.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const track = trackRef.current;
      const video = videoRef.current;
      if (!track || !video) return;
      const travel = Math.max(1, track.offsetHeight - window.innerHeight);
      const progress = clamp(-track.getBoundingClientRect().top / travel);
      const target = Math.min(Math.max(0, duration - 0.04), progress * duration);
      if (video.readyState >= 1 && Math.abs(video.currentTime - target) > 0.035) {
        video.currentTime = target;
      }
      setSeconds(target);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [duration, reducedMotion]);

  const introOpacity = reducedMotion ? 1 : clamp((INTRO_END - seconds) / 0.9);
  const middleOpacity = reducedMotion ? 0 : Math.min(clamp((seconds - INTRO_END) / 0.52), clamp((OUTRO_START - seconds) / 0.5));
  const outroOpacity = reducedMotion ? 0 : clamp((seconds - OUTRO_START) / 0.65);
  return (
    <section ref={trackRef} className="hero-track" aria-label="Pengenalan Neo Agency">
      <div className="hero-pin">
        <video
          ref={videoRef}
          className="hero-video"
          src="/neo-hero-scrub.mp4"
          poster="/neo-hero-poster.jpg"
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || FALLBACK_DURATION)}
        />
        <div className="hero-readability" aria-hidden="true" />
        <div className="hero-middle-veil" aria-hidden="true" style={{ opacity: middleOpacity }} />
        <div className="hero-phase hero-intro page-width" style={{ opacity: introOpacity, pointerEvents: introOpacity > 0.55 ? "auto" : "none" }}>
          <div className="hero-copy">
            <p className="eyebrow">NEO AGENCY <span className="eyebrow-line" /> KONSULTASI KESEHATAN KARYAWAN</p>
            <h1>Kebutuhan<br /><em>lebih dulu.</em></h1>
            <p className="hero-lead">
              Konsultasi program asuransi kesehatan kumpulan terpadu untuk perusahaan. Menjembatani efisiensi
              anggaran bagi manajemen dan ketenangan proteksi medis cashless bagi seluruh anggota tim.
            </p>
            <div className="hero-actions">
              <Link className="button button-light" href="/kontak">Mulai konsultasi <ArrowUpRight size={18} /></Link>
              <Link className="button button-outline" href="/lacak">Lacak permintaan <ArrowUpRight size={18} /></Link>
            </div>
          </div>
        </div>
        <div className="hero-phase hero-middle" style={{ opacity: middleOpacity }} aria-hidden={middleOpacity < 0.05}>
          <img className="hero-brand-mark" src="/neo-logo-black.svg" alt="Neo Agency" />
          <h2>Satu layanan konsultasi,<br /><em>berawal dari kebutuhan.</em></h2>
        </div>
        <div className="hero-phase hero-outro" style={{ opacity: outroOpacity }} aria-hidden={outroOpacity < 0.05}>
          <p className="eyebrow">NEO AGENCY</p>
          <h2>Dari kebutuhan,<br />menjadi layanan yang <em>jelas.</em></h2>
          <span className="outro-rule" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
