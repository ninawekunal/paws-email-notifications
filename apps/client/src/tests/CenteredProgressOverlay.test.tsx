import { screen } from "@testing-library/react";
import { CenteredProgressOverlay } from "../components/CenteredProgressOverlay";
import { renderWithProviders } from "../test/renderWithProviders";

describe("CenteredProgressOverlay", () => {
  it("renders the overlay label, subtitle, and rounded progress value", () => {
    renderWithProviders(
      <CenteredProgressOverlay
        label="Syncing animals"
        open
        progress={62.6}
        subtitle="Checking PAWS for updates."
      />,
    );

    expect(screen.getByText("Syncing animals")).toBeInTheDocument();
    expect(screen.getByText("Checking PAWS for updates.")).toBeInTheDocument();
    expect(screen.getByText("63%")).toBeInTheDocument();
  });
});
