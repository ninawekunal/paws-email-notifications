import { appNavItems, getNavItemForPath } from "./navigation";

describe("navigation", () => {
  it("defines the expected top-level navigation items", () => {
    expect(appNavItems.map((item) => item.to)).toEqual([
      "/",
      "/animals",
      "/subscribers",
      "/scraper-rules",
    ]);
  });

  it("matches the dashboard root exactly", () => {
    expect(getNavItemForPath("/")).toEqual(appNavItems[0]);
  });

  it("matches nested routes and trims trailing slashes", () => {
    expect(getNavItemForPath("/animals/animal-1/")).toEqual(appNavItems[1]);
    expect(getNavItemForPath("/scraper-rules/")).toEqual(appNavItems[3]);
  });

  it("falls back to the dashboard item for unknown paths", () => {
    expect(getNavItemForPath("/does-not-exist")).toEqual(appNavItems[0]);
  });
});
