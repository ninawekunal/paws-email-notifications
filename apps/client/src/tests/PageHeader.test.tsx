import PetsRoundedIcon from "@mui/icons-material/PetsRounded";
import { screen } from "@testing-library/react";
import { PageHeader } from "../components/PageHeader";
import { renderWithProviders } from "../test/renderWithProviders";

describe("PageHeader", () => {
  it("renders the title and description with the default accent", () => {
    renderWithProviders(
      <PageHeader
        title="Animals"
        description="Browse saved animals."
        Icon={PetsRoundedIcon}
      />,
    );

    expect(screen.getByRole("heading", { name: "Animals" })).toBeInTheDocument();
    expect(screen.getByText("Browse saved animals.")).toBeInTheDocument();
  });

  it("renders with the secondary accent branch", () => {
    renderWithProviders(
      <PageHeader
        title="Dashboard"
        description="Overview"
        Icon={PetsRoundedIcon}
        accent="secondary"
      />,
    );

    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getByText("Overview")).toBeInTheDocument();
  });
});
