import type { PropsWithChildren } from "react";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { AppConfigProvider } from "./AppConfigProvider";
import { DashboardStoreProvider } from "../stores/dashboard.store";
import type { ClientAppConfig } from "../config/env";

export const appTheme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#1f4b4a",
    },
    secondary: {
      main: "#ea7d2f",
    },
    background: {
      default: "#f6f2eb",
      paper: "#ffffff",
    },
  },
  shape: {
    borderRadius: 16,
  },
  typography: {
    fontFamily: '"Manrope", "Avenir Next", "Segoe UI", sans-serif',
    h1: {
      fontFamily: '"Fraunces", Georgia, serif',
      fontWeight: 800,
      letterSpacing: "-0.04em",
    },
    h2: {
      fontFamily: '"Fraunces", Georgia, serif',
      fontWeight: 800,
      letterSpacing: "-0.04em",
    },
    h3: {
      fontFamily: '"Fraunces", Georgia, serif',
      fontWeight: 700,
      letterSpacing: "-0.04em",
    },
    h4: {
      fontFamily: '"Fraunces", Georgia, serif',
      fontWeight: 800,
      letterSpacing: "-0.04em",
    },
    h5: {
      fontFamily: '"Fraunces", Georgia, serif',
      fontWeight: 700,
      letterSpacing: "-0.03em",
    },
    h6: {
      fontFamily: '"Fraunces", Georgia, serif',
      fontWeight: 700,
      letterSpacing: "-0.03em",
    },
    button: {
      fontFamily: '"Manrope", "Avenir Next", "Segoe UI", sans-serif',
      fontWeight: 700,
      textTransform: "none",
    },
    overline: {
      fontFamily: '"Manrope", "Avenir Next", "Segoe UI", sans-serif',
      fontWeight: 800,
      letterSpacing: "0.12em",
    },
  },
});

type AppProvidersProps = PropsWithChildren<{
  appConfig?: ClientAppConfig;
}>;

export function AppProviders({ children, appConfig }: AppProvidersProps) {
  return (
    <AppConfigProvider value={appConfig}>
      <DashboardStoreProvider>
        <ThemeProvider theme={appTheme}>{children}</ThemeProvider>
      </DashboardStoreProvider>
    </AppConfigProvider>
  );
}
