import { fireEvent, screen } from "@testing-library/react";
import { SubscribersTable } from "../components/SubscribersTable";
import {
  createAnimal,
  createSubscriber,
  createSubscriberNotificationStatus,
  createSubscriberPreferences,
} from "../test/fixtures";
import { renderWithProviders } from "../test/renderWithProviders";

describe("SubscribersTable", () => {
  it("renders loading skeleton rows", () => {
    const { container } = renderWithProviders(
      <SubscribersTable
        emptyMessage="Nothing here."
        isLoading
        matchingAnimalCounts={{}}
        onEditFilters={jest.fn()}
        onManageAnimals={jest.fn()}
        subscribers={[]}
      />,
      { withRouter: false },
    );

    expect(container.querySelectorAll(".MuiSkeleton-root").length).toBeGreaterThan(0);
  });

  it("renders the empty state when there are no subscribers", () => {
    renderWithProviders(
      <SubscribersTable
        emptyMessage="Create a recipient first."
        isLoading={false}
        matchingAnimalCounts={{}}
        onEditFilters={jest.fn()}
        onManageAnimals={jest.fn()}
        subscribers={[]}
      />,
      { withRouter: false },
    );

    expect(screen.getByText("No recipients found")).toBeInTheDocument();
    expect(screen.getByText("Create a recipient first.")).toBeInTheDocument();
  });

  it("sorts subscribers, summarizes their preferences, and triggers row actions", () => {
    const onEditFilters = jest.fn();
    const onManageAnimals = jest.fn();
    const activeSubscriber = createSubscriber({
      email: "alpha@example.com",
      id: "subscriber-alpha",
      preferences: createSubscriberPreferences({
        sexes: ["female", "male"],
        species: "all",
        spayedNeutered: "no",
        statuses: ["open"],
      }),
      selectedAnimalIds: ["animal-1"],
      updatedAt: undefined,
    });
    const inactiveSubscriber = createSubscriber({
      active: false,
      email: "zeta@example.com",
      id: "subscriber-zeta",
      preferences: createSubscriberPreferences({
        ages: ["2 years"],
        breeds: ["Siamese", "Tabby"],
        locations: ["Seattle"],
        species: "cat",
        spayedNeutered: "yes",
        statuses: ["open", "adopted"],
      }),
      status: "bounced",
    });
    const pendingSubscriber = createSubscriber({
      email: "beta@example.com",
      id: "subscriber-beta",
      status: "pending_verification",
    });
    const unsubscribedSubscriber = createSubscriber({
      active: false,
      email: "gamma@example.com",
      id: "subscriber-gamma",
      status: "unsubscribed",
    });

    renderWithProviders(
      <SubscribersTable
        emptyMessage="Nothing here."
        isLoading={false}
        matchingAnimalCounts={{
          [activeSubscriber.id]: 4,
          [inactiveSubscriber.id]: 1,
          [pendingSubscriber.id]: 2,
          [unsubscribedSubscriber.id]: 0,
        }}
        onEditFilters={onEditFilters}
        onManageAnimals={onManageAnimals}
        subscribers={[
          inactiveSubscriber,
          pendingSubscriber,
          activeSubscriber,
          unsubscribedSubscriber,
        ]}
      />,
      { withRouter: false },
    );

    const rows = screen
      .getAllByRole("row")
      .slice(1)
      .map((row) => row.textContent ?? "");

    expect(rows[0]).toContain("alpha@example.com");
    expect(rows[1]).toContain("beta@example.com");
    expect(rows[2]).toContain("gamma@example.com");
    expect(rows[3]).toContain("zeta@example.com");
    expect(screen.getAllByText("All animals").length).toBeGreaterThan(0);
    expect(screen.getByText("2 breed filters")).toBeInTheDocument();
    expect(screen.getByText("1 age filters")).toBeInTheDocument();
    expect(screen.getByText("1 locations")).toBeInTheDocument();
    expect(screen.getByText(/Updated Unknown/)).toBeInTheDocument();
    expect(screen.getByText("4 animals match")).toBeInTheDocument();
    expect(screen.getByText("1 manually selected")).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: "Edit filters" })[0]);
    fireEvent.click(screen.getAllByRole("button", { name: "Choose animals" })[0]);

    expect(onEditFilters).toHaveBeenCalledWith(activeSubscriber);
    expect(onManageAnimals).toHaveBeenCalledWith(activeSubscriber);
  });

  it("shows lookup delivery statuses for a specific animal", () => {
    const lookupAnimal = createAnimal({ id: "animal-lookup", name: "Scout" });

    renderWithProviders(
      <SubscribersTable
        emptyMessage="Nothing here."
        isLoading={false}
        lookupAnimal={lookupAnimal}
        matchingAnimalCounts={{}}
        onEditFilters={jest.fn()}
        onManageAnimals={jest.fn()}
        subscribers={[
          createSubscriber({
            email: "sent@example.com",
            id: "subscriber-sent",
            animalNotificationStatuses: [
              createSubscriberNotificationStatus({
                animalId: "animal-lookup",
                deliveryStatus: "sent",
              }),
            ],
          }),
          createSubscriber({
            email: "failed@example.com",
            id: "subscriber-failed",
            animalNotificationStatuses: [
              createSubscriberNotificationStatus({
                animalId: "animal-lookup",
                deliveryStatus: "failed",
              }),
            ],
          }),
          createSubscriber({
            email: "queued@example.com",
            id: "subscriber-queued",
            animalNotificationStatuses: [
              createSubscriberNotificationStatus({
                animalId: "animal-lookup",
                deliveryStatus: "queued",
              }),
            ],
          }),
          createSubscriber({
            email: "sending@example.com",
            id: "subscriber-sending",
            animalNotificationStatuses: [
              createSubscriberNotificationStatus({
                animalId: "animal-lookup",
                deliveryStatus: "sending",
              }),
            ],
          }),
          createSubscriber({
            email: "skipped@example.com",
            id: "subscriber-skipped",
            animalNotificationStatuses: [
              createSubscriberNotificationStatus({
                animalId: "animal-lookup",
                deliveryStatus: "skipped",
              }),
            ],
          }),
          createSubscriber({
            email: "not-sent@example.com",
            id: "subscriber-not-sent",
            animalNotificationStatuses: [],
          }),
        ]}
      />,
      { withRouter: false },
    );

    expect(screen.getByText("sent")).toBeInTheDocument();
    expect(screen.getByText("failed")).toBeInTheDocument();
    expect(screen.getByText("queued")).toBeInTheDocument();
    expect(screen.getByText("sending")).toBeInTheDocument();
    expect(screen.getByText("skipped")).toBeInTheDocument();
    expect(screen.getAllByText("Not sent").length).toBeGreaterThan(0);
    expect(screen.getByText("No delivery recorded yet")).toBeInTheDocument();
  });
});
