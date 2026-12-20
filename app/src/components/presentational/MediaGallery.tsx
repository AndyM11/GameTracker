"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Image as ImageIcon, Play, X } from "lucide-react";
import type { OfficialVideo } from "@/lib/domain/game";

export interface MediaGalleryProps {
  title: string;
  screenshots: string[];
  videos: OfficialVideo[];
}

type ActiveMedia =
  | { type: "image"; index: number }
  | { type: "video"; video: OfficialVideo }
  | null;

// Pure presentational gallery for official screenshots and trailers with a lightbox modal.
export function MediaGallery({
  title,
  screenshots,
  videos,
}: MediaGalleryProps) {
  const [active, setActive] = useState<ActiveMedia>(null);

  if (screenshots.length === 0 && videos.length === 0) {
    return null;
  }

  const goPrev = () => {
    if (!active || active.type !== "image") return;
    setActive({
      type: "image",
      index: (active.index - 1 + screenshots.length) % screenshots.length,
    });
  };

  const goNext = () => {
    if (!active || active.type !== "image") return;
    setActive({
      type: "image",
      index: (active.index + 1) % screenshots.length,
    });
  };

  return (
    <section
      className="rounded-2xl border p-6 backdrop-blur-xl"
      style={{
        backgroundColor: "var(--game-surface, rgba(18, 22, 30, 0.72))",
        borderColor: "var(--game-border, rgba(255, 255, 255, 0.08))",
      }}
    >
      <div className="mb-4 flex items-center gap-2">
        <ImageIcon
          className="h-4 w-4"
          style={{ color: "var(--game-accent, #66c0f4)" }}
          aria-hidden="true"
        />
        <h2 className="text-base font-semibold text-white">Galería oficial</h2>
        <span className="font-mono text-xs text-zinc-500">
          {screenshots.length + videos.length}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {videos.map((video) => (
          <button
            key={video.videoUrl}
            type="button"
            onClick={() => setActive({ type: "video", video })}
            aria-label={`Ver video: ${video.name}`}
            className="group relative aspect-video overflow-hidden rounded-lg border border-white/10 bg-[#0d1016] text-left transition hover:border-[#66C0F4]/50"
          >
            {video.thumbnailUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={video.thumbnailUrl}
                alt={video.name}
                loading="lazy"
                className="h-full w-full object-cover opacity-80 transition group-hover:scale-105 group-hover:opacity-100"
              />
            ) : null}
            <div className="absolute inset-0 flex items-center justify-center bg-black/35 transition group-hover:bg-black/20">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-sm">
                <Play className="ml-0.5 h-4 w-4 fill-white" aria-hidden="true" />
              </span>
            </div>
            <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/85 to-transparent px-2.5 pb-1.5 pt-4 text-[11px] font-medium text-zinc-200">
              {video.name}
            </span>
          </button>
        ))}

        {screenshots.map((shotUrl, index) => (
          <button
            key={shotUrl}
            type="button"
            onClick={() => setActive({ type: "image", index })}
            aria-label={`Ver captura ${index + 1} de ${title}`}
            className="group relative aspect-video overflow-hidden rounded-lg border border-white/10 bg-[#0d1016] transition hover:border-[#66C0F4]/50"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={shotUrl}
              alt={`${title} captura ${index + 1}`}
              loading="lazy"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
          </button>
        ))}
      </div>

      {active ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visor de galería"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          onClick={() => setActive(null)}
        >
          <div
            className="relative w-full max-w-5xl overflow-hidden rounded-2xl border border-white/15 bg-[#0e1218] p-3 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActive(null)}
              aria-label="Cerrar visor"
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white transition hover:bg-black/85"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            {active.type === "image" ? (
              <div className="relative flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={screenshots[active.index]}
                  alt={`${title} captura ${active.index + 1}`}
                  className="max-h-[80vh] w-full rounded-xl object-contain"
                />
                {screenshots.length > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Captura anterior"
                      className="absolute left-2 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white transition hover:bg-black/85"
                    >
                      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Siguiente captura"
                      className="absolute right-2 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white transition hover:bg-black/85"
                    >
                      <ChevronRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </>
                ) : null}
              </div>
            ) : (
              <div className="space-y-2">
                <video
                  src={active.video.videoUrl}
                  poster={active.video.thumbnailUrl || undefined}
                  controls
                  autoPlay
                  className="max-h-[80vh] w-full rounded-xl bg-black"
                />
                <p className="px-2 pb-1 text-xs text-zinc-300">
                  {active.video.name}
                </p>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
