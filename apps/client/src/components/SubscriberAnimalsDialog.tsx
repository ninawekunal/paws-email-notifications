import { useDeferredValue, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  animalMatchesSubscriberPreferences,
  type Animal,
  type NotificationDeliveryStatus,
  type Subscriber,
} from "@paws/contracts";
import {
  Alert,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import type { Theme } from "@mui/material/styles";
import { alpha, useTheme } from "@mui/material/styles";
import { ClosableDialogTitle } from "./ClosableDialogTitle";

type SubscriberAnimalsDialogProps = {
  animals: Animal[];
  isSaving: boolean;
  onClose: () => void;
  onSave: (selectedAnimalIds: string[]) => void;
  open: boolean;
  subscriber: Subscriber | null;
};

export function SubscriberAnimalsDialog({
  animals,
  isSaving,
  onClose,
  onSave,
  open,
  subscriber,
}: SubscriberAnimalsDialogProps) {
  const theme = useTheme();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAnimalIds, setSelectedAnimalIds] = useState<string[]>([]);
  const deferredSearchTerm = useDeferredValue(searchTerm);

  const matchingAnimals = useMemo(() => {
    if (!subscriber) {
      return [];
    }

    const normalizedSearchTerm = deferredSearchTerm.trim().toLowerCase();

    return animals
      .filter((animal) => animalMatchesSubscriberPreferences(animal, subscriber.preferences))
      .filter((animal) => {
        if (!normalizedSearchTerm) {
          return true;
        }

        return [animal.name, animal.breed, animal.age, animal.location]
          .filter(Boolean)
          .some((value) => value?.toLowerCase().includes(normalizedSearchTerm));
      })
      .sort((left, right) => left.name.localeCompare(right.name));
  }, [animals, deferredSearchTerm, subscriber]);

  const deliveryStatusByAnimalId = useMemo(
    () =>
      new Map(
        subscriber?.animalNotificationStatuses.map((status) => [status.animalId, status]) ?? [],
      ),
    [subscriber],
  );

  useEffect(() => {
    setSearchTerm("");
    setSelectedAnimalIds(subscriber?.selectedAnimalIds ?? []);
  }, [subscriber]);

  function toggleAnimal(animalId: string) {
    setSelectedAnimalIds((current) =>
      current.includes(animalId)
        ? current.filter((currentAnimalId) => currentAnimalId !== animalId)
        : [...current, animalId],
    );
  }

  function handleSelectVisibleAnimals() {
    setSelectedAnimalIds(matchingAnimals.map((animal) => animal.id));
  }

  function handleSave() {
    onSave(selectedAnimalIds);
  }

  return (
    <Dialog fullWidth maxWidth="lg" open={open} onClose={onClose}>
      <ClosableDialogTitle
        description={
          subscriber
            ? `Choose a manual animal whitelist for ${subscriber.email}. This dialog only shows animals that already match the recipient's saved filters.`
            : undefined
        }
        onClose={onClose}
        title="Choose animals for recipient"
      />
      <DialogContent dividers sx={{ p: 0 }}>
        <Stack spacing={2.5} sx={{ p: 3 }}>
          <Alert severity="info" sx={{ borderRadius: 3 }}>
            Leave the list empty to keep this recipient eligible for every animal that matches their filters. Select one or more animals only when you want a narrower whitelist.
          </Alert>
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={1.5}
            justifyContent="space-between"
            alignItems={{ md: "center" }}
          >
            <TextField
              fullWidth
              label="Search matching animals"
              onChange={(event) => setSearchTerm(event.target.value)}
              value={searchTerm}
            />
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} useFlexGap flexWrap="wrap">
              <Button onClick={handleSelectVisibleAnimals} variant="outlined">
                Select visible
              </Button>
              <Button
                onClick={() => setSelectedAnimalIds([])}
                variant="text"
              >
                Clear manual list
              </Button>
            </Stack>
          </Stack>
          <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
            <Chip
              label={`${matchingAnimals.length} animals shown`}
              sx={{
                bgcolor: alpha(theme.palette.primary.main, 0.12),
                color: theme.palette.primary.dark,
                fontWeight: 700,
              }}
            />
            <Chip
              label={
                selectedAnimalIds.length > 0
                  ? `${selectedAnimalIds.length} animals selected`
                  : "All matching animals currently allowed"
              }
              sx={{
                bgcolor: alpha(theme.palette.secondary.main, 0.12),
                color: theme.palette.secondary.dark,
                fontWeight: 700,
              }}
            />
          </Stack>
          <TableContainer
            sx={{
              maxHeight: 460,
              borderRadius: 3,
              border: "1px solid",
              borderColor: alpha(theme.palette.primary.main, 0.08),
            }}
          >
            <Table stickyHeader size="small" aria-label="Recipient animal selection">
              <TableHead>
                <TableRow>
                  <HeaderCell />
                  <HeaderCell>Animal</HeaderCell>
                  <HeaderCell>Status</HeaderCell>
                  <HeaderCell>Location</HeaderCell>
                  <HeaderCell>Delivery</HeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {!subscriber ? (
                  Array.from({ length: 5 }, (_, index) => <AnimalDialogSkeletonRow key={index} />)
                ) : matchingAnimals.length > 0 ? (
                  matchingAnimals.map((animal) => {
                    const deliveryStatus = deliveryStatusByAnimalId.get(animal.id);
                    const lookupStatus = deliveryStatus?.deliveryStatus ?? "not_sent";

                    return (
                      <TableRow
                        key={animal.id}
                        hover
                        onClick={() => toggleAnimal(animal.id)}
                        sx={{
                          cursor: "pointer",
                          "&:last-child td": {
                            borderBottom: 0,
                          },
                        }}
                      >
                        <TableCell padding="checkbox">
                          <Checkbox
                            checked={selectedAnimalIds.includes(animal.id)}
                            onChange={(event) => {
                              event.stopPropagation();
                              toggleAnimal(animal.id);
                            }}
                          />
                        </TableCell>
                        <TableCell sx={{ minWidth: 220 }}>
                          <Stack spacing={0.5}>
                            <Typography sx={{ fontWeight: 700 }}>{animal.name}</Typography>
                            <Typography variant="body2" sx={{ color: "text.secondary" }}>
                              {[animal.breed, animal.age].filter(Boolean).join(" · ") || "Details unavailable"}
                            </Typography>
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Chip label={animal.status} size="small" sx={animalStatusChipStyles(theme, animal.status)} />
                        </TableCell>
                        <TableCell>{animal.location ?? "Not listed"}</TableCell>
                        <TableCell sx={{ minWidth: 190 }}>
                          <Stack spacing={0.5}>
                            <Chip
                              label={lookupStatus === "not_sent" ? "Not sent" : lookupStatus.replaceAll("_", " ")}
                              size="small"
                              sx={deliveryStatusChipStyles(theme, lookupStatus)}
                            />
                            <Typography variant="body2" sx={{ color: "text.secondary" }}>
                              {deliveryStatus?.deliveredAt
                                ? `Delivered ${formatTimestamp(deliveryStatus.deliveredAt)}`
                                : "No delivery logged"}
                            </Typography>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} sx={{ py: 5 }}>
                      <Stack spacing={1} alignItems="center">
                        <Typography sx={{ fontWeight: 700 }}>No animals match these filters</Typography>
                        <Typography sx={{ color: "text.secondary", textAlign: "center" }}>
                          Adjust the recipient filters first if you want more animals to be eligible here.
                        </Typography>
                      </Stack>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose}>Close</Button>
        <Button onClick={handleSave} disabled={!subscriber || isSaving} variant="contained">
          {isSaving ? "Saving..." : "Save animal access"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function HeaderCell({ children }: { children?: ReactNode }) {
  return (
    <TableCell
      sx={{
        bgcolor: "rgba(246, 242, 235, 0.95)",
        color: "text.secondary",
        fontSize: 12,
        fontWeight: 800,
        letterSpacing: "0.12em",
        textTransform: "uppercase",
      }}
    >
      {children}
    </TableCell>
  );
}

function AnimalDialogSkeletonRow() {
  return (
    <TableRow>
      <TableCell padding="checkbox">
        <Skeleton variant="circular" width={20} height={20} />
      </TableCell>
      <TableCell>
        <Skeleton width={140} height={28} />
        <Skeleton width={180} height={18} />
      </TableCell>
      <TableCell>
        <Skeleton width={70} height={28} />
      </TableCell>
      <TableCell>
        <Skeleton width={120} height={24} />
      </TableCell>
      <TableCell>
        <Skeleton width={100} height={28} />
      </TableCell>
    </TableRow>
  );
}

function animalStatusChipStyles(theme: Theme, status: Animal["status"]) {
  switch (status) {
    case "open":
      return {
        bgcolor: alpha(theme.palette.success.main, 0.12),
        color: theme.palette.success.dark,
        fontWeight: 700,
      };
    case "pending":
      return {
        bgcolor: alpha(theme.palette.warning.main, 0.16),
        color: theme.palette.warning.dark,
        fontWeight: 700,
      };
    case "unlisted":
      return {
        bgcolor: alpha(theme.palette.grey[600], 0.12),
        color: theme.palette.grey[800],
        fontWeight: 700,
      };
    default:
      return {
        bgcolor: alpha(theme.palette.info.main, 0.12),
        color: theme.palette.info.dark,
        fontWeight: 700,
      };
  }
}

function deliveryStatusChipStyles(
  theme: Theme,
  status: NotificationDeliveryStatus | "not_sent",
) {
  switch (status) {
    case "sent":
      return {
        bgcolor: alpha(theme.palette.success.main, 0.12),
        color: theme.palette.success.dark,
        fontWeight: 700,
      };
    case "failed":
      return {
        bgcolor: alpha(theme.palette.error.main, 0.12),
        color: theme.palette.error.dark,
        fontWeight: 700,
      };
    case "queued":
    case "sending":
      return {
        bgcolor: alpha(theme.palette.warning.main, 0.18),
        color: theme.palette.warning.dark,
        fontWeight: 700,
      };
    case "skipped":
      return {
        bgcolor: alpha(theme.palette.info.main, 0.14),
        color: theme.palette.info.dark,
        fontWeight: 700,
      };
    default:
      return {
        bgcolor: alpha(theme.palette.grey[600], 0.12),
        color: theme.palette.grey[800],
        fontWeight: 700,
      };
  }
}

function formatTimestamp(timestamp: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(timestamp));
}
