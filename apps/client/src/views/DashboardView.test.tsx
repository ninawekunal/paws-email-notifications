jest.mock("../controllers/apiClient", () => ({
  useApiBaseUrl: () => "/api",
}));

jest.mock("../controllers/animalSync.controller", () => ({
  syncAnimals: jest.fn(),
}));

jest.mock("../hooks/useDashboardSummary", () => ({
  useDashboardSummary: jest.fn(),
}));

const overlaySpy = jest.fn(
  ({
    label,
    open,
    progress,
    subtitle,
  }: {
    label: string;
    open: boolean;
    progress: number;
    subtitle: string;
  }) =>
    open ? (
      <div data-testid="sync-overlay">
        {label}|{progress}|{subtitle}
      </div>
    ) : null,
);

jest.mock("../components/CenteredProgressOverlay", () => ({
  CenteredProgressOverlay: (props: Parameters<typeof overlaySpy>[0]) => overlaySpy(props),
}));

jest.mock("../components/PageHeader", () => ({
  PageHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
}));

import type { AnimalSyncResult } from "@paws/contracts";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { syncAnimals } from "../controllers/animalSync.controller";
import { useDashboardSummary } from "../hooks/useDashboardSummary";
import { DashboardView } from "./DashboardView";
import {
  createAnimal,
  createAnimalSyncResult,
  createDeferred,
  createScraperRule,
  createSubscriber,
} from "../test/fixtures";
import {
  createTestQueryClient,
  renderWithProviders,
} from "../test/renderWithProviders";

const syncAnimalsMock = syncAnimals as jest.MockedFunction<typeof syncAnimals>;
const useDashboardSummaryMock = useDashboardSummary as jest.MockedFunction<
  typeof useDashboardSummary
>;

function createSummaryState(options: {
  animalsData?: ReturnType<typeof createAnimal>[] | undefined;
  animalsPending?: boolean;
  scraperRulesData?: ReturnType<typeof createScraperRule>[] | undefined;
  scraperRulesPending?: boolean;
  subscribersData?: ReturnType<typeof createSubscriber>[] | undefined;
  subscribersPending?: boolean;
} = {}) {
  const animalsData = "animalsData" in options ? options.animalsData : [];
  const animalsPending = options.animalsPending ?? false;
  const scraperRulesData =
    "scraperRulesData" in options ? options.scraperRulesData : [createScraperRule()];
  const scraperRulesPending = options.scraperRulesPending ?? false;
  const subscribersData =
    "subscribersData" in options ? options.subscribersData : [createSubscriber()];
  const subscribersPending = options.subscribersPending ?? false;

  return {
    animals: {
      data: animalsData,
      isPending: animalsPending,
    },
    scraperRules: {
      data: scraperRulesData,
      isPending: scraperRulesPending,
    },
    subscribers: {
      data: subscribersData,
      isPending: subscribersPending,
    },
  } as unknown as ReturnType<typeof useDashboardSummary>;
}

describe("DashboardView", () => {
  beforeEach(() => {
    overlaySpy.mockClear();
    syncAnimalsMock.mockReset();
    useDashboardSummaryMock.mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("renders the high-level overview without the old animal list and detail panels", () => {
    useDashboardSummaryMock.mockReturnValue(
      createSummaryState({
        animalsData: [createAnimal(), createAnimal({ id: "animal-2" })],
        scraperRulesData: [createScraperRule()],
        subscribersData: [createSubscriber(), createSubscriber({ id: "subscriber-2" })],
      }),
    );

    renderWithProviders(<DashboardView />);

    expect(screen.getByRole("heading", { name: "Operations dashboard" })).toBeInTheDocument();
    expect(screen.getByText("Roster sync")).toBeInTheDocument();
    expect(screen.getByText("Account actions")).toBeInTheDocument();
    expect(screen.getByText("Update email address")).toBeInTheDocument();
    expect(screen.queryByText("Recent animal events")).not.toBeInTheDocument();
    expect(screen.queryByText("Selected animal")).not.toBeInTheDocument();
  });

  it("renders loading summary cards while summary queries are pending", () => {
    useDashboardSummaryMock.mockReturnValue(
      createSummaryState({
        animalsData: [],
        animalsPending: true,
        scraperRulesData: [],
        scraperRulesPending: true,
        subscribersData: [],
        subscribersPending: true,
      }),
    );

    renderWithProviders(<DashboardView />);

    expect(screen.getByRole("heading", { name: "Operations dashboard" })).toBeInTheDocument();
    expect(
      screen.queryByText("Track the current shelter roster that notifications fan out from."),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Account actions")).toBeInTheDocument();
  });

  it("falls back to zero counts when summary data is unavailable", () => {
    useDashboardSummaryMock.mockReturnValue(
      createSummaryState({
        animalsData: undefined,
        scraperRulesData: undefined,
        subscribersData: undefined,
      }),
    );

    renderWithProviders(<DashboardView />);

    expect(screen.getAllByText("0").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Roster sync")).toBeInTheDocument();
    expect(screen.getByText("Active rules")).toBeInTheDocument();
  });

  it("shows the full heavy-sync progress flow and refreshes the animals query", async () => {
    jest.useFakeTimers();
    useDashboardSummaryMock.mockReturnValue(
      createSummaryState({
        animalsData: [createAnimal()],
      }),
    );

    const deferred = createDeferred<AnimalSyncResult>();
    const queryClient = createTestQueryClient();
    const invalidateQueriesSpy = jest
      .spyOn(queryClient, "invalidateQueries")
      .mockResolvedValue(undefined);
    syncAnimalsMock.mockReturnValueOnce(deferred.promise);

    renderWithProviders(<DashboardView />, { queryClient });

    fireEvent.click(screen.getByRole("button", { name: "Sync animals" }));

    expect(screen.getByTestId("sync-overlay")).toHaveTextContent(
      "Checking PAWS for changes|14|Running the fast listing check before a full sync.",
    );

    act(() => {
      jest.advanceTimersByTime(700);
    });

    expect(screen.getByTestId("sync-overlay")).toHaveTextContent(
      "Comparing shelter records|34|Checking the latest PAWS listing against the animals already on file.",
    );

    act(() => {
      jest.advanceTimersByTime(1100);
    });

    expect(screen.getByTestId("sync-overlay")).toHaveTextContent(
      "Preparing full sync|62|If the fast check finds a delta, we fetch the heavier detail pages next.",
    );

    await act(async () => {
      deferred.resolve(createAnimalSyncResult({ message: "Heavy sync complete." }));
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(invalidateQueriesSpy).toHaveBeenCalledTimes(1);
    });

    expect(invalidateQueriesSpy).toHaveBeenNthCalledWith(1, { queryKey: ["animals"] });
    expect(screen.getByTestId("sync-overlay")).toHaveTextContent(
      "Animals synced|100|Heavy sync complete.",
    );
    expect(await screen.findByText("Heavy sync complete.")).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(700);
    });

    await waitFor(() => {
      expect(screen.queryByTestId("sync-overlay")).not.toBeInTheDocument();
    });
  });

  it("shows the no-change sync completion branch", async () => {
    useDashboardSummaryMock.mockReturnValue(
      createSummaryState({
        animalsData: [createAnimal()],
      }),
    );

    syncAnimalsMock.mockResolvedValueOnce(
      createAnimalSyncResult({
        hadChanges: false,
        message: "No changes detected.",
        ranHeavySync: false,
      }),
    );

    renderWithProviders(<DashboardView />, {
      queryClient: createTestQueryClient(),
    });

    fireEvent.click(screen.getByRole("button", { name: "Sync animals" }));

    await waitFor(() => {
      expect(screen.getByTestId("sync-overlay")).toHaveTextContent(
        "Animals already synced|100|No changes detected.",
      );
    });

    expect(await screen.findByText("No changes detected.")).toBeInTheDocument();
  });

  it("shows the specific error message when syncing throws an Error", async () => {
    useDashboardSummaryMock.mockReturnValue(
      createSummaryState({
        animalsData: [createAnimal()],
      }),
    );

    syncAnimalsMock.mockRejectedValueOnce(new Error("Network unavailable"));

    renderWithProviders(<DashboardView />);

    fireEvent.click(screen.getByRole("button", { name: "Sync animals" }));

    await waitFor(() => {
      expect(screen.getByTestId("sync-overlay")).toHaveTextContent(
        "Sync failed|100|Network unavailable",
      );
    });

    expect(await screen.findByText("Network unavailable")).toBeInTheDocument();
  });

  it("falls back to the generic error message for non-Error failures", async () => {
    useDashboardSummaryMock.mockReturnValue(
      createSummaryState({
        animalsData: [createAnimal()],
      }),
    );

    syncAnimalsMock.mockRejectedValueOnce("bad response");

    renderWithProviders(<DashboardView />);

    fireEvent.click(screen.getByRole("button", { name: "Sync animals" }));

    await waitFor(() => {
      expect(screen.getByTestId("sync-overlay")).toHaveTextContent(
        "Sync failed|100|Sync failed. Try again in a moment.",
      );
    });

    expect(
      await screen.findByText("Sync failed. Try again in a moment."),
    ).toBeInTheDocument();
  });

  it("clears the error toast from the snackbar close path and resets the overlay", async () => {
    jest.useFakeTimers();
    useDashboardSummaryMock.mockReturnValue(
      createSummaryState({
        animalsData: [createAnimal()],
      }),
    );

    syncAnimalsMock.mockRejectedValueOnce(new Error("Network unavailable"));

    renderWithProviders(<DashboardView />);

    fireEvent.click(screen.getByRole("button", { name: "Sync animals" }));

    await screen.findByText("Network unavailable");
    expect(screen.getAllByRole("alert")).toHaveLength(2);

    fireEvent.keyDown(document.body, { key: "Escape" });

    await waitFor(() => {
      expect(screen.getAllByRole("alert")).toHaveLength(1);
    });

    act(() => {
      jest.advanceTimersByTime(900);
    });

    await waitFor(() => {
      expect(screen.queryByTestId("sync-overlay")).not.toBeInTheDocument();
    });
  });

  it("allows dismissing a success toast from the alert close button", async () => {
    useDashboardSummaryMock.mockReturnValue(
      createSummaryState({
        animalsData: [createAnimal()],
      }),
    );

    syncAnimalsMock.mockResolvedValueOnce(
      createAnimalSyncResult({
        message: "Manual sync complete.",
      }),
    );

    renderWithProviders(<DashboardView />, {
      queryClient: createTestQueryClient(),
    });

    fireEvent.click(screen.getByRole("button", { name: "Sync animals" }));

    const toastMessage = await screen.findByText("Manual sync complete.");
    const toastAlert = toastMessage.closest('[role="alert"]');
    expect(toastAlert).toBeDefined();

    fireEvent.click(within(toastAlert as HTMLElement).getByRole("button", { name: /close/i }));

    await waitFor(() => {
      expect(screen.getAllByRole("alert")).toHaveLength(1);
    });
  });
});
