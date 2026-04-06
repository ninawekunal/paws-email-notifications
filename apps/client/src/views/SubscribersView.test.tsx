jest.mock("../controllers/apiClient", () => ({
  useApiBaseUrl: () => "/api",
}));

jest.mock("../controllers/animals.controller", () => ({
  getAnimals: jest.fn(),
}));

jest.mock("../controllers/subscribers.controller", () => ({
  createSubscriber: jest.fn(),
  getSubscribers: jest.fn(),
  updateSubscriberPreferences: jest.fn(),
  updateSubscriberSelectedAnimals: jest.fn(),
  getEmailTemplateConfig: jest.fn(),
  updateEmailTemplateConfig: jest.fn(),
  sendNotificationToSubscriber: jest.fn(),
  deleteSubscriber: jest.fn(),
}));

const subscribersTableSpy = jest.fn(
  ({
    lookupAnimal,
    onEditFilters,
    onManageAnimals,
    onSendNotification,
    onDeleteSubscriber,
    sendingNotificationFor,
    deletingSubscriberId,
    subscribers,
  }: {
    lookupAnimal?: { id: string } | null;
    onEditFilters: (subscriber: { email: string; id: string }) => void;
    onManageAnimals: (subscriber: { email: string; id: string }) => void;
    onSendNotification?: (subscriber: { email: string; id: string }) => Promise<void>;
    onDeleteSubscriber?: (subscriber: { email: string; id: string }) => Promise<void>;
    sendingNotificationFor?: string | null;
    deletingSubscriberId?: string | null;
    subscribers: Array<{ email: string; id: string }>;
  }) => (
    <div data-testid="subscribers-table">
      <div data-testid="subscriber-ids">{subscribers.map((subscriber) => subscriber.id).join(",")}</div>
      <div data-testid="lookup-animal">{lookupAnimal?.id ?? "none"}</div>
      <button type="button" onClick={() => onEditFilters(subscribers[0]!)}>Edit first filters</button>
      <button type="button" onClick={() => onManageAnimals(subscribers[0]!)}>Manage first animals</button>
      {onSendNotification && <button type="button" onClick={() => onSendNotification(subscribers[0]!)}>Send first notification</button>}
      {onDeleteSubscriber && <button type="button" onClick={() => onDeleteSubscriber(subscribers[0]!)}>Delete first subscriber</button>}
    </div>
  ),
);

const subscriberFiltersDialogSpy = jest.fn(
  ({
    onClose,
    onSave,
    open,
  }: {
    onClose: () => void;
    onSave: (preferences: {
      ages: string[];
      breeds: string[];
      locations: string[];
      sexes: string[];
      species: string;
      spayedNeutered: string;
      statuses: string[];
    }) => void;
    open: boolean;
  }) =>
    open ? (
      <>
        <button type="button" onClick={() => onSave(nextDialogPreferences)}>
          Save dialog filters
        </button>
        <button type="button" onClick={onClose}>
          Close dialog filters
        </button>
      </>
    ) : null,
);

const subscriberAnimalsDialogSpy = jest.fn(
  ({
    onClose,
    onSave,
    open,
  }: {
    onClose: () => void;
    onSave: (selectedAnimalIds: string[]) => void;
    open: boolean;
  }) =>
    open ? (
      <>
        <button type="button" onClick={() => onSave(nextDialogSelectedAnimalIds)}>
          Save dialog animals
        </button>
        <button type="button" onClick={onClose}>
          Close dialog animals
        </button>
      </>
    ) : null,
);

let nextDialogPreferences = {
  ages: [] as string[],
  breeds: [] as string[],
  locations: [] as string[],
  sexes: [] as string[],
  species: "cat",
  spayedNeutered: "any",
  statuses: ["open", "pending"] as string[],
};

let nextDialogSelectedAnimalIds = ["animal-1"];

jest.mock("../components/PageHeader", () => ({
  PageHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
}));

jest.mock("../components/SubscriberPreferencesEditor", () => ({
  SubscriberPreferencesEditor: ({
    onChange,
  }: {
    onChange: (preferences: {
      ages: string[];
      breeds: string[];
      locations: string[];
      sexes: string[];
      species: string;
      spayedNeutered: string;
      statuses: string[];
    }) => void;
  }) => (
    <button
      type="button"
      onClick={() =>
        onChange({
          ages: [],
          breeds: [],
          locations: [],
          sexes: [],
          species: "dog",
          spayedNeutered: "any",
          statuses: ["open", "pending"],
        })
      }
    >
      Update new recipient filters
    </button>
  ),
}));

jest.mock("../components/SubscribersTable", () => ({
  SubscribersTable: (props: Parameters<typeof subscribersTableSpy>[0]) => subscribersTableSpy(props),
}));

jest.mock("../components/SubscriberFiltersDialog", () => ({
  SubscriberFiltersDialog: (props: Parameters<typeof subscriberFiltersDialogSpy>[0]) =>
    subscriberFiltersDialogSpy(props),
}));

jest.mock("../components/SubscriberAnimalsDialog", () => ({
  SubscriberAnimalsDialog: (props: Parameters<typeof subscriberAnimalsDialogSpy>[0]) =>
    subscriberAnimalsDialogSpy(props),
}));

import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { getAnimals } from "../controllers/animals.controller";
import {
  createSubscriber as createSubscriberRequest,
  getSubscribers,
  updateSubscriberPreferences,
  updateSubscriberSelectedAnimals,
  getEmailTemplateConfig,
  updateEmailTemplateConfig,
  sendNotificationToSubscriber,
  deleteSubscriber,
} from "../controllers/subscribers.controller";
import { SubscribersView } from "./SubscribersView";
import {
  createAnimal,
  createSubscriber,
  createSubscriberPreferences,
} from "../test/fixtures";
import {
  createTestQueryClient,
  renderWithProviders,
} from "../test/renderWithProviders";

describe("SubscribersView", () => {
  const getAnimalsMock = getAnimals as jest.MockedFunction<typeof getAnimals>;
  const getSubscribersMock = getSubscribers as jest.MockedFunction<typeof getSubscribers>;
  const createSubscriberMock = createSubscriberRequest as jest.MockedFunction<
    typeof createSubscriberRequest
  >;
  const updateSubscriberPreferencesMock =
    updateSubscriberPreferences as jest.MockedFunction<typeof updateSubscriberPreferences>;
  const updateSubscriberSelectedAnimalsMock =
    updateSubscriberSelectedAnimals as jest.MockedFunction<typeof updateSubscriberSelectedAnimals>;
  const getEmailTemplateConfigMock = getEmailTemplateConfig as jest.MockedFunction<
    typeof getEmailTemplateConfig
  >;
  const updateEmailTemplateConfigMock = updateEmailTemplateConfig as jest.MockedFunction<
    typeof updateEmailTemplateConfig
  >;
  const sendNotificationToSubscriberMock = sendNotificationToSubscriber as jest.MockedFunction<
    typeof sendNotificationToSubscriber
  >;
  const deleteSubscriberMock = deleteSubscriber as jest.MockedFunction<typeof deleteSubscriber>;

  beforeEach(() => {
    createSubscriberMock.mockReset();
    getAnimalsMock.mockReset();
    getSubscribersMock.mockReset();
    getEmailTemplateConfigMock.mockReset();
    updateEmailTemplateConfigMock.mockReset();
    sendNotificationToSubscriberMock.mockReset();
    deleteSubscriberMock.mockReset();
    nextDialogPreferences = {
      ages: [],
      breeds: [],
      locations: [],
      sexes: [],
      species: "cat",
      spayedNeutered: "any",
      statuses: ["open", "pending"],
    };
    nextDialogSelectedAnimalIds = ["animal-1"];
    subscriberAnimalsDialogSpy.mockClear();
    subscriberFiltersDialogSpy.mockClear();
    subscribersTableSpy.mockClear();
    updateSubscriberPreferencesMock.mockReset();
    updateSubscriberSelectedAnimalsMock.mockReset();
  });

  it("validates blank recipient emails before creating a subscriber", async () => {
    getAnimalsMock.mockResolvedValueOnce([createAnimal()]);
    getSubscribersMock.mockResolvedValueOnce([createSubscriber()]);
    getEmailTemplateConfigMock.mockResolvedValueOnce({ catCount: 3, dogCount: 3 });

    renderWithProviders(<SubscribersView />);

    fireEvent.click(screen.getByRole("button", { name: "Add recipient" }));

    expect(await screen.findByText("Recipient email is required.")).toBeInTheDocument();
    expect(createSubscriberMock).not.toHaveBeenCalled();
  });

  it("creates a subscriber, refreshes data, and shows a success toast", async () => {
    const queryClient = createTestQueryClient();
    const invalidateQueriesSpy = jest
      .spyOn(queryClient, "invalidateQueries")
      .mockResolvedValue(undefined);

    getAnimalsMock.mockResolvedValue([createAnimal()]);
    getSubscribersMock.mockResolvedValue([createSubscriber()]);
    getEmailTemplateConfigMock.mockResolvedValue({ catCount: 3, dogCount: 3 });
    createSubscriberMock.mockResolvedValue(createSubscriber({ id: "subscriber-new" }));

    renderWithProviders(<SubscribersView />, { queryClient });

    fireEvent.change(screen.getByLabelText("Recipient email"), {
      target: { value: "new-recipient@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update new recipient filters" }));
    fireEvent.click(screen.getByRole("button", { name: "Add recipient" }));

    await waitFor(() => {
      expect(createSubscriberMock).toHaveBeenCalledWith("/api", {
        email: "new-recipient@example.com",
        preferences: expect.objectContaining({
          species: "dog",
        }),
      });
    });

    expect(invalidateQueriesSpy).toHaveBeenCalledWith({ queryKey: ["subscribers"] });
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({ queryKey: ["animals"] });
    expect(await screen.findByText("Recipient saved successfully.")).toBeInTheDocument();
  });

  it("filters the subscriber table and saves dialog changes", async () => {
    const animals = [
      createAnimal({
        age: "Adult",
        breed: "Tabby",
        id: "animal-1",
        location: "Tacoma",
        name: "Bella",
        status: "open",
      }),
      createAnimal({
        age: "Puppy",
        breed: "Beagle",
        id: "animal-2",
        location: "Seattle",
        name: "Mango",
        species: "dog",
        status: "pending",
      }),
    ];
    const alpha = createSubscriber({
      animalNotificationStatuses: [
        {
          animalId: "animal-1",
          deliveredAt: "2026-04-03T18:30:00.000Z",
          deliveryStatus: "sent",
          lastEventType: "ANIMAL_UPDATED",
        },
      ],
      email: "alpha@example.com",
      id: "subscriber-alpha",
      preferences: createSubscriberPreferences({
        species: "cat",
      }),
    });
    const beta = createSubscriber({
      email: "beta@example.com",
      id: "subscriber-beta",
      preferences: createSubscriberPreferences({
        species: "dog",
      }),
      status: "pending_verification",
    });

    getAnimalsMock.mockResolvedValue(animals);
    getSubscribersMock.mockResolvedValue([alpha, beta]);
    getEmailTemplateConfigMock.mockResolvedValue({ catCount: 3, dogCount: 3 });
    updateSubscriberPreferencesMock.mockResolvedValue(alpha);
    updateSubscriberSelectedAnimalsMock.mockResolvedValue(alpha);

    renderWithProviders(<SubscribersView />);

    await waitFor(() => {
      expect(screen.getByTestId("subscriber-ids")).toHaveTextContent(
        "subscriber-alpha,subscriber-beta",
      );
    });

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Recipient status" }));
    fireEvent.click(screen.getByRole("option", { name: "Active" }));

    expect(screen.getByTestId("subscriber-ids")).toHaveTextContent("subscriber-alpha");

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Recipient status" }));
    fireEvent.click(screen.getByRole("option", { name: "All statuses" }));

    expect(screen.getByTestId("subscriber-ids")).toHaveTextContent(
      "subscriber-alpha,subscriber-beta",
    );

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Animal type preference" }));
    fireEvent.click(screen.getByRole("option", { name: "Cats only" }));

    expect(screen.getByTestId("subscriber-ids")).toHaveTextContent("subscriber-alpha");

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Animal type preference" }));
    fireEvent.click(screen.getByRole("option", { name: "All preferences" }));

    expect(screen.getByTestId("subscriber-ids")).toHaveTextContent(
      "subscriber-alpha,subscriber-beta",
    );

    fireEvent.change(screen.getByLabelText("Search recipient"), {
      target: { value: "beta" },
    });

    expect(screen.getByTestId("subscriber-ids")).toHaveTextContent("subscriber-beta");

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Recipient status" }));
    fireEvent.click(screen.getByRole("option", { name: "Pending verification" }));

    expect(screen.getByTestId("subscriber-ids")).toHaveTextContent("subscriber-beta");

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Animal type preference" }));
    fireEvent.click(screen.getByRole("option", { name: "Dogs only" }));

    expect(screen.getByTestId("subscriber-ids")).toHaveTextContent("subscriber-beta");

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Animal delivery lookup" }));
    fireEvent.click(screen.getByRole("option", { name: "Bella (open)" }));

    fireEvent.change(screen.getByLabelText("Search recipient"), {
      target: { value: "" },
    });
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Recipient status" }));
    fireEvent.click(screen.getByRole("option", { name: "All statuses" }));
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Animal type preference" }));
    fireEvent.click(screen.getByRole("option", { name: "All preferences" }));

    expect(screen.getByTestId("lookup-animal")).toHaveTextContent("animal-1");
    expect(
      screen.getByText(
        "The table is currently showing whether each recipient has already received a notification for Bella.",
      ),
    ).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Lookup delivery status" }));
    fireEvent.click(screen.getByRole("option", { name: "Sent" }));

    expect(screen.getByTestId("subscriber-ids")).toHaveTextContent("subscriber-alpha");

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Lookup delivery status" }));
    fireEvent.click(screen.getByRole("option", { name: "Not sent" }));

    expect(screen.getByTestId("subscriber-ids")).toHaveTextContent("subscriber-beta");

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Animal delivery lookup" }));
    fireEvent.click(screen.getByRole("option", { name: "Any animal" }));

    expect(screen.getByTestId("lookup-animal")).toHaveTextContent("none");

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));

    expect(screen.getByTestId("subscriber-ids")).toHaveTextContent(
      "subscriber-alpha,subscriber-beta",
    );
    expect(screen.getByTestId("lookup-animal")).toHaveTextContent("none");

    fireEvent.click(screen.getByRole("button", { name: "Edit first filters" }));
    fireEvent.click(screen.getByRole("button", { name: "Save dialog filters" }));

    await waitFor(() => {
      expect(updateSubscriberPreferencesMock).toHaveBeenCalledWith(
        "/api",
        "subscriber-alpha",
        {
          preferences: expect.objectContaining({
            species: "cat",
          }),
        },
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Manage first animals" }));
    fireEvent.click(screen.getByRole("button", { name: "Save dialog animals" }));

    await waitFor(() => {
      expect(updateSubscriberSelectedAnimalsMock).toHaveBeenCalledWith(
        "/api",
        "subscriber-alpha",
        {
          selectedAnimalIds: ["animal-1"],
        },
      );
    });
  });

  it("ignores dialog save callbacks when no subscriber is currently selected", async () => {
    getAnimalsMock.mockResolvedValue([
      createAnimal({ age: "Adult", breed: "Tabby", location: "Tacoma" }),
      createAnimal({ age: "Young", breed: "Calico", location: "Seattle" }),
    ]);
    getSubscribersMock.mockResolvedValue([createSubscriber()]);
    getEmailTemplateConfigMock.mockResolvedValue({ catCount: 3, dogCount: 3 });

    renderWithProviders(<SubscribersView />);

    await waitFor(() => {
      expect(subscriberFiltersDialogSpy).toHaveBeenCalled();
      expect(subscriberAnimalsDialogSpy).toHaveBeenCalled();
    });

    const filterDialogProps = subscriberFiltersDialogSpy.mock.lastCall?.[0];
    const animalsDialogProps = subscriberAnimalsDialogSpy.mock.lastCall?.[0];

    expect(filterDialogProps).toBeDefined();
    expect(animalsDialogProps).toBeDefined();

    await filterDialogProps?.onSave(createSubscriberPreferences({ species: "dog" }));
    await animalsDialogProps?.onSave(["animal-1"]);

    expect(updateSubscriberPreferencesMock).not.toHaveBeenCalled();
    expect(updateSubscriberSelectedAnimalsMock).not.toHaveBeenCalled();
  });

  it("closes both subscriber dialogs through their onClose handlers", async () => {
    const alpha = createSubscriber({
      email: "alpha@example.com",
      id: "subscriber-alpha",
    });

    getAnimalsMock.mockResolvedValue([createAnimal({ id: "animal-1", name: "Bella" })]);
    getSubscribersMock.mockResolvedValue([alpha]);

    renderWithProviders(<SubscribersView />);

    await waitFor(() => {
      expect(screen.getByTestId("subscriber-ids")).toHaveTextContent("subscriber-alpha");
    });

    fireEvent.click(screen.getByRole("button", { name: "Edit first filters" }));
    expect(screen.getByRole("button", { name: "Close dialog filters" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close dialog filters" }));
    expect(screen.queryByRole("button", { name: "Close dialog filters" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Manage first animals" }));
    expect(screen.getByRole("button", { name: "Close dialog animals" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close dialog animals" }));
    expect(screen.queryByRole("button", { name: "Close dialog animals" })).not.toBeInTheDocument();
  });

  it("shows a generic error toast when creating a subscriber fails without an Error object", async () => {
    getAnimalsMock.mockResolvedValue([createAnimal()]);
    getSubscribersMock.mockResolvedValue([createSubscriber()]);
    createSubscriberMock.mockRejectedValueOnce("bad request");

    renderWithProviders(<SubscribersView />);

    fireEvent.change(screen.getByLabelText("Recipient email"), {
      target: { value: "broken@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add recipient" }));

    expect(
      await screen.findByText("Something went wrong while updating recipients."),
    ).toBeInTheDocument();
  });

  it("shows the saving state while a new recipient request is in flight", async () => {
    let resolveCreate!: () => void;

    getAnimalsMock.mockResolvedValue([
      createAnimal({ age: "Adult", breed: "Tabby", location: "Tacoma" }),
      createAnimal({ age: "Young", breed: "Calico", location: "Seattle" }),
    ]);
    getSubscribersMock.mockResolvedValue([createSubscriber()]);
    createSubscriberMock.mockReturnValue(
      new Promise((resolve) => {
        resolveCreate = () => resolve(createSubscriber({ id: "subscriber-pending" }));
      }),
    );

    renderWithProviders(<SubscribersView />);

    fireEvent.change(screen.getByLabelText("Recipient email"), {
      target: { value: "pending@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add recipient" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Saving recipient..." })).toBeDisabled();
    });

    resolveCreate();
    expect(await screen.findByText("Recipient saved successfully.")).toBeInTheDocument();
  });

  it("shows specific error messages when saving filters or animal access fails", async () => {
    const alpha = createSubscriber({
      email: "alpha@example.com",
      id: "subscriber-alpha",
    });

    getAnimalsMock.mockResolvedValue([createAnimal({ id: "animal-1", name: "Bella" })]);
    getSubscribersMock.mockResolvedValue([alpha]);
    updateSubscriberPreferencesMock.mockRejectedValueOnce(new Error("Filter save failed"));
    updateSubscriberSelectedAnimalsMock.mockRejectedValueOnce(new Error("Animal save failed"));

    renderWithProviders(<SubscribersView />);

    await waitFor(() => {
      expect(screen.getByTestId("subscriber-ids")).toHaveTextContent("subscriber-alpha");
    });

    fireEvent.click(screen.getByRole("button", { name: "Edit first filters" }));
    fireEvent.click(screen.getByRole("button", { name: "Save dialog filters" }));

    expect(await screen.findByText("Filter save failed")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Manage first animals" }));
    fireEvent.click(screen.getByRole("button", { name: "Save dialog animals" }));

    expect(await screen.findByText("Animal save failed")).toBeInTheDocument();
  });

  it("shows the cleared message when manual animal access is saved with an empty list", async () => {
    nextDialogSelectedAnimalIds = [];

    const alpha = createSubscriber({
      email: "alpha@example.com",
      id: "subscriber-alpha",
    });

    getAnimalsMock.mockResolvedValue([createAnimal({ id: "animal-1", name: "Bella" })]);
    getSubscribersMock.mockResolvedValue([alpha]);
    updateSubscriberSelectedAnimalsMock.mockResolvedValue(alpha);

    renderWithProviders(<SubscribersView />);

    await waitFor(() => {
      expect(screen.getByTestId("subscriber-ids")).toHaveTextContent("subscriber-alpha");
    });

    fireEvent.click(screen.getByRole("button", { name: "Manage first animals" }));
    fireEvent.click(screen.getByRole("button", { name: "Save dialog animals" }));

    expect(
      await screen.findByText(
        "Manual animal access cleared. The recipient will receive all matching animals again.",
      ),
    ).toBeInTheDocument();
  });

  it("lets the user dismiss a toast from the alert close button", async () => {
    getAnimalsMock.mockResolvedValue([createAnimal()]);
    getSubscribersMock.mockResolvedValue([createSubscriber()]);

    renderWithProviders(<SubscribersView />);

    fireEvent.click(screen.getByRole("button", { name: "Add recipient" }));

    expect(await screen.findByText("Recipient email is required.")).toBeInTheDocument();

    const toastAlert = screen
      .getByText("Recipient email is required.")
      .closest('[role="alert"]');
    expect(toastAlert).toBeDefined();

    fireEvent.click(within(toastAlert as HTMLElement).getByRole("button", { name: /close/i }));

    await waitFor(() => {
      expect(screen.queryByText("Recipient email is required.")).not.toBeInTheDocument();
    });
  });
});
