import { fireEvent, screen } from "@testing-library/react";
import { SubscriberAnimalsDialog } from "../components/SubscriberAnimalsDialog";
import {
  createAnimal,
  createSubscriber,
  createSubscriberNotificationStatus,
  createSubscriberPreferences,
} from "../test/fixtures";
import { renderWithProviders } from "../test/renderWithProviders";

describe("SubscriberAnimalsDialog", () => {
  it("renders loading skeleton rows and disables saving when no subscriber is selected", () => {
    renderWithProviders(
      <SubscriberAnimalsDialog
        animals={[]}
        isSaving={false}
        onClose={jest.fn()}
        onSave={jest.fn()}
        open
        subscriber={null}
      />,
    );

    expect(document.querySelectorAll(".MuiSkeleton-root").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Save animal access" })).toBeDisabled();
  });

  it("filters matching animals, updates manual selections, and saves the selected ids", () => {
    const onSave = jest.fn();
    const animals = [
      createAnimal({ id: "animal-open", name: "Bella", status: "open" }),
      createAnimal({ id: "animal-pending", name: "Archie", status: "pending" }),
      createAnimal({
        age: undefined,
        breed: undefined,
        id: "animal-no-details",
        location: undefined,
        name: "Ghost",
        status: "open",
      }),
      createAnimal({ id: "animal-unlisted", name: "Juniper", status: "unlisted" }),
      createAnimal({ id: "animal-adopted", name: "Mango", status: "adopted" }),
      createAnimal({ id: "animal-queued", name: "Olive", status: "open" }),
      createAnimal({ id: "animal-sending", name: "Poppy", status: "open" }),
      createAnimal({ id: "animal-mystery", name: "Riddle", status: "mystery" as never }),
      createAnimal({ id: "animal-not-sent", name: "Zuzu", status: "open" }),
    ];
    const subscriber = createSubscriber({
      animalNotificationStatuses: [
        createSubscriberNotificationStatus({
          animalId: "animal-open",
          deliveryStatus: "sent",
        }),
        createSubscriberNotificationStatus({
          animalId: "animal-pending",
          deliveryStatus: "failed",
        }),
        createSubscriberNotificationStatus({
          animalId: "animal-unlisted",
          deliveryStatus: "skipped",
        }),
        createSubscriberNotificationStatus({
          animalId: "animal-queued",
          deliveryStatus: "queued",
        }),
        createSubscriberNotificationStatus({
          animalId: "animal-sending",
          deliveryStatus: "sending",
        }),
      ],
      preferences: createSubscriberPreferences({
        species: "all",
        statuses: [],
      }),
      selectedAnimalIds: ["animal-open"],
    });

    renderWithProviders(
      <SubscriberAnimalsDialog
        animals={animals}
        isSaving={false}
        onClose={jest.fn()}
        onSave={onSave}
        open
        subscriber={subscriber}
      />,
    );

    expect(screen.getByText("9 animals shown")).toBeInTheDocument();
    expect(screen.getByText("1 animals selected")).toBeInTheDocument();
    expect(screen.getByText("Details unavailable")).toBeInTheDocument();
    expect(screen.getByText("Not listed")).toBeInTheDocument();
    expect(screen.getByText("sent")).toBeInTheDocument();
    expect(screen.getByText("failed")).toBeInTheDocument();
    expect(screen.getByText("skipped")).toBeInTheDocument();
    expect(screen.getByText("queued")).toBeInTheDocument();
    expect(screen.getByText("sending")).toBeInTheDocument();
    expect(screen.getAllByText("Not sent").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByText("Bella"));

    expect(screen.getByText("All matching animals currently allowed")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Search matching animals"), {
      target: { value: "Bella" },
    });

    expect(screen.getByText("1 animals shown")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Select visible" }));

    expect(screen.getByText("1 animals selected")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear manual list" }));

    expect(screen.getByText("All matching animals currently allowed")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Bella"));
    fireEvent.click(screen.getByRole("button", { name: "Save animal access" }));

    expect(onSave).toHaveBeenCalledWith(["animal-open"]);
  });

  it("shows the saving label while manual animal access is being persisted", () => {
    renderWithProviders(
      <SubscriberAnimalsDialog
        animals={[createAnimal({ id: "animal-1", name: "Bella" })]}
        isSaving
        onClose={jest.fn()}
        onSave={jest.fn()}
        open
        subscriber={createSubscriber()}
      />,
    );

    expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();
  });

  it("shows an empty-state message when no animals match the subscriber filters", () => {
    renderWithProviders(
      <SubscriberAnimalsDialog
        animals={[createAnimal({ species: "cat" })]}
        isSaving={false}
        onClose={jest.fn()}
        onSave={jest.fn()}
        open
        subscriber={createSubscriber({
          preferences: createSubscriberPreferences({
            species: "dog",
          }),
        })}
      />,
    );

    expect(screen.getByText("No animals match these filters")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Adjust the recipient filters first if you want more animals to be eligible here.",
      ),
    ).toBeInTheDocument();
  });
});
