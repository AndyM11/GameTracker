import { fireEvent, render, screen } from "@testing-library/react";
import { StoreSidebar } from "@/components/presentational/StoreSidebar";

describe("StoreSidebar", () => {
  it("renders store counts and emits store selection and Steam sync actions", () => {
    const onSelectStore = jest.fn();
    const onSyncSteam = jest.fn();

    render(
      <StoreSidebar
        selectedStore="ALL"
        storeCounts={{ STEAM: 41, GOG: 3 }}
        totalCount={44}
        syncing={false}
        syncMessage={null}
        onSelectStore={onSelectStore}
        onSyncSteam={onSyncSteam}
      />,
    );

    expect(screen.getByText("44")).toBeInTheDocument();
    expect(screen.getByText("41")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Steam/i }));
    expect(onSelectStore).toHaveBeenCalledWith("STEAM");

    fireEvent.click(screen.getByRole("button", { name: /Sincronizar Steam/i }));
    expect(onSyncSteam).toHaveBeenCalledTimes(1);
  });

  it("disables sync button and shows syncing label while active", () => {
    render(
      <StoreSidebar
        selectedStore="STEAM"
        storeCounts={{ STEAM: 41 }}
        totalCount={41}
        syncing
        syncMessage="Actualizando..."
        onSelectStore={jest.fn()}
        onSyncSteam={jest.fn()}
      />,
    );

    const button = screen.getByRole("button", { name: /Sincronizando/i });
    expect(button).toBeDisabled();
    expect(screen.getByText("Actualizando...")).toBeInTheDocument();
  });
});
