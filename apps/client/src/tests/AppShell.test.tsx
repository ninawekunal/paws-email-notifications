import { Route, Routes } from "react-router-dom";
import { screen } from "@testing-library/react";
import { AppShell } from "../components/AppShell";
import { renderWithProviders } from "../test/renderWithProviders";

describe("AppShell", () => {
  it("renders the navbar and nested route outlet content", () => {
    renderWithProviders(
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<div>Dashboard content</div>} />
        </Route>
      </Routes>,
    );

    expect(screen.getByText("PAWS Admin")).toBeInTheDocument();
    expect(screen.getByText("Dashboard content")).toBeInTheDocument();
  });
});
