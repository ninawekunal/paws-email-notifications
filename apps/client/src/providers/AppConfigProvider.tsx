import type { PropsWithChildren } from "react";
import { createContext, useContext } from "react";
import { loadClientAppConfig, type ClientAppConfig } from "../config/env";

const AppConfigContext = createContext<ClientAppConfig | null>(null);

type AppConfigProviderProps = PropsWithChildren<{
  value?: ClientAppConfig;
}>;

export function AppConfigProvider({ children, value }: AppConfigProviderProps) {
  const config = value ?? loadClientAppConfig();

  return (
    <AppConfigContext.Provider value={config}>{children}</AppConfigContext.Provider>
  );
}

export function useAppConfig() {
  const value = useContext(AppConfigContext);
  if (!value) {
    throw new Error("useAppConfig must be used within AppConfigProvider");
  }
  return value;
}
