jest.mock("../controllers/apiClient", () => ({
  useApiBaseUrl: () => "/api",
}));

jest.mock("../controllers/animals.controller", () => ({
  getAnimal: jest.fn(),
}));

import type { Animal } from "@paws/contracts";
import { screen } from "@testing-library/react";
import { getAnimal } from "../controllers/animals.controller";
import { AnimalDetailsPanel } from "../components/AnimalDetailsPanel";
import { createAnimal, createDeferred } from "../test/fixtures";
import { renderWithProviders } from "../test/renderWithProviders";

const getAnimalMock = getAnimal as jest.MockedFunction<typeof getAnimal>;

describe("AnimalDetailsPanel", () => {
  beforeEach(() => {
    getAnimalMock.mockReset();
  });

  it("renders the empty state when no animal is selected", () => {
    renderWithProviders(<AnimalDetailsPanel animalId={null} />);

    expect(screen.getByText("Select an animal")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Choose a row from the table to load the stored photo, listing metadata, and timestamps.",
      ),
    ).toBeInTheDocument();
    expect(getAnimalMock).not.toHaveBeenCalled();
  });

  it("renders loading skeletons while the animal query is pending", () => {
    const deferred = createDeferred<Animal>();
    getAnimalMock.mockReturnValueOnce(deferred.promise);

    const { container } = renderWithProviders(<AnimalDetailsPanel animalId="animal-1" />);

    expect(getAnimalMock).toHaveBeenCalledWith("/api", "animal-1");
    expect(container.querySelectorAll(".MuiSkeleton-root").length).toBeGreaterThan(0);
  });

  it("renders the error message from thrown errors", async () => {
    getAnimalMock.mockRejectedValueOnce(new Error("Animal lookup failed"));

    renderWithProviders(<AnimalDetailsPanel animalId="animal-1" />);

    expect(await screen.findByText("Animal lookup failed")).toBeInTheDocument();
    expect(
      screen.getByText("Try selecting the row again after the next refresh."),
    ).toBeInTheDocument();
  });

  it("renders the generic error message for non-Error rejections", async () => {
    getAnimalMock.mockRejectedValueOnce("unexpected failure");

    renderWithProviders(<AnimalDetailsPanel animalId="animal-1" />);

    expect(
      await screen.findByText("The selected animal could not be loaded."),
    ).toBeInTheDocument();
  });

  it("renders an empty state when the animal no longer exists", async () => {
    getAnimalMock.mockResolvedValueOnce(null as never);

    renderWithProviders(<AnimalDetailsPanel animalId="animal-1" />);

    expect(await screen.findByText("Animal not found")).toBeInTheDocument();
    expect(
      screen.getByText(
        "The selected record is no longer available in the current database snapshot.",
      ),
    ).toBeInTheDocument();
  });

  it("renders animal details, links, and computed fact values", async () => {
    getAnimalMock.mockResolvedValueOnce(
      createAnimal({
        id: "animal-2",
        imageUrls: undefined,
        name: "Juniper",
      }),
    );

    renderWithProviders(<AnimalDetailsPanel animalId="animal-2" />);

    expect(await screen.findByText("Juniper")).toBeInTheDocument();
    expect(screen.getByText("CAT · animal-2")).toBeInTheDocument();
    expect(screen.getByText("Open for adoption")).toBeInTheDocument();
    expect(screen.getAllByText("Female").length).toBeGreaterThan(0);
    expect(screen.getByRole("img", { name: "Juniper" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open PAWS listing" })).toHaveAttribute(
      "href",
      "https://example.com/paws/miso",
    );
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("Yes")).toBeInTheDocument();
  });

  it("renders fallbacks when optional animal metadata is missing", async () => {
    getAnimalMock.mockResolvedValueOnce(
      createAnimal({
        age: undefined,
        color: undefined,
        description: undefined,
        firstSeenAt: undefined,
        imageUrl: undefined,
        imageUrls: undefined,
        lastSeenAt: undefined,
        location: undefined,
        sex: undefined,
        sourceUrl: undefined,
        spayedNeutered: false,
        status: "pending",
      }),
    );

    renderWithProviders(<AnimalDetailsPanel animalId="animal-1" />);

    expect(await screen.findByText("Adoption pending")).toBeInTheDocument();
    expect(screen.getByText("No photo stored yet")).toBeInTheDocument();
    expect(
      screen.getByText("No description has been saved for this animal yet."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Open PAWS listing" })).not.toBeInTheDocument();
    expect(screen.getByText("No")).toBeInTheDocument();
    expect(screen.getAllByText("Not available").length).toBeGreaterThan(0);
  });

  it.each([
    ["open" as Animal["status"], "Open for adoption"],
    ["pending" as Animal["status"], "Adoption pending"],
    ["unlisted" as Animal["status"], "No longer listed"],
    ["adopted" as Animal["status"], "Adopted"],
    ["mystery" as Animal["status"], "mystery"],
  ])("renders the %s status label branch", async (status, label) => {
    getAnimalMock.mockResolvedValueOnce(
      createAnimal({
        id: `animal-${String(status)}`,
        status,
      }),
    );

    renderWithProviders(<AnimalDetailsPanel animalId={`animal-${String(status)}`} />);

    expect(await screen.findByText(label)).toBeInTheDocument();
  });
});
