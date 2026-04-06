import { useQuery } from "@tanstack/react-query";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import LaunchRoundedIcon from "@mui/icons-material/LaunchRounded";
import {
  Box,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Link,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import type { Theme } from "@mui/material/styles";
import { alpha, useTheme } from "@mui/material/styles";
import { getAnimal } from "../controllers/animals.controller";
import { useApiBaseUrl } from "../controllers/apiClient";

type AnimalDetailsDialogProps = {
  animalId: string;
  onClose: () => void;
  open: boolean;
};

export default function AnimalDetailsDialog({
  animalId,
  onClose,
  open,
}: AnimalDetailsDialogProps) {
  const theme = useTheme();
  const apiBaseUrl = useApiBaseUrl();
  const animalQuery = useQuery({
    enabled: open && animalId.length > 0,
    queryKey: ["animal", animalId],
    queryFn: () => getAnimal(apiBaseUrl, animalId),
  });
  const animal = animalQuery.data;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      PaperProps={{
        sx: {
          borderRadius: 4,
          background:
            "linear-gradient(180deg, rgba(246, 242, 235, 0.95) 0%, rgba(255, 255, 255, 0.98) 100%)",
        },
      }}
    >
      <DialogTitle
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          pb: 1.5,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h5" sx={{ fontWeight: 800 }}>
            {animal ? animal.name : "Loading animal details"}
          </Typography>
          <Typography sx={{ color: "text.secondary" }}>
            {animal ? `${animal.species.toUpperCase()} · ${animal.id}` : "Fetching the latest record from the database."}
          </Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Close animal details">
          <CloseRoundedIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ pb: 3 }}>
        {animalQuery.isPending ? (
          <AnimalDialogSkeleton />
        ) : animal ? (
          <Stack spacing={3}>
            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={3}
              alignItems={{ xs: "flex-start", md: "stretch" }}
            >
              <Box
                sx={{
                  width: { xs: "100%", md: 280 },
                  aspectRatio: "4 / 3",
                  borderRadius: 4,
                  overflow: "hidden",
                  background: `linear-gradient(135deg, ${alpha(theme.palette.secondary.main, 0.22)}, ${alpha(theme.palette.primary.main, 0.16)})`,
                  border: "1px solid",
                  borderColor: alpha(theme.palette.primary.main, 0.08),
                  flexShrink: 0,
                }}
              >
                {animal.imageUrl ? (
                  <Box
                    component="img"
                    src={animal.imageUrl}
                    alt={animal.name}
                    sx={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  <Stack justifyContent="center" alignItems="center" sx={{ height: "100%" }}>
                    <Typography sx={{ color: "text.secondary" }}>No image available</Typography>
                  </Stack>
                )}
              </Box>
              <Stack spacing={2} sx={{ minWidth: 0, flex: 1 }}>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  <Chip label={animal.status} sx={statusChipStyles(theme, animal.status)} />
                  <Chip label={animal.species} variant="outlined" />
                  {animal.location ? <Chip label={animal.location} variant="outlined" /> : null}
                </Stack>
                <Typography sx={{ color: "text.secondary" }}>
                  {animal.description ?? "No description has been saved for this animal yet."}
                </Typography>
                {animal.sourceUrl ? (
                  <Link
                    href={animal.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    underline="hover"
                    sx={{ display: "inline-flex", alignItems: "center", gap: 0.75, fontWeight: 700 }}
                  >
                    Open PAWS listing
                    <LaunchRoundedIcon sx={{ fontSize: 18 }} />
                  </Link>
                ) : null}
              </Stack>
            </Stack>
            <Divider />
            <Box
              sx={{
                display: "grid",
                gap: 2,
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(2, minmax(0, 1fr))",
                },
              }}
            >
              <AnimalFact label="Breed" value={animal.breed} />
              <AnimalFact label="Age" value={animal.age} />
              <AnimalFact label="Sex" value={animal.sex} />
              <AnimalFact label="Spayed / Neutered" value={animal.spayedNeutered === undefined ? undefined : animal.spayedNeutered ? "Yes" : "No"} />
              <AnimalFact label="Color" value={animal.color} />
              <AnimalFact label="Size" value={animal.size} />
              <AnimalFact label="First Seen" value={animal.firstSeenAt ? formatTimestamp(animal.firstSeenAt) : undefined} />
              <AnimalFact label="Last Seen" value={animal.lastSeenAt ? formatTimestamp(animal.lastSeenAt) : undefined} />
            </Box>
          </Stack>
        ) : (
          <Typography sx={{ color: "text.secondary" }}>
            This animal could not be found in the database.
          </Typography>
        )}
      </DialogContent>
    </Dialog>
  );
}

function AnimalFact({ label, value }: { label: string; value?: string }) {
  return (
    <Box
      sx={{
        borderRadius: 3,
        border: "1px solid",
        borderColor: "rgba(31, 75, 74, 0.08)",
        bgcolor: "rgba(255, 255, 255, 0.72)",
        p: 2,
      }}
    >
      <Typography variant="overline" sx={{ color: "text.secondary", letterSpacing: "0.14em" }}>
        {label}
      </Typography>
      <Typography sx={{ fontWeight: 700 }}>{value ?? "Not available"}</Typography>
    </Box>
  );
}

function AnimalDialogSkeleton() {
  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: "column", md: "row" }} spacing={3}>
        <Skeleton variant="rounded" width="100%" height={220} sx={{ maxWidth: 280, borderRadius: 4 }} />
        <Stack spacing={1.25} sx={{ flex: 1 }}>
          <Skeleton width={220} height={34} />
          <Skeleton width="100%" height={24} />
          <Skeleton width="94%" height={24} />
          <Skeleton width={180} height={24} />
        </Stack>
      </Stack>
      <Divider />
      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, minmax(0, 1fr))",
          },
        }}
      >
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} variant="rounded" height={92} sx={{ borderRadius: 3 }} />
        ))}
      </Box>
    </Stack>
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
