import { createContext, useContext, useState, type PropsWithChildren } from "react";

type DashboardState = {
  selectedSpecies: "all" | "cat" | "dog";
};

type DashboardStoreValue = DashboardState & {
  setSelectedSpecies: (species: DashboardState["selectedSpecies"]) => void;
};

const DashboardStoreContext = createContext<DashboardStoreValue | null>(null);

export function DashboardStoreProvider({ children }: PropsWithChildren) {
  const [selectedSpecies, setSelectedSpecies] = useState<DashboardState["selectedSpecies"]>("all");

  return (
    <DashboardStoreContext.Provider value={{ selectedSpecies, setSelectedSpecies }}>
      {children}
    </DashboardStoreContext.Provider>
  );
}

export function useDashboardStore() {
  const value = useContext(DashboardStoreContext);
  if (!value) {
    throw new Error("useDashboardStore must be used within DashboardStoreProvider");
  }
  return value;
}
