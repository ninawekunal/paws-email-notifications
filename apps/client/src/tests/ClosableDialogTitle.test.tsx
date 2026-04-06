import { fireEvent, screen } from "@testing-library/react";
import { ClosableDialogTitle } from "../components/ClosableDialogTitle";
import { renderWithProviders } from "../test/renderWithProviders";

describe("ClosableDialogTitle", () => {
  it("renders the title, optional description, and close button", () => {
    const onClose = jest.fn();

    renderWithProviders(
      <ClosableDialogTitle
        description="Adjust the recipient configuration."
        onClose={onClose}
        title="Edit filters"
      />,
      { withRouter: false },
    );

    expect(screen.getByText("Edit filters")).toBeInTheDocument();
    expect(screen.getByText("Adjust the recipient configuration.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("omits the description block when none is provided", () => {
    renderWithProviders(
      <ClosableDialogTitle onClose={jest.fn()} title="Choose animals" />,
      { withRouter: false },
    );

    expect(screen.getByText("Choose animals")).toBeInTheDocument();
    expect(screen.queryByText(/Adjust the recipient configuration/)).not.toBeInTheDocument();
  });
});
