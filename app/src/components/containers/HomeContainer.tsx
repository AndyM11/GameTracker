import { WelcomeBanner } from "@/components/presentational/WelcomeBanner";

const DEFAULT_PC_STORES = [
  "Steam",
  "Epic Games",
  "GOG",
  "Xbox / Game Pass",
  "EA",
  "Ubisoft",
];

export function HomeContainer() {
  return (
    <main>
      <WelcomeBanner
        title="Game Tracker"
        subtitle="Entorno base listo con Next.js, TypeScript, Prisma (SQLite), Jest y Playwright."
        stores={DEFAULT_PC_STORES}
      />
    </main>
  );
}
