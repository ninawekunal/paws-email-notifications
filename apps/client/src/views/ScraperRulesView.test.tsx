import { screen } from "@testing-library/react";
import { ScraperRulesView } from "./ScraperRulesView";
import { renderWithProviders } from "../test/renderWithProviders";

describe("ScraperRulesView", () => {
  it("renders the scraper rules placeholder content", () => {
    renderWithProviders(<ScraperRulesView />);

    expect(screen.getByRole("heading", { name: "Scraper rules" })).toBeInTheDocument();
    expect(screen.getByText("Cron schedule configuration will live here.")).toBeInTheDocument();
  });
});
