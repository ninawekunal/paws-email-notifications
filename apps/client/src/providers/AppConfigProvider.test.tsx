jest.mock("../config/env", () => ({
  loadClientAppConfig: jest.fn(() => ({
    apiBaseUrl: "/loaded-api",
  })),
}));

import { render, screen } from "@testing-library/react";
import { loadClientAppConfig } from "../config/env";
import { AppConfigProvider, useAppConfig } from "./AppConfigProvider";

function AppConfigConsumer() {
  const config = useAppConfig();

  return <span>{config.apiBaseUrl}</span>;
}

describe("AppConfigProvider", () => {
  it("uses the provided config value without calling the environment loader", () => {
    render(
      <AppConfigProvider value={{ apiBaseUrl: "/injected-api" }}>
        <AppConfigConsumer />
      </AppConfigProvider>,
    );

    expect(screen.getByText("/injected-api")).toBeInTheDocument();
    expect(loadClientAppConfig).not.toHaveBeenCalled();
  });

  it("loads config from the environment when no value is provided", () => {
    render(
      <AppConfigProvider>
        <AppConfigConsumer />
      </AppConfigProvider>,
    );

    expect(loadClientAppConfig).toHaveBeenCalledTimes(1);
    expect(screen.getByText("/loaded-api")).toBeInTheDocument();
  });

  it("throws when the hook is used outside the provider", () => {
    expect(() => render(<AppConfigConsumer />)).toThrow(
      "useAppConfig must be used within AppConfigProvider",
    );
  });
});
