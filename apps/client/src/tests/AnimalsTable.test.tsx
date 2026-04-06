jest.mock("../controllers/apiClient", () => ({
  useApiBaseUrl: () => "/api",
}));

jest.mock("../controllers/animals.controller", () => ({
  getAnimal: jest.fn(),
}));

import type { Animal } from "@paws/contracts";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { getAnimal } from "../controllers/animals.controller";
import { AnimalsTable } from "../components/AnimalsTable";
import { createAnimal, createDeferred } from "../test/fixtures";
import { renderWithProviders } from "../test/renderWithProviders";

const getAnimalMock = getAnimal as jest.MockedFunction<typeof getAnimal>;

describe("AnimalsTable", () => {
  beforeEach(() => {
    getAnimalMock.mockReset();
  });

  it("sorts rows by last seen date, marks the selected row, and delegates selection", () => {
    const animals: Animal[] = [
      createAnimal({
        id: "animal-older",
        lastSeenAt: "2026-04-01T12:00:00.000Z",
        name: "Older",
        status: "open",
      }),
      createAnimal({
        id: "animal-newest",
        lastSeenAt: "2026-04-04T12:00:00.000Z",
        name: "Newest",
        status: "pending",
      }),
      createAnimal({
        id: "animal-unlisted",
        lastSeenAt: "2026-04-03T12:00:00.000Z",
        name: "Unlisted",
        status: "unlisted",
      }),
      createAnimal({
        id: "animal-missing-time",
        lastSeenAt: undefined,
        name: "Mystery",
        status: "adopted",
      }),
    ];
    const onSelectAnimal = jest.fn();

    renderWithProviders(
      <AnimalsTable
        animals={animals}
        emptyMessage="Nothing to show."
        isLoading={false}
        onSelectAnimal={onSelectAnimal}
        selectedAnimalId="animal-unlisted"
      />,
    );

    const rows = screen
      .getAllByRole("row")
      .slice(1)
      .map((row) => row.textContent ?? "");

    expect(rows[0]).toContain("Newest");
    expect(rows[1]).toContain("Unlisted");
    expect(rows[2]).toContain("Older");
    expect(rows[3]).toContain("Mystery");
    expect(screen.getByText("Unlisted").closest("tr")).toHaveAttribute(
      "aria-selected",
      "true",
    );

    fireEvent.click(screen.getByText("Newest"));

    expect(onSelectAnimal).toHaveBeenCalledWith("animal-newest");
  });

  it("renders breed and location fallbacks while still delegating selection", () => {
    const onSelectAnimal = jest.fn();

    renderWithProviders(
      <AnimalsTable
        animals={[
          createAnimal({
            breed: undefined,
            id: "animal-fallbacks",
            lastSeenAt: undefined,
            location: undefined,
            name: "Fallback Cat",
          }),
        ]}
        emptyMessage="Nothing to show."
        isLoading={false}
        onSelectAnimal={onSelectAnimal}
      />,
    );

    expect(screen.getByText("Breed not available")).toBeInTheDocument();
    expect(screen.getByText("Not listed")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Fallback Cat"));

    expect(onSelectAnimal).toHaveBeenCalledWith("animal-fallbacks");
  });

  it("renders loading skeleton rows while data is pending", () => {
    const { container } = renderWithProviders(
      <AnimalsTable
        animals={[]}
        emptyMessage="Nothing to show."
        isLoading
      />,
    );

    expect(container.querySelectorAll(".MuiSkeleton-root").length).toBeGreaterThan(0);
  });

  it("renders the empty state when there are no animals", () => {
    renderWithProviders(
      <AnimalsTable
        animals={[]}
        emptyMessage="No animals have been synced yet."
        isLoading={false}
      />,
    );

    expect(screen.getByText("No animals found")).toBeInTheDocument();
    expect(screen.getByText("No animals have been synced yet.")).toBeInTheDocument();
  });

  it("opens the lazy animal details dialog when no selection handler is provided", async () => {
    const deferred = createDeferred<Animal>();
    getAnimalMock.mockReturnValueOnce(deferred.promise);

    renderWithProviders(
      <AnimalsTable
        animals={[createAnimal({ id: "animal-dialog", name: "Dialog Cat" })]}
        emptyMessage="Nothing to show."
        isLoading={false}
      />,
    );

    fireEvent.click(screen.getByText("Dialog Cat"));

    expect(await screen.findByText("Loading animal details")).toBeInTheDocument();

    deferred.resolve(
      createAnimal({
        id: "animal-dialog",
        name: "Dialog Cat",
      }),
    );

    expect(await screen.findByRole("button", { name: "Close animal details" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close animal details" }));

    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: "Close animal details" }),
      ).not.toBeInTheDocument();
    });
  });
});
