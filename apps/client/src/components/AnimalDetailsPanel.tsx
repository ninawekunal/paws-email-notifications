import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Animal } from "@paws/contracts";
import CakeIcon from "@mui/icons-material/Cake";
import ColorLensIcon from "@mui/icons-material/ColorLens";
import HealingIcon from "@mui/icons-material/Healing";
import LaunchRoundedIcon from "@mui/icons-material/LaunchRounded";
import FmdGoodIcon from "@mui/icons-material/FmdGood";
import PetsRoundedIcon from "@mui/icons-material/PetsRounded";
import StraightenIcon from "@mui/icons-material/Straighten";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import FemaleRoundedIcon from "@mui/icons-material/FemaleRounded";
import MaleRoundedIcon from "@mui/icons-material/MaleRounded";
import NavigateBeforeIcon from "@mui/icons-material/NavigateBefore";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import {
  Alert,
  Box,
  IconButton,
  Link,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import type { Theme } from "@mui/material/styles";
import { alpha, useTheme } from "@mui/material/styles";
import { BrandCatIcon } from "./BrandCatIcon";
import { BrandDogIcon } from "./BrandDogIcon";
import { MetadataChip } from "./MetadataChip";
import { getAnimal } from "../controllers/animals.controller";
import { useApiBaseUrl } from "../controllers/apiClient";

type AnimalDetailsPanelProps = {
  animalId: string | null;
};

export function AnimalDetailsPanel({ animalId }: AnimalDetailsPanelProps) {
  const apiBaseUrl = useApiBaseUrl();
  const animalQuery = useQuery({
    enabled: Boolean(animalId),
    queryKey: ["animal", animalId],
    queryFn: () => getAnimal(apiBaseUrl, animalId ?? ""),
  });

  if (!animalId) {
    return (
      <EmptyPanelState
        title="Select an animal"
        message="Choose a row from the table to load the stored photo, listing metadata, and timestamps."
      />
    );
  }

  if (animalQuery.isPending) {
    return <AnimalDetailsPanelSkeleton />;
  }

  if (animalQuery.isError) {
    return (
      <Stack spacing={2}>
        <Alert severity="error" icon={<WarningAmberRoundedIcon fontSize="inherit" />}>
          {animalQuery.error instanceof Error
            ? animalQuery.error.message
            : "The selected animal could not be loaded."}
        </Alert>
        <Typography sx={{ color: "text.secondary" }}>
          Try selecting the row again after the next refresh.
        </Typography>
      </Stack>
    );
  }

  if (!animalQuery.data) {
    return (
      <EmptyPanelState
        title="Animal not found"
        message="The selected record is no longer available in the current database snapshot."
      />
    );
  }

  return <AnimalDetailsContent animal={animalQuery.data} />;
}

function AnimalDetailsContent({ animal }: { animal: Animal }) {
  const theme = useTheme();
  const [imageIndex, setImageIndex] = useState(0);

  // Collect all available images (prefer imageUrls array, fallback to single imageUrl)
  const images =
    animal.imageUrls && animal.imageUrls.length > 0
      ? animal.imageUrls
      : animal.imageUrl
        ? [animal.imageUrl]
        : [];

  const currentImage = images[imageIndex];
  const hasMultipleImages = images.length > 1;

  function goToPrevImage() {
    setImageIndex((prev) => (prev - 1 + images.length) % images.length);
  }

  function goToNextImage() {
    setImageIndex((prev) => (prev + 1) % images.length);
  }

  return (
    <Stack spacing={2.5}>
      {/* Header: Name + PAWS link */}
      <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="flex-start">
        <Typography variant="h6" sx={{ fontWeight: 800 }}>
          {animal.name}
        </Typography>
        {animal.sourceUrl ? (
          <Link
            href={animal.sourceUrl}
            target="_blank"
            rel="noreferrer"
            underline="hover"
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 0.5,
              fontWeight: 700,
              fontSize: "0.875rem",
            }}
          >
            Open PAWS Listing
            <LaunchRoundedIcon sx={{ fontSize: 16 }} />
          </Link>
        ) : null}
      </Stack>

      {/* Two-column layout: Image carousel (40%) | Description + metadata (60%) */}
      <Box
        sx={{
          display: "grid",
          gap: 2.5,
          gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.5fr)",
        }}
      >
        {/* Left: Image Carousel */}
        <Stack spacing={1.5}>
          <Box
            sx={{
              width: "100%",
              aspectRatio: "1 / 1",
              borderRadius: 4,
              overflow: "hidden",
              border: "1px solid",
              borderColor: alpha(theme.palette.primary.main, 0.08),
              background: `linear-gradient(135deg, ${alpha(theme.palette.secondary.main, 0.22)}, ${alpha(theme.palette.primary.main, 0.14)})`,
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            {currentImage ? (
              <Box
                component="img"
                src={currentImage}
                alt={`${animal.name} photo`}
                sx={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <Stack spacing={1} alignItems="center">
                <PetsRoundedIcon sx={{ fontSize: 40, color: alpha(theme.palette.primary.main, 0.56) }} />
                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                  No photo
                </Typography>
              </Stack>
            )}
          </Box>

          {/* Image navigation (only show if multiple images) */}
          {hasMultipleImages && (
            <>
              <Stack
                direction="row"
                spacing={1}
                justifyContent="space-between"
                alignItems="center"
              >
                <IconButton
                  onClick={goToPrevImage}
                  size="small"
                  sx={{ flexShrink: 0 }}
                  aria-label="Previous image"
                >
                  <NavigateBeforeIcon fontSize="small" />
                </IconButton>
                <Typography
                  variant="caption"
                  sx={{ color: "text.secondary", fontWeight: 600 }}
                >
                  {imageIndex + 1} of {images.length}
                </Typography>
                <IconButton
                  onClick={goToNextImage}
                  size="small"
                  sx={{ flexShrink: 0 }}
                  aria-label="Next image"
                >
                  <NavigateNextIcon fontSize="small" />
                </IconButton>
              </Stack>

              {/* Dot indicators */}
              <Stack direction="row" spacing={0.5} justifyContent="center">
                {images.map((_, idx) => (
                  <Box
                    key={idx}
                    onClick={() => setImageIndex(idx)}
                    sx={{
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      bgcolor:
                        idx === imageIndex
                          ? theme.palette.primary.main
                          : alpha(theme.palette.primary.main, 0.2),
                      cursor: "pointer",
                      transition: "all 160ms ease",
                      "&:hover": {
                        bgcolor: theme.palette.primary.main,
                      },
                    }}
                  />
                ))}
              </Stack>
            </>
          )}
        </Stack>

        {/* Right: Metadata + Description */}
        <Stack spacing={2}>
          {/* Metadata chips */}
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <MetadataChip
              value={animal.status}
              label={formatStatusLabel(animal.status)}
              sx={statusChipStyles(theme, animal.status)}
            />
            <MetadataChip
              value={animal.location}
              label={animal.location}
              icon={<FmdGoodIcon />}
            />
            <MetadataChip
              value={animal.breed}
              label={animal.breed}
              icon={<PetsRoundedIcon />}
            />
            <MetadataChip
              value={animal.age}
              label={animal.age}
              icon={<CakeIcon />}
            />
            <MetadataChip
              value={animal.color}
              label={animal.color}
              icon={<ColorLensIcon />}
            />
            <MetadataChip
              value={animal.size}
              label={animal.size}
              icon={<StraightenIcon />}
            />
            <MetadataChip
              value={animal.spayedNeutered}
              label={animal.sex === "male" ? "Neutered" : "Spayed"}
              icon={<HealingIcon />}
            />
            <MetadataChip
              value={animal.sex}
              label={capitalize(animal.sex)}
              icon={
                animal.sex === "male" ? (
                  <MaleRoundedIcon />
                ) : (
                  <FemaleRoundedIcon />
                )
              }
            />
          </Stack>

          {/* Description */}
          <Typography sx={{ color: "text.secondary", lineHeight: 1.6 }}>
            {animal.description ?? "No description has been saved for this animal yet."}
          </Typography>
        </Stack>
      </Box>
    </Stack>
  );
}

function EmptyPanelState({
  message,
  title,
}: {
  message: string;
  title: string;
}) {
  const theme = useTheme();

  return (
    <Stack
      spacing={1.5}
      alignItems="flex-start"
      sx={{
        borderRadius: 4,
        border: "1px dashed",
        borderColor: alpha(theme.palette.primary.main, 0.14),
        bgcolor: alpha(theme.palette.primary.main, 0.02),
        p: 2.5,
      }}
    >
      <Typography variant="h6" sx={{ fontWeight: 800 }}>
        {title}
      </Typography>
      <Typography sx={{ color: "text.secondary" }}>{message}</Typography>
    </Stack>
  );
}

function AnimalDetailsPanelSkeleton() {
  return (
    <Stack spacing={2.5}>
      <Stack spacing={0.75}>
        <Skeleton width="52%" height={34} />
        <Skeleton width="42%" height={24} />
      </Stack>
      <Box
        sx={{
          display: "grid",
          gap: 2.5,
          gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.5fr)",
        }}
      >
        {/* Left: Image skeleton */}
        <Stack spacing={1.5}>
          <Skeleton variant="rounded" height={240} sx={{ aspectRatio: "1 / 1" }} />
          <Skeleton width="70%" height={20} />
        </Stack>

        {/* Right: Metadata + description skeleton */}
        <Stack spacing={2}>
          <Stack direction="row" spacing={1}>
            <Skeleton width={94} height={30} />
            <Skeleton width={82} height={30} />
            <Skeleton width={120} height={30} />
          </Stack>
          <Stack spacing={1}>
            <Skeleton height={20} width="100%" />
            <Skeleton height={20} width="95%" />
            <Skeleton height={20} width="88%" />
          </Stack>
        </Stack>
      </Box>
    </Stack>
  );
}

function statusChipStyles(theme: Theme, status: Animal["status"]) {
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
    case "adopted":
      return {
        bgcolor: alpha(theme.palette.info.main, 0.14),
        color: theme.palette.info.dark,
        fontWeight: 700,
      };
    default:
      return {
        bgcolor: alpha(theme.palette.primary.main, 0.1),
        color: theme.palette.primary.main,
        fontWeight: 700,
      };
  }
}

function formatStatusLabel(status: Animal["status"]) {
  switch (status) {
    case "open":
      return "Open for adoption";
    case "pending":
      return "Adoption pending";
    case "unlisted":
      return "No longer listed";
    case "adopted":
      return "Adopted";
    default:
      return status;
  }
}

function capitalize(value: string | undefined) {
  if (!value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1);
}
