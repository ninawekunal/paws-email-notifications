jest.mock("@mui/material/useMediaQuery", () => ({
  __esModule: true,
  default: jest.fn(),
}));

import { fireEvent, screen } from "@testing-library/react";
import useMediaQuery from "@mui/material/useMediaQuery";
import { AppNavbar } from "../components/AppNavbar";
import { renderWithProviders } from "../test/renderWithProviders";

const useMediaQueryMock = useMediaQuery as jest.MockedFunction<typeof useMediaQuery>;

describe("AppNavbar", () => {
  beforeEach(() => {
    useMediaQueryMock.mockReturnValue(false);
  });

  it("renders the desktop navigation links on larger screens", () => {
    renderWithProviders(<AppNavbar />, { route: "/animals" });

    expect(screen.getByText("PAWS Admin")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Animals" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Subscribers" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Scraper Rules" })).toBeInTheDocument();
  });

  it("renders the mobile menu trigger and opens the menu", () => {
    useMediaQueryMock.mockReturnValue(true);

    renderWithProviders(<AppNavbar />, { route: "/scraper-rules" });

    fireEvent.click(screen.getByRole("button", { name: "Rules" }));

    expect(screen.getByRole("menuitem", { name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Animals" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Subscribers" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Scraper Rules" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("menuitem", { name: "Animals" }));
    fireEvent.click(screen.getByRole("button", { name: "Animals" }));
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
  });
});
