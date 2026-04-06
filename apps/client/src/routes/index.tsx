import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "../components/AppShell";
import { DashboardView } from "../views/DashboardView";
import { AnimalsView } from "../views/AnimalsView";
import { SubscribersView } from "../views/SubscribersView";
import { ScraperRulesView } from "../views/ScraperRulesView";

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: "/", element: <DashboardView /> },
      { path: "/animals", element: <AnimalsView /> },
      { path: "/subscribers", element: <SubscribersView /> },
      { path: "/scraper-rules", element: <ScraperRulesView /> },
    ],
  },
]);
