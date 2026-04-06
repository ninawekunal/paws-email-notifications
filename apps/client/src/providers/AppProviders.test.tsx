import type { ReactNode } from "react";

jest.mock("./AppConfigProvider", () => ({
  AppConfigProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  useAppConfig: () => ({
    apiBaseUrl: "/mocked-api",
  }),
}));

import { fireEvent, render, screen } from "@testing-library/react";
import { useTheme } from "@mui/material/styles";
import { AppProviders } from "./AppProviders";
import { useAppConfig } from "./AppConfigProvider";
import { useDashboardStore } from "../stores/dashboard.store";

function ProvidersConsumer() {
  const config = useAppConfig();
  const theme = useTheme();
  const { selectedSpecies, setSelectedSpecies } = useDashboardStore();

  return (
    <>
      <div>{config.apiBaseUrl}</div>
      <div>{theme.palette.primary.main}</div>
      <div>{selectedSpecies}</div>
      <button type="button" onClick={() => setSelectedSpecies("dog")}>
        Change species
      </button>
    </>
  );
}

describe("AppProviders", () => {
  it("wires the app config, dashboard store, and theme providers together", () => {
    render(
      <AppProviders appConfig={{ apiBaseUrl: "/custom-api" }}>
        <ProvidersConsumer />
      </AppProviders>,
    );

    expect(screen.getByText("/mocked-api")).toBeInTheDocument();
    expect(screen.getByText("#1f4b4a")).toBeInTheDocument();
    expect(screen.getByText("all")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Change species" }));

    expect(screen.getByText("dog")).toBeInTheDocument();
  });
});
