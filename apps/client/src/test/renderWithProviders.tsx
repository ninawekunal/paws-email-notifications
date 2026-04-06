import type { PropsWithChildren, ReactElement } from "react";
import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { MemoryRouter } from "react-router-dom";
import { DashboardStoreProvider } from "../stores/dashboard.store";

const testTheme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#1f4b4a",
    },
    secondary: {
      main: "#ea7d2f",
    },
  },
});

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      mutations: {
        retry: false,
      },
      queries: {
        retry: false,
      },
    },
  });
}

type RenderWithProvidersOptions = {
  queryClient?: QueryClient;
  route?: string;
  withRouter?: boolean;
};

export function renderWithProviders(
  ui: ReactElement,
  {
    queryClient = createTestQueryClient(),
    route = "/",
    withRouter = true,
  }: RenderWithProvidersOptions = {},
) {
  function Wrapper({ children }: PropsWithChildren) {
    const content = (
      <QueryClientProvider client={queryClient}>
        <DashboardStoreProvider>
          <ThemeProvider theme={testTheme}>{children}</ThemeProvider>
        </DashboardStoreProvider>
      </QueryClientProvider>
    );

    return withRouter ? <MemoryRouter initialEntries={[route]}>{content}</MemoryRouter> : content;
  }

  return {
    queryClient,
    ...render(ui, {
      wrapper: Wrapper,
    }),
  };
}
