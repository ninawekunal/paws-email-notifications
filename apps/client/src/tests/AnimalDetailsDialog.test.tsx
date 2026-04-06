jest.mock("../controllers/apiClient", () => ({
  useApiBaseUrl: () => "/api",
}));

jest.mock("../controllers/animals.controller", () => ({
  getAnimal: jest.fn(),
}));

import { fireEvent, screen } from "@testing-library/react";
import { getAnimal } from "../controllers/animals.controller";
import AnimalDetailsDialog from "../components/AnimalDetailsDialog";
import { createAnimal, createDeferred } from "../test/fixtures";
import { renderWithProviders } from "../test/renderWithProviders";

const getAnimalMock = getAnimal as jest.MockedFunction<typeof getAnimal>;

describe("AnimalDetailsDialog", () => {
  beforeEach(() => {
    getAnimalMock.mockReset();
  });

  it("does not fetch animal details when the dialog is closed", () => {
    renderWithProviders(
      <AnimalDetailsDialog animalId="" open={false} onClose={jest.fn()} />,
    );

    expect(getAnimalMock).not.toHaveBeenCalled();
  });

  it("renders the loading state and allows closing the dialog", async () => {
    const deferred = createDeferred<ReturnType<typeof createAnimal>>();
    const onClose = jest.fn();
    getAnimalMock.mockReturnValueOnce(deferred.promise);

    renderWithProviders(
      <AnimalDetailsDialog animalId="animal-1" open onClose={onClose} />,
    );

    expect(await screen.findByText("Loading animal details")).toBeInTheDocument();
    expect(
      screen.getByText("Fetching the latest record from the database."),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close animal details" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("renders the full animal details view", async () => {
    getAnimalMock.mockResolvedValueOnce(
      createAnimal({
        id: "animal-2",
        name: "Hazel",
        status: "open",
      }),
    );

    renderWithProviders(
      <AnimalDetailsDialog animalId="animal-2" open onClose={jest.fn()} />,
    );

    expect(await screen.findByText("Hazel")).toBeInTheDocument();
    expect(screen.getByText("CAT · animal-2")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Hazel" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open PAWS listing" })).toHaveAttribute(
      "href",
      "https://example.com/paws/miso",
    );
    expect(screen.getByText("Yes")).toBeInTheDocument();
  });

  it("renders fallbacks when image and metadata are missing", async () => {
    getAnimalMock.mockResolvedValueOnce(
      createAnimal({
        age: undefined,
        breed: undefined,
        description: undefined,
        firstSeenAt: undefined,
        imageUrl: undefined,
        lastSeenAt: undefined,
        location: undefined,
        sourceUrl: undefined,
        spayedNeutered: false,
        status: "unlisted",
      }),
    );

    renderWithProviders(
      <AnimalDetailsDialog animalId="animal-1" open onClose={jest.fn()} />,
    );

    expect(await screen.findByText("No image available")).toBeInTheDocument();
    expect(
      screen.getByText("No description has been saved for this animal yet."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Open PAWS listing" })).not.toBeInTheDocument();
    expect(screen.getByText("No")).toBeInTheDocument();
    expect(screen.getAllByText("Not available").length).toBeGreaterThan(0);
    expect(screen.queryByText("Seattle")).not.toBeInTheDocument();
  });

  it("renders the not-found state when no record is returned", async () => {
    getAnimalMock.mockResolvedValueOnce(null as never);

    renderWithProviders(
      <AnimalDetailsDialog animalId="animal-1" open onClose={jest.fn()} />,
    );

    expect(
      await screen.findByText("This animal could not be found in the database."),
    ).toBeInTheDocument();
  });

  it.each(["pending", "adopted", "archived"])(
    "renders the %s status chip branch",
    async (status) => {
      getAnimalMock.mockResolvedValueOnce(
        createAnimal({
          id: `animal-${status}`,
          status: status as never,
        }),
      );

      renderWithProviders(
        <AnimalDetailsDialog
          animalId={`animal-${status}`}
          open
          onClose={jest.fn()}
        />,
      );

      expect(await screen.findByText(status)).toBeInTheDocument();
    },
  );
});
