jest.mock("../components/AnimalDetailsPanel", () => ({
  AnimalDetailsPanel: ({ animalId }: { animalId: string | null }) => (
    <div data-testid="drawer-panel">{animalId ?? "none"}</div>
  ),
}));

import { fireEvent, screen } from "@testing-library/react";
import { AnimalDetailsDrawer } from "../components/AnimalDetailsDrawer";
import { renderWithProviders } from "../test/renderWithProviders";

describe("AnimalDetailsDrawer", () => {
  it("renders the drawer content and closes when the back button is clicked", () => {
    const onClose = jest.fn();

    renderWithProviders(
      <AnimalDetailsDrawer animalId="animal-1" onClose={onClose} open />,
    );

    expect(screen.getByText("Animal details")).toBeInTheDocument();
    expect(screen.getByText("Full listing details load only after you open an animal.")).toBeInTheDocument();
    expect(screen.getByTestId("drawer-panel")).toHaveTextContent("animal-1");

    fireEvent.click(screen.getByRole("button", { name: "Back to animals" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("stays closed when there is no selected animal", () => {
    renderWithProviders(
      <AnimalDetailsDrawer animalId={null} onClose={jest.fn()} open />,
    );

    expect(screen.getByTestId("drawer-panel")).toHaveTextContent("none");
  });
});
