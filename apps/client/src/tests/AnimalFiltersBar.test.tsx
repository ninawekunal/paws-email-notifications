import { fireEvent, screen } from "@testing-library/react";
import { AnimalFiltersBar } from "../components/AnimalFiltersBar";
import { renderWithProviders } from "../test/renderWithProviders";

describe("AnimalFiltersBar", () => {
  it("renders counts and keeps the reset button disabled with no active filters", () => {
    renderWithProviders(
      <AnimalFiltersBar
        allAges={["baby", "1 year", "2 years"]}
        availableSpecies={["cat", "dog"]}
        availableStatuses={["open", "pending", "adopted"]}
        filteredCount={2}
        locations={["Seattle", "Tacoma"]}
        onAgesChange={jest.fn()}
        onLocationChange={jest.fn()}
        onReset={jest.fn()}
        onSearchTermChange={jest.fn()}
        onSexesChange={jest.fn()}
        onSpeciesChange={jest.fn()}
        onStatusChange={jest.fn()}
        totalCount={5}
        value={{
          ages: [],
          location: "",
          searchTerm: "",
          sexes: [],
          species: "",
          status: "",
        }}
      />,
      { withRouter: false },
    );

    expect(screen.getByText("2 shown")).toBeInTheDocument();
    expect(screen.getByText("5 total")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeDisabled();
  });

  it("propagates search, select, and reset interactions", () => {
    const onAgesChange = jest.fn();
    const onLocationChange = jest.fn();
    const onReset = jest.fn();
    const onSearchTermChange = jest.fn();
    const onSexesChange = jest.fn();
    const onSpeciesChange = jest.fn();
    const onStatusChange = jest.fn();

    renderWithProviders(
      <AnimalFiltersBar
        allAges={["baby", "1 year", "2 years"]}
        availableSpecies={["cat", "dog"]}
        availableStatuses={["open", "pending", "adopted"]}
        filteredCount={1}
        locations={["Seattle"]}
        onAgesChange={onAgesChange}
        onLocationChange={onLocationChange}
        onReset={onReset}
        onSearchTermChange={onSearchTermChange}
        onSexesChange={onSexesChange}
        onSpeciesChange={onSpeciesChange}
        onStatusChange={onStatusChange}
        totalCount={5}
        value={{
          ages: [],
          location: "Seattle",
          searchTerm: "miso",
          sexes: [],
          species: "cat",
          status: "open",
        }}
      />,
      { withRouter: false },
    );

    fireEvent.change(screen.getByLabelText("Search animals"), {
      target: { value: "juniper" },
    });

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Species" }));
    fireEvent.click(screen.getByRole("option", { name: "Dogs" }));

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Status" }));
    fireEvent.click(screen.getByRole("option", { name: "Pending" }));

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Location" }));
    fireEvent.click(screen.getByRole("option", { name: "All locations" }));

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));

    expect(onSearchTermChange).toHaveBeenCalledWith("juniper");
    expect(onSpeciesChange).toHaveBeenCalledWith("dog");
    expect(onStatusChange).toHaveBeenCalledWith("pending");
    expect(onLocationChange).toHaveBeenCalledWith("");
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
