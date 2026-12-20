import { fireEvent, render, screen } from "@testing-library/react";
import {
  AchievementsSection,
  type AchievementViewItem,
} from "@/components/presentational/AchievementsSection";

const sampleAchievements: AchievementViewItem[] = [
  {
    id: "a1",
    apiName: "ACH_ESCAPE",
    name: "First Escape",
    description: "Clear a run",
    iconUrl: "https://cdn/escape-color.jpg",
    iconGrayUrl: "https://cdn/escape-gray.jpg",
    unlocked: true,
    unlockedAt: "2026-01-12T00:00:00.000Z",
  },
  {
    id: "a2",
    apiName: "ACH_END",
    name: "True Ending",
    description: "Finish the story",
    iconUrl: "https://cdn/end-color.jpg",
    iconGrayUrl: "https://cdn/end-gray.jpg",
    unlocked: false,
    unlockedAt: null,
  },
];

describe("AchievementsSection", () => {
  it("returns null when game has no achievements", () => {
    const { container } = render(
      <AchievementsSection achievements={[]} onToggleAchievement={jest.fn()} />,
    );

    expect(container.firstChild).toBeNull();
  });

  it("renders unlocked achievements in color and locked ones in gray, supports filters and toggling", () => {
    const onToggleAchievement = jest.fn();

    render(
      <AchievementsSection
        achievements={sampleAchievements}
        onToggleAchievement={onToggleAchievement}
      />,
    );

    expect(screen.getByText("1 / 2 — 50%")).toBeInTheDocument();

    const unlockedImg = screen.getByAltText("First Escape");
    const lockedImg = screen.getByAltText("True Ending");
    expect(unlockedImg).toHaveAttribute("src", "https://cdn/escape-color.jpg");
    expect(lockedImg).toHaveAttribute("src", "https://cdn/end-gray.jpg");

    const unlockedCard = unlockedImg.closest("[data-achievement-card]")!;
    const lockedCard = lockedImg.closest("[data-achievement-card]")!;
    expect(unlockedCard).toHaveAttribute("data-unlocked", "true");
    expect(lockedCard).toHaveAttribute("data-unlocked", "false");

    fireEvent.click(lockedCard);
    expect(onToggleAchievement).toHaveBeenCalledWith("a2", true);

    fireEvent.click(screen.getByRole("button", { name: "Desbloqueados" }));
    expect(screen.getByText("First Escape")).toBeInTheDocument();
    expect(screen.queryByText("True Ending")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Pendientes" }));
    expect(screen.queryByText("First Escape")).not.toBeInTheDocument();
    expect(screen.getByText("True Ending")).toBeInTheDocument();
  });

  it("renders non-interactive cards in readOnly mode", () => {
    render(<AchievementsSection achievements={sampleAchievements} readOnly />);

    const unlockedImg = screen.getByAltText("First Escape");
    const card = unlockedImg.closest("[data-achievement-card]")!;
    expect(card.tagName).toBe("DIV");
    expect(card).toHaveAttribute("data-unlocked", "true");
    expect(
      screen.queryByRole("button", { name: /First Escape/i }),
    ).not.toBeInTheDocument();
  });

  it("falls back to the Award icon when an achievement image fails to load", () => {
    render(
      <AchievementsSection
        achievements={sampleAchievements}
        onToggleAchievement={jest.fn()}
      />,
    );

    const lockedImg = screen.getByAltText("True Ending");
    fireEvent.error(lockedImg);

    expect(screen.queryByAltText("True Ending")).not.toBeInTheDocument();
    expect(screen.getByText("True Ending")).toBeInTheDocument();
  });
});
