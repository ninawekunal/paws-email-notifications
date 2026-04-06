jest.mock("../components/AppShell", () => ({
  AppShell: () => <div>App shell</div>,
}));

jest.mock("../views/DashboardView", () => ({
  DashboardView: () => <div>Dashboard view</div>,
}));

jest.mock("../views/AnimalsView", () => ({
  AnimalsView: () => <div>Animals view</div>,
}));

jest.mock("../views/SubscribersView", () => ({
  SubscribersView: () => <div>Subscribers view</div>,
}));

jest.mock("../views/ScraperRulesView", () => ({
  ScraperRulesView: () => <div>Scraper rules view</div>,
}));

import { router } from "./index";

describe("router", () => {
  it("registers the expected application routes", () => {
    expect(router.routes).toHaveLength(1);
    expect(router.routes[0]?.children?.map((route) => route.path)).toEqual([
      "/",
      "/animals",
      "/subscribers",
      "/scraper-rules",
    ]);
  });
});
