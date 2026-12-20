import { fireEvent, render, screen } from "@testing-library/react";
import { StoreSidebar } from "@/components/presentational/StoreSidebar";

describe("StoreSidebar", () => {
  it("renders store counts and emits store selection", () => {
    const onSelectStore = jest.fn();

    render(
      <StoreSidebar
        selectedStore="ALL"
        storeCounts={{ STEAM: 41, GOG: 3 }}
        totalCount={44}
        syncing={false}
        syncMessage="Steam actualizado · 41 juegos"
        onSelectStore={onSelectStore}
      />,
    );

    expect(screen.getByText("44")).toBeInTheDocument();
    expect(screen.getByText("41")).toBeInTheDocument();
    expect(
      screen.getByText("Steam actualizado · 41 juegos"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Steam/i }));
    expect(onSelectStore).toHaveBeenCalledWith("STEAM");
    expect(
      screen.queryByRole("button", { name: /Sincronizar Steam/i }),
    ).not.toBeInTheDocument();
  });

  it("shows syncing indicator while automatic sync is running", () => {
    render(
      <StoreSidebar
        selectedStore="STEAM"
        storeCounts={{ STEAM: 41 }}
        totalCount={41}
        syncing
        syncMessage={null}
        onSelectStore={jest.fn()}
      />,
    );

    expect(screen.getByText("Sincronizando Steam...")).toBeInTheDocument();
  });
});
