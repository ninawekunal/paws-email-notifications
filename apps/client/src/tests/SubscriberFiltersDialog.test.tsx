jest.mock("./SubscriberPreferencesEditor", () => ({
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
      Change preferences
    </button>
  ),
}));

import { fireEvent, screen } from "@testing-library/react";
import { SubscriberFiltersDialog } from "../components/SubscriberFiltersDialog";
import {
  createAnimal,
  createSubscriber,
  createSubscriberPreferences,
} from "../test/fixtures";
import { renderWithProviders } from "../test/renderWithProviders";

describe("SubscriberFiltersDialog", () => {
  it("shows the informational alert and disables saving without a subscriber", () => {
    renderWithProviders(
      <SubscriberFiltersDialog
        animals={[createAnimal()]}
        filterOptions={{ ages: [], breeds: [], locations: [] }}
        isSaving={false}
        onClose={jest.fn()}
        onSave={jest.fn()}
        open
        subscriber={null}
      />,
    );

    expect(
      screen.getByText(
        "Existing manual animal selections will stay attached as long as those animals still match the updated filters.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save filters" })).toBeDisabled();
  });

  it("warns when updated filters would remove selected animals and saves the new preferences", () => {
    const onSave = jest.fn();

    renderWithProviders(
      <SubscriberFiltersDialog
        animals={[
          createAnimal({ id: "animal-1", species: "cat" }),
          createAnimal({ id: "animal-2", species: "cat" }),
        ]}
        filterOptions={{ ages: [], breeds: [], locations: [] }}
        isSaving={false}
        onClose={jest.fn()}
        onSave={onSave}
        open
        subscriber={createSubscriber({
          preferences: createSubscriberPreferences({
            species: "cat",
          }),
          selectedAnimalIds: ["animal-1", "animal-2"],
        })}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Change preferences" }));

    expect(
      screen.getByText(
        "Saving these filters will remove 2 manually selected animals because they no longer match the updated rules.",
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Save filters" }));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        species: "dog",
      }),
    );
  });
});
