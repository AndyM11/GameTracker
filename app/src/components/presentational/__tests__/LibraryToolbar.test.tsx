import { fireEvent, render, screen } from "@testing-library/react";
import { LibraryToolbar } from "@/components/presentational/LibraryToolbar";

describe("LibraryToolbar", () => {
  it("emits search, status filter, and sort changes", () => {
    const onSearchChange = jest.fn();
    const onStatusChange = jest.fn();
    const onSortChange = jest.fn();

    render(
      <LibraryToolbar
        search=""
        selectedStatus="ALL"
        sort="recent"
        resultsCount={5}
        onSearchChange={onSearchChange}
        onStatusChange={onStatusChange}
        onSortChange={onSortChange}
      />,
    );

    expect(screen.getByText("5 juegos")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Buscar juego"), {
      target: { value: "Portal" },
    });
    expect(onSearchChange).toHaveBeenCalledWith("Portal");

    fireEvent.click(screen.getByRole("button", { name: "Completado 100%" }));
    expect(onStatusChange).toHaveBeenCalledWith("PERFECT");

    fireEvent.change(screen.getByLabelText("Ordenar juegos"), {
      target: { value: "hours" },
    });
    expect(onSortChange).toHaveBeenCalledWith("hours");
  });
});
