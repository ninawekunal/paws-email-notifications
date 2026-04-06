jest.mock("../controllers/apiClient", () => ({
  useApiBaseUrl: () => "/api",
}));

jest.mock("../controllers/animals.controller", () => ({
  getAnimals: jest.fn(),
}));

jest.mock("@mui/material/useMediaQuery", () => ({
  __esModule: true,
  default: jest.fn(),
}));

const filtersBarSpy = jest.fn(
  ({
    allAges,
    availableSpecies,
    availableStatuses,
    filteredCount,
    locations,
    onAgesChange,
    onLocationChange,
    onReset,
    onSearchTermChange,
    onSexesChange,
    onSpeciesChange,
    onStatusChange,
    totalCount,
    value,
  }: {
    allAges: string[];
    availableSpecies: Array<"cat" | "dog">;
    availableStatuses: Array<"open" | "pending" | "unlisted" | "adopted">;
    filteredCount: number;
    locations: string[];
    onAgesChange: (value: string[]) => void;
    onLocationChange: (value: string) => void;
    onReset: () => void;
    onSearchTermChange: (value: string) => void;
    onSexesChange: (value: string[]) => void;
    onSpeciesChange: (value: "" | "cat" | "dog") => void;
    onStatusChange: (value: "" | "open" | "pending" | "unlisted" | "adopted") => void;
    totalCount: number;
    value: {
      ages: string[];
      location: string;
      searchTerm: string;
      sexes: string[];
      species: "" | "cat" | "dog";
      status: "" | "open" | "pending" | "unlisted" | "adopted";
    };
  }) => (
    <div data-testid="filters-bar">
      <div data-testid="filters-counts">
        {filteredCount}/{totalCount}
      </div>
      <div data-testid="filters-locations">{locations.join(",")}</div>
      <div data-testid="filters-value">{JSON.stringify(value)}</div>
      <button type="button" onClick={() => onSearchTermChange("sea")}>
        Search sea
      </button>
      <button type="button" onClick={() => onSpeciesChange("dog")}>
        Filter dogs
      </button>
      <button type="button" onClick={() => onStatusChange("pending")}>
        Filter pending
      </button>
      <button type="button" onClick={() => onLocationChange("Seattle")}>
        Filter Seattle
      </button>
      <button type="button" onClick={onReset}>
        Reset filters
      </button>
    </div>
  ),
);

const carouselSpy = jest.fn(
  ({
    animals,
    onSelectAnimal,
    selectedAnimalId,
  }: {
    animals: Array<{ id: string }>;
    onSelectAnimal: (animalId: string) => void;
    selectedAnimalId?: string | null;
  }) => (
    <div data-testid="animal-carousel">
      <div data-testid="carousel-ids">{animals.map((animal) => animal.id).join(",")}</div>
      <div data-testid="carousel-selected">{selectedAnimalId ?? "none"}</div>
      <button type="button" onClick={() => onSelectAnimal(animals[0]?.id ?? "")}>
        Select first animal
      </button>
    </div>
  ),
);

const detailsPanelSpy = jest.fn(({ animalId }: { animalId: string | null }) => (
  <div data-testid="details-panel">{animalId ?? "none"}</div>
));

const drawerSpy = jest.fn(
  ({
    animalId,
    open,
  }: {
    animalId: string | null;
    open: boolean;
  }) => (
    <div data-testid="details-drawer">
      {String(open)}|{animalId ?? "none"}
    </div>
  ),
);

jest.mock("../components/PageHeader", () => ({
  PageHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
}));

jest.mock("../components/AnimalFiltersBar", () => ({
  AnimalFiltersBar: (props: Parameters<typeof filtersBarSpy>[0]) => filtersBarSpy(props),
}));

jest.mock("../components/AnimalCarousel", () => ({
  AnimalCarousel: (props: Parameters<typeof carouselSpy>[0]) => carouselSpy(props),
}));

jest.mock("../components/AnimalDetailsPanel", () => ({
  AnimalDetailsPanel: (props: Parameters<typeof detailsPanelSpy>[0]) => detailsPanelSpy(props),
}));

jest.mock("../components/AnimalDetailsDrawer", () => ({
  AnimalDetailsDrawer: (props: Parameters<typeof drawerSpy>[0]) => drawerSpy(props),
}));

import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import useMediaQuery from "@mui/material/useMediaQuery";
import { getAnimals } from "../controllers/animals.controller";
import { AnimalsView } from "./AnimalsView";
import { createAnimal } from "../test/fixtures";
import { renderWithProviders } from "../test/renderWithProviders";

const getAnimalsMock = getAnimals as jest.MockedFunction<typeof getAnimals>;
const useMediaQueryMock = useMediaQuery as jest.MockedFunction<typeof useMediaQuery>;

describe("AnimalsView", () => {
  beforeEach(() => {
    carouselSpy.mockClear();
    detailsPanelSpy.mockClear();
    drawerSpy.mockClear();
    filtersBarSpy.mockClear();
    getAnimalsMock.mockReset();
    useMediaQueryMock.mockReturnValue(false);
  });

  it("sorts animals, derives unique locations, and defaults the desktop selection to the newest filtered animal", async () => {
    getAnimalsMock.mockResolvedValueOnce([
      createAnimal({
        id: "animal-older",
        lastSeenAt: "2026-04-01T12:00:00.000Z",
        location: "Tacoma",
      }),
      createAnimal({
        id: "animal-newest",
        lastSeenAt: "2026-04-04T12:00:00.000Z",
        location: "Seattle",
      }),
      createAnimal({
        id: "animal-middle",
        lastSeenAt: "2026-04-03T12:00:00.000Z",
        location: "Seattle",
      }),
    ]);

    renderWithProviders(<AnimalsView />);

    await waitFor(() => {
      expect(screen.getByTestId("carousel-ids")).toHaveTextContent(
        "animal-newest,animal-middle,animal-older",
      );
    });

    expect(screen.getByTestId("filters-locations")).toHaveTextContent("Seattle,Tacoma");
    expect(screen.getByTestId("filters-counts")).toHaveTextContent("3/3");
    expect(screen.getByTestId("details-panel")).toHaveTextContent("animal-newest");
    expect(screen.getByTestId("details-drawer")).toHaveTextContent("false|animal-newest");
  });

  it("updates filters, narrows results, and resets back to the initial filter state", async () => {
    getAnimalsMock.mockResolvedValueOnce([
      createAnimal({
        age: "2 years",
        id: "animal-cat",
        lastSeenAt: "2026-04-03T12:00:00.000Z",
        location: "Seattle",
        species: "cat",
        status: "open",
      }),
      createAnimal({
        age: "4 years",
        id: "animal-dog",
        lastSeenAt: "2026-04-04T12:00:00.000Z",
        location: "Seattle",
        species: "dog",
        status: "pending",
      }),
      createAnimal({
        age: "1 year",
        id: "animal-other",
        lastSeenAt: "2026-04-02T12:00:00.000Z",
        location: "Tacoma",
        species: "dog",
        status: "open",
      }),
    ]);

    renderWithProviders(<AnimalsView />);

    await waitFor(() => {
      expect(screen.getByTestId("carousel-ids")).toHaveTextContent(
        "animal-dog,animal-cat,animal-other",
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Search sea" }));
    fireEvent.click(screen.getByRole("button", { name: "Filter dogs" }));
    fireEvent.click(screen.getByRole("button", { name: "Filter pending" }));
    fireEvent.click(screen.getByRole("button", { name: "Filter Seattle" }));

    expect(screen.getByTestId("carousel-ids")).toHaveTextContent("animal-dog");
    expect(screen.getByTestId("filters-value")).toHaveTextContent('"searchTerm":"sea"');
    expect(screen.getByTestId("filters-value")).toHaveTextContent('"species":"dog"');
    expect(screen.getByTestId("filters-value")).toHaveTextContent('"status":"pending"');
    expect(screen.getByTestId("filters-value")).toHaveTextContent('"location":"Seattle"');
    expect(screen.getByTestId("details-panel")).toHaveTextContent("animal-dog");

    fireEvent.click(screen.getByRole("button", { name: "Reset filters" }));

    expect(screen.getByTestId("filters-value")).toHaveTextContent(
      '{"ages":[],"location":"","searchTerm":"","sexes":[],"species":"","status":""}',
    );
    expect(screen.getByTestId("carousel-ids")).toHaveTextContent(
      "animal-dog,animal-cat,animal-other",
    );
  });

  it("keeps mobile selection empty until an animal is opened and uses the drawer instead of the side panel", async () => {
    useMediaQueryMock.mockReturnValue(true);
    getAnimalsMock.mockResolvedValueOnce([
      createAnimal({
        id: "animal-mobile",
        lastSeenAt: "2026-04-04T12:00:00.000Z",
      }),
    ]);

    renderWithProviders(<AnimalsView />);

    await waitFor(() => {
      expect(screen.getByTestId("carousel-selected")).toHaveTextContent("none");
    });

    expect(screen.queryByTestId("details-panel")).not.toBeInTheDocument();
    expect(screen.getByTestId("details-drawer")).toHaveTextContent("false|none");

    await act(async () => {
      const lastCarouselProps = carouselSpy.mock.lastCall?.[0];
      lastCarouselProps?.onSelectAnimal("animal-mobile");
    });

    await waitFor(() => {
      expect(screen.getByTestId("details-drawer")).toHaveTextContent("true|animal-mobile");
    });
  });

  it("clears the current selection when filters remove every animal", async () => {
    getAnimalsMock.mockResolvedValueOnce([
      createAnimal({
        id: "animal-only",
        lastSeenAt: "2026-04-04T12:00:00.000Z",
        location: "Tacoma",
        species: "cat",
        status: "open",
      }),
    ]);

    renderWithProviders(<AnimalsView />);

    await waitFor(() => {
      expect(screen.getByTestId("details-panel")).toHaveTextContent("animal-only");
    });

    fireEvent.click(screen.getByRole("button", { name: "Filter dogs" }));

    expect(screen.getByTestId("carousel-ids")).toHaveTextContent("");
    expect(screen.getByTestId("details-panel")).toHaveTextContent("none");
  });
});
