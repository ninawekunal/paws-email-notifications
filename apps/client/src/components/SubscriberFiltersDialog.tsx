import { useEffect, useMemo, useState } from "react";
import {
  animalMatchesSubscriberPreferences,
  normalizeSubscriberPreferences,
  type Animal,
  type Subscriber,
  type SubscriberPreferences,
} from "@paws/contracts";
import { Alert, Button, Dialog, DialogActions, DialogContent, Stack } from "@mui/material";
import { ClosableDialogTitle } from "./ClosableDialogTitle";
import { SubscriberPreferencesEditor } from "./SubscriberPreferencesEditor";

type SubscriberFiltersDialogProps = {
  animals: Animal[];
  filterOptions: {
    ages: string[];
    breeds: string[];
    locations: string[];
  };
  isSaving: boolean;
  onClose: () => void;
  onSave: (preferences: SubscriberPreferences) => void;
  open: boolean;
  subscriber: Subscriber | null;
};

export function SubscriberFiltersDialog({
  animals,
  filterOptions,
  isSaving,
  onClose,
  onSave,
  open,
  subscriber,
}: SubscriberFiltersDialogProps) {
  const [preferences, setPreferences] = useState<SubscriberPreferences>(
    normalizeSubscriberPreferences(subscriber?.preferences),
  );

  useEffect(() => {
    setPreferences(normalizeSubscriberPreferences(subscriber?.preferences));
  }, [subscriber]);

  const matchingAnimalsCount = useMemo(
    () => animals.filter((animal) => animalMatchesSubscriberPreferences(animal, preferences)).length,
    [animals, preferences],
  );
  const stillSelectedAnimalCount = useMemo(() => {
    if (!subscriber || subscriber.selectedAnimalIds.length === 0) {
      return 0;
    }

    const matchingAnimalIds = new Set(
      animals
        .filter((animal) => animalMatchesSubscriberPreferences(animal, preferences))
        .map((animal) => animal.id),
    );

    return subscriber.selectedAnimalIds.filter((animalId) => matchingAnimalIds.has(animalId)).length;
  }, [animals, preferences, subscriber]);
  const removedSelectedAnimalCount =
    (subscriber?.selectedAnimalIds.length ?? 0) - stillSelectedAnimalCount;

  function handleSave() {
    onSave(preferences);
  }

  return (
    <Dialog fullWidth maxWidth="md" open={open} onClose={onClose}>
      <ClosableDialogTitle
        description={
          subscriber
            ? `Update the saved delivery filters for ${subscriber.email}. Only animals that match these rules will remain eligible for notifications and manual selection.`
            : undefined
        }
        onClose={onClose}
        title="Edit recipient filters"
      />
      <DialogContent dividers sx={{ p: 3 }}>
        <Stack spacing={2.5}>
          {removedSelectedAnimalCount > 0 ? (
            <Alert severity="warning" sx={{ borderRadius: 3 }}>
              Saving these filters will remove {removedSelectedAnimalCount} manually selected animals because they no longer match the updated rules.
            </Alert>
          ) : (
            <Alert severity="info" sx={{ borderRadius: 3 }}>
              Existing manual animal selections will stay attached as long as those animals still match the updated filters.
            </Alert>
          )}
          <SubscriberPreferencesEditor
            matchingAnimalsCount={matchingAnimalsCount}
            onChange={setPreferences}
            options={filterOptions}
            value={preferences}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} disabled={!subscriber || isSaving} variant="contained">
          {isSaving ? "Saving..." : "Save filters"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
