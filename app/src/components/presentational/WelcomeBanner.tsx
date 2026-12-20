import { Gamepad2 } from "lucide-react";

export interface WelcomeBannerProps {
  title: string;
  subtitle: string;
  stores: string[];
}

export function WelcomeBanner({ title, subtitle, stores }: WelcomeBannerProps) {
  return (
    <section className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
      <div className="w-full rounded-2xl border border-white/10 bg-[#12161e]/75 p-10 shadow-2xl backdrop-blur-md">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-sky-400">
          <Gamepad2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-white">
          {title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-zinc-400">{subtitle}</p>
        <ul
          className="mt-8 flex flex-wrap items-center justify-center gap-2"
          aria-label="Tiendas soportadas"
        >
          {stores.map((store) => (
            <li
              key={store}
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-xs text-zinc-300"
            >
              {store}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
