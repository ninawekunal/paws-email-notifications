import { Suspense, lazy, useMemo, useState, type ReactNode } from "react";
import type { Animal } from "@paws/contracts";
import OpenInFullRoundedIcon from "@mui/icons-material/OpenInFullRounded";
import {
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import type { Theme } from "@mui/material/styles";
import { alpha, useTheme } from "@mui/material/styles";

const AnimalDetailsDialog = lazy(() => import("./AnimalDetailsDialog"));

type AnimalsTableProps = {
  animals: Animal[];
  emptyMessage: string;
  isLoading: boolean;
  maxHeight?: number | string | Record<string, number | string>;
  onSelectAnimal?: (animalId: string) => void;
  selectedAnimalId?: string | null;
};

export function AnimalsTable({
  animals,
  emptyMessage,
  isLoading,
  maxHeight = 520,
  onSelectAnimal,
  selectedAnimalId,
}: AnimalsTableProps) {
  const theme = useTheme();
  const [dialogAnimalId, setDialogAnimalId] = useState<string | null>(null);
  const rows = useMemo(
    () =>
      [...animals].sort((left, right) => getSortableTimestamp(right.lastSeenAt) - getSortableTimestamp(left.lastSeenAt)),
    [animals],
  );
  const activeAnimalId = onSelectAnimal ? selectedAnimalId ?? null : dialogAnimalId;

  function handleSelectAnimal(animalId: string) {
    if (onSelectAnimal) {
      onSelectAnimal(animalId);
      return;
    }

    setDialogAnimalId(animalId);
  }

  return (
    <>
      <TableContainer
        sx={{
          maxHeight,
          borderRadius: 3,
          border: "1px solid",
          borderColor: alpha(theme.palette.primary.main, 0.08),
          bgcolor: "rgba(255, 255, 255, 0.76)",
        }}
      >
        <Table stickyHeader size="small" aria-label="Animals table">
          <TableHead>
            <TableRow>
              <HeaderCell>Name</HeaderCell>
              <HeaderCell>Status</HeaderCell>
              <HeaderCell>Species</HeaderCell>
              <HeaderCell>Location</HeaderCell>
              <HeaderCell>Last seen</HeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 8 }, (_, index) => <AnimalTableSkeletonRow key={index} />)
            ) : rows.length > 0 ? (
              rows.map((animal) => (
                <TableRow
                  key={animal.id}
                  hover
                  aria-selected={activeAnimalId === animal.id}
                  onClick={() => handleSelectAnimal(animal.id)}
                  sx={{
                    cursor: "pointer",
                    bgcolor:
                      activeAnimalId === animal.id
                        ? alpha(theme.palette.secondary.main, 0.08)
                        : "transparent",
                    transition: "background-color 160ms ease",
                    "&:hover": {
                      bgcolor:
                        activeAnimalId === animal.id
                          ? alpha(theme.palette.secondary.main, 0.12)
                          : alpha(theme.palette.primary.main, 0.04),
                    },
                    "&:last-child td": {
                      borderBottom: 0,
                    },
                  }}
                >
                  <TableCell sx={{ minWidth: 180 }}>
                    <Stack spacing={0.25}>
                      <Typography sx={{ fontWeight: 700 }}>{animal.name}</Typography>
                      <Typography variant="caption" sx={{ color: "text.secondary" }}>
                        {animal.breed ?? "Breed not available"}
                      </Typography>
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Chip label={animal.status} size="small" sx={statusChipStyles(theme, animal.status)} />
                  </TableCell>
                  <TableCell sx={{ textTransform: "capitalize" }}>{animal.species}</TableCell>
                  <TableCell>{animal.location ?? "Not listed"}</TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="body2">
                        {animal.lastSeenAt ? formatTimestamp(animal.lastSeenAt) : "Unknown"}
                      </Typography>
                      <OpenInFullRoundedIcon sx={{ fontSize: 16, color: "text.secondary" }} />
                    </Stack>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} sx={{ py: 5 }}>
                  <Stack spacing={1} alignItems="center">
                    <Typography sx={{ fontWeight: 700 }}>No animals found</Typography>
                    <Typography sx={{ color: "text.secondary", textAlign: "center" }}>
                      {emptyMessage}
                    </Typography>
                  </Stack>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      {dialogAnimalId ? (
        <Suspense fallback={<AnimalDetailsDialogFallback open onClose={() => setDialogAnimalId(null)} />}>
          <AnimalDetailsDialog
            animalId={dialogAnimalId}
            open={dialogAnimalId !== null}
            onClose={() => setDialogAnimalId(null)}
          />
        </Suspense>
      ) : null}
    </>
  );
}

function HeaderCell({ children }: { children: ReactNode }) {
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

function AnimalTableSkeletonRow() {
  return (
    <TableRow>
      <TableCell>
        <Skeleton width={120} height={28} />
        <Skeleton width={160} height={18} />
      </TableCell>
      <TableCell>
        <Skeleton width={80} height={28} />
      </TableCell>
      <TableCell>
        <Skeleton width={60} height={24} />
      </TableCell>
      <TableCell>
        <Skeleton width={140} height={24} />
      </TableCell>
      <TableCell>
        <Skeleton width={140} height={24} />
      </TableCell>
    </TableRow>
  );
}

function AnimalDetailsDialogFallback({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>Loading animal details</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <Skeleton variant="rounded" height={220} sx={{ borderRadius: 4 }} />
          <Skeleton height={28} width="55%" />
          <Skeleton height={22} width="100%" />
          <Skeleton height={22} width="92%" />
        </Stack>
      </DialogContent>
    </Dialog>
  );
}

function statusChipStyles(theme: Theme, status: string) {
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
        bgcolor: alpha(theme.palette.grey[700], 0.12),
        color: theme.palette.grey[800],
        fontWeight: 700,
      };
    default:
      return {
        bgcolor: alpha(theme.palette.primary.main, 0.1),
        color: theme.palette.primary.main,
        fontWeight: 700,
      };
  };
}

function formatTimestamp(timestamp: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(timestamp));
}

function getSortableTimestamp(timestamp?: string) {
  if (!timestamp) {
    return 0;
  }

  const parsed = Date.parse(timestamp);
  return Number.isNaN(parsed) ? 0 : parsed;
}
