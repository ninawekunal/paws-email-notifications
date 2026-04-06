import { act, renderHook } from "@testing-library/react";
import { DashboardStoreProvider, useDashboardStore } from "./dashboard.store";

describe("dashboard.store", () => {
  it("returns the default state and updates selected species", () => {
    const { result } = renderHook(() => useDashboardStore(), {
      wrapper: DashboardStoreProvider,
    });

    expect(result.current.selectedSpecies).toBe("all");

    act(() => {
      result.current.setSelectedSpecies("cat");
    });

    expect(result.current.selectedSpecies).toBe("cat");
  });

  it("throws when used outside the provider", () => {
    expect(() => renderHook(() => useDashboardStore())).toThrow(
      "useDashboardStore must be used within DashboardStoreProvider",
    );
  });
});
