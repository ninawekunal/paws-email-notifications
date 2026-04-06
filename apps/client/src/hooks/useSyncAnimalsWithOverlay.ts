import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { syncAnimals } from "../controllers/animalSync.controller";
import { useApiBaseUrl } from "../controllers/apiClient";

type SyncOverlayState = {
  label: string;
  open: boolean;
  progress: number;
  subtitle: string;
};

const initialOverlayState: SyncOverlayState = {
  label: "",
  open: false,
  progress: 0,
  subtitle: "",
};

export function useSyncAnimalsWithOverlay() {
  const apiBaseUrl = useApiBaseUrl();
  const queryClient = useQueryClient();
  const [syncOverlay, setSyncOverlay] = useState<SyncOverlayState>(initialOverlayState);
  const syncMutation = useMutation({
    mutationFn: () => syncAnimals(apiBaseUrl),
  });

  const handleSyncAnimals = async () => {
    if (syncMutation.isPending) {
      return;
    }

    const progressTimers = [
      window.setTimeout(() => {
        setSyncOverlay((current) =>
          current.open
            ? {
                ...current,
                label: "Comparing shelter records",
                progress: 34,
                subtitle: "Checking the latest PAWS listing against the animals already on file.",
              }
            : current,
        );
      }, 700),
      window.setTimeout(() => {
        setSyncOverlay((current) =>
          current.open
            ? {
                ...current,
                label: "Preparing full sync",
                progress: 62,
                subtitle: "If the fast check finds a delta, we fetch the heavier detail pages next.",
              }
            : current,
        );
      }, 1800),
    ];

    setSyncOverlay({
      label: "Checking PAWS for changes",
      open: true,
      progress: 14,
      subtitle: "Running the fast listing check before a full sync.",
    });

    try {
      const result = await syncMutation.mutateAsync();

      setSyncOverlay({
        label: result.ranHeavySync ? "Refreshing dashboard" : "No changes found",
        open: true,
        progress: result.ranHeavySync ? 88 : 100,
        subtitle: result.message,
      });

      await queryClient.invalidateQueries({ queryKey: ["animals"] });

      setSyncOverlay({
        label: result.ranHeavySync ? "Animals synced" : "Animals already synced",
        open: true,
        progress: 100,
        subtitle: result.message,
      });

      window.setTimeout(() => {
        setSyncOverlay(initialOverlayState);
      }, 700);

      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Sync failed. Try again in a moment.";

      setSyncOverlay({
        label: "Sync failed",
        open: true,
        progress: 100,
        subtitle: message,
      });

      window.setTimeout(() => {
        setSyncOverlay(initialOverlayState);
      }, 900);

      throw error;
    } finally {
      for (const timer of progressTimers) {
        window.clearTimeout(timer);
      }
    }
  };

  return {
    syncOverlay,
    syncMutation,
    handleSyncAnimals,
  };
}
