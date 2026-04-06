import { fireEvent, screen } from "@testing-library/react";
import {
  renderSelectedValues,
  SubscriberPreferencesEditor,
  toStringArray,
} from "../components/SubscriberPreferencesEditor";
import { createSubscriberPreferences } from "../test/fixtures";
import { renderWithProviders } from "../test/renderWithProviders";

describe("SubscriberPreferencesEditor", () => {
  function selectOption(label: string, optionName: string) {
    fireEvent.mouseDown(screen.getByRole("combobox", { name: label }));
    fireEvent.click(screen.getByRole("option", { name: optionName }));
    fireEvent.keyDown(document.body, { key: "Escape" });
  }

  it("renders selected values and the matching animals chip", () => {
    renderWithProviders(
      <SubscriberPreferencesEditor
        matchingAnimalsCount={3}
        onChange={jest.fn()}
        options={{
          ages: ["2 years"],
          breeds: ["Siamese"],
          locations: ["Seattle"],
        }}
        value={createSubscriberPreferences({
          ages: ["2 years"],
          breeds: ["Siamese"],
          locations: ["Seattle"],
          sexes: ["female"],
          species: "cat",
          spayedNeutered: "yes",
          statuses: ["open", "adopted"],
        })}
      />,
      { withRouter: false },
    );

    expect(screen.getByText("Cats only")).toBeInTheDocument();
    expect(screen.getByText("Open")).toBeInTheDocument();
    expect(screen.getByText("Adopted")).toBeInTheDocument();
    expect(screen.getByText("Siamese")).toBeInTheDocument();
    expect(screen.getByText("2 years")).toBeInTheDocument();
    expect(screen.getByText("Seattle")).toBeInTheDocument();
    expect(screen.getAllByText("Female").length).toBeGreaterThan(0);
    expect(screen.getByText("3 matching animals")).toBeInTheDocument();
  });

  it("renders empty option fallbacks and propagates field changes", () => {
    const onChange = jest.fn();

    renderWithProviders(
      <SubscriberPreferencesEditor
        onChange={onChange}
        options={{
          ages: [],
          breeds: [],
          locations: [],
        }}
        value={createSubscriberPreferences()}
      />,
      { withRouter: false },
    );

    fireEvent.mouseDown(screen.getAllByRole("combobox")[0] as HTMLElement);
    fireEvent.click(screen.getByRole("option", { name: "Dogs only" }));

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Breeds" }));
    expect(
      screen.getByRole("option", { name: "Sync animals to unlock breed filters." }),
    ).toBeInTheDocument();

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        species: "dog",
      }),
    );
  });

  it("updates each preference field from the available select inputs", () => {
    const cases = [
      {
        expected: { statuses: ["adopted"] },
        label: "Animal statuses",
        optionName: "Adopted",
      },
      {
        expected: { breeds: ["Siamese"] },
        label: "Breeds",
        optionName: "Siamese",
      },
      {
        expected: { ages: ["2 years"] },
        label: "Ages",
        optionName: "2 years",
      },
      {
        expected: { locations: ["Seattle"] },
        label: "Locations",
        optionName: "Seattle",
      },
      {
        expected: { sexes: ["male"] },
        label: "Sex",
        optionName: "Male",
      },
      {
        expected: { spayedNeutered: "no" },
        label: "Spayed / neutered",
        optionName: "Not spayed/neutered",
      },
    ] as const;

    for (const testCase of cases) {
      const onChange = jest.fn();
      const { unmount } = renderWithProviders(
        <SubscriberPreferencesEditor
          onChange={onChange}
          options={{
            ages: ["2 years"],
            breeds: ["Siamese"],
            locations: ["Seattle"],
          }}
          value={createSubscriberPreferences({
            statuses: [],
          })}
        />,
        { withRouter: false },
      );

      selectOption(testCase.label, testCase.optionName);

      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining(testCase.expected),
      );

      unmount();
    }
  });

  it("returns helper fallbacks for empty selections and normalizes string values", () => {
    expect(toStringArray(["open", "adopted"])).toEqual(["open", "adopted"]);
    expect(toStringArray(" open, adopted , , pending ")).toEqual([
      "open",
      "adopted",
      "pending",
    ]);

    const { container, rerender } = renderWithProviders(
      <>{renderSelectedValues([])}</>,
      { withRouter: false },
    );

    expect(container).toHaveTextContent("All");

    rerender(<>{renderSelectedValues(["open"], { open: "Open" })}</>);

    expect(screen.getByText("Open")).toBeInTheDocument();
  });
});
