import { render, screen } from "@testing-library/react";
import { WelcomeBanner } from "@/components/presentational/WelcomeBanner";

describe("WelcomeBanner", () => {
  it("renderiza el titulo, subtitulo y las tiendas proporcionadas", () => {
    render(
      <WelcomeBanner
        title="Game Tracker"
        subtitle="Biblioteca personal de PC"
        stores={["Steam", "GOG"]}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Game Tracker" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Biblioteca personal de PC")).toBeInTheDocument();
    expect(screen.getByText("Steam")).toBeInTheDocument();
    expect(screen.getByText("GOG")).toBeInTheDocument();
  });
});
