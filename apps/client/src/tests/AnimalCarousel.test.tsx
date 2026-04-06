import { fireEvent, screen } from "@testing-library/react";
import { AnimalCarousel } from "../components/AnimalCarousel";
import { createAnimal } from "../test/fixtures";
import { renderWithProviders } from "../test/renderWithProviders";

describe("AnimalCarousel", () => {
  it("renders loading skeleton cards", () => {
    const { container } = renderWithProviders(
      <AnimalCarousel
        animals={[]}
        emptyMessage="Nothing to show."
        isLoading
        onSelectAnimal={jest.fn()}
      />,
      { withRouter: false },
    );

    expect(container.querySelectorAll(".MuiSkeleton-root").length).toBeGreaterThan(0);
  });

  it("renders the empty state when there are no animals", () => {
    renderWithProviders(
      <AnimalCarousel
        animals={[]}
        emptyMessage="No animals match."
        isLoading={false}
        onSelectAnimal={jest.fn()}
      />,
      { withRouter: false },
    );

    expect(screen.getByText("No animals found")).toBeInTheDocument();
    expect(screen.getByText("No animals match.")).toBeInTheDocument();
  });

  it("renders animal cards, highlights the selected one, and delegates selection", () => {
    const onSelectAnimal = jest.fn();

    renderWithProviders(
      <AnimalCarousel
        animals={[
          createAnimal({
            age: undefined,
            id: "animal-cat",
            name: "Miso",
            species: "cat",
            status: "open",
          }),
          createAnimal({
            id: "animal-dog",
            name: "Scout",
            species: "dog",
            status: "pending",
          }),
        ]}
        emptyMessage="No animals match."
        isLoading={false}
        onSelectAnimal={onSelectAnimal}
        selectedAnimalId="animal-dog"
      />,
      { withRouter: false },
    );

    expect(screen.getByRole("button", { name: /Miso/i })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByRole("button", { name: /Scout/i })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("Age unknown")).toBeInTheDocument();
    expect(screen.getByText("Pending")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Miso/i }));

    expect(onSelectAnimal).toHaveBeenCalledWith("animal-cat");
  });
});
