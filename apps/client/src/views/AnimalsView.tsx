import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import AutorenewRoundedIcon from "@mui/icons-material/AutorenewRounded";
import PetsRoundedIcon from "@mui/icons-material/PetsRounded";
import useMediaQuery from "@mui/material/useMediaQuery";
import type { Animal } from "@paws/contracts";
import { Box, Button, Chip, Paper, Stack, Typography } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { getAnimals } from "../controllers/animals.controller";
import { useApiBaseUrl } from "../controllers/apiClient";
import { CenteredProgressOverlay } from "../components/CenteredProgressOverlay";
import { AnimalCarousel } from "../components/AnimalCarousel";
import {
  AnimalFiltersBar,
  type AnimalFiltersValue,
} from "../components/AnimalFiltersBar";
import { AnimalDetailsDrawer } from "../components/AnimalDetailsDrawer";
import { AnimalDetailsPanel } from "../components/AnimalDetailsPanel";
import { PageHeader } from "../components/PageHeader";
import { useSyncAnimalsWithOverlay } from "../hooks/useSyncAnimalsWithOverlay";

const initialFilters: AnimalFiltersValue = {
  ages: [],
  location: "",
  searchTerm: "",
  sexes: [],
  species: "",
  status: "open",
};

export function AnimalsView() {
  const theme = useTheme();
  const apiBaseUrl = useApiBaseUrl();
  const isSmallScreen = useMediaQuery(theme.breakpoints.down("md"));
  const [filters, setFilters] = useState<AnimalFiltersValue>(initialFilters);
  const [selectedAnimalId, setSelectedAnimalId] = useState<string | null>(null);
  const { syncOverlay, syncMutation, handleSyncAnimals } = useSyncAnimalsWithOverlay();
  const animalsQuery = useQuery({
    queryKey: ["animals"],
    queryFn: () => getAnimals(apiBaseUrl),
  });
  const animals = useMemo(
    () =>
      [...(animalsQuery.data ?? [])].sort(
        (left, right) => Date.parse(right.lastSeenAt ?? "") - Date.parse(left.lastSeenAt ?? ""),
      ),
    [animalsQuery.data],
  );
  const deferredSearchTerm = useDeferredValue(filters.searchTerm);
  const locations = useMemo(
    () =>
      Array.from(
        new Set(animals.map((animal) => animal.location).filter((location): location is string => Boolean(location))),
      ).sort((left, right) => left.localeCompare(right)),
    [animals],
  );
  const allAges = useMemo(
    () =>
      Array.from(
        new Set(animals.map((animal) => animal.age).filter((age): age is string => Boolean(age))),
      ),
    [animals],
  );
  const availableStatuses = useMemo(
    () =>
      Array.from(
        new Set(animals.map((animal) => animal.status)),
      ).sort() as Array<import("@paws/contracts").AnimalStatus>,
    [animals],
  );
  const availableSpecies = useMemo(
    () =>
      Array.from(
        new Set(animals.map((animal) => animal.species)),
      ) as Array<import("@paws/contracts").AnimalSpecies>,
    [animals],
  );
  const filteredAnimals = useMemo(
    () =>
      animals.filter((animal) => animalMatchesFilters(animal, { ...filters, searchTerm: deferredSearchTerm })),
    [animals, deferredSearchTerm, filters],
  );

  useEffect(() => {
    setSelectedAnimalId((current) => {
      if (filteredAnimals.length === 0) {
        return null;
      }

      if (current && filteredAnimals.some((animal) => animal.id === current)) {
        return current;
      }

      return isSmallScreen ? null : filteredAnimals[0]?.id ?? null;
    });
  }, [filteredAnimals, isSmallScreen]);

  return (
    <>
      <CenteredProgressOverlay
        label={syncOverlay.label}
        open={syncOverlay.open}
        progress={syncOverlay.progress}
        subtitle={syncOverlay.subtitle}
      />
      <Stack spacing={2.5}>
        <PageHeader
        title="Animals"
        description="See our live roster, narrow it with filters, and open a full profile when you need the stored listing details."
        Icon={PetsRoundedIcon}
        accent="secondary"
      />
      <AnimalFiltersBar
        allAges={allAges}
        availableSpecies={availableSpecies}
        availableStatuses={availableStatuses}
        filteredCount={filteredAnimals.length}
        locations={locations}
        onAgesChange={(ages) => setFilters((current) => ({ ...current, ages }))}
        onLocationChange={(location) => setFilters((current) => ({ ...current, location }))}
        onReset={() => setFilters(initialFilters)}
        onSearchTermChange={(searchTerm) => setFilters((current) => ({ ...current, searchTerm }))}
        onSexesChange={(sexes) => setFilters((current) => ({ ...current, sexes }))}
        onSpeciesChange={(species) => setFilters((current) => ({ ...current, species }))}
        onStatusChange={(status) => setFilters((current) => ({ ...current, status }))}
        totalCount={animals.length}
        value={filters}
      />
      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: {
            xs: "1fr",
            lg: "minmax(200px, 1fr) minmax(0, 2.5fr)",
          },
        }}
      >
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.5, sm: 3 },
            border: "1px solid",
            borderColor: alpha(theme.palette.primary.main, 0.08),
            boxShadow: `0 14px 32px ${alpha(theme.palette.common.black, 0.05)}`,
          }}
        >
          <Stack spacing={2}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              spacing={1.5}
            >
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Roster
              </Typography>
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip
                  label={`${filteredAnimals.length} visible`}
                  sx={{
                    bgcolor: alpha(theme.palette.primary.main, 0.08),
                    color: theme.palette.primary.main,
                    fontWeight: 700,
                  }}
                />
                <Button
                  variant="contained"
                  startIcon={<AutorenewRoundedIcon />}
                  onClick={handleSyncAnimals}
                  disabled={syncMutation.isPending}
                  sx={{
                    borderRadius: 999,
                    px: 2.25,
                    textTransform: "none",
                    fontWeight: 700,
                    bgcolor: theme.palette.secondary.main,
                    color: theme.palette.primary.contrastText,
                    boxShadow: `0 16px 28px ${alpha(theme.palette.secondary.main, 0.22)}`,
                    "&:hover": {
                      bgcolor: theme.palette.secondary.dark,
                    },
                  }}
                >
                  Sync
                </Button>
              </Stack>
            </Stack>
            <AnimalCarousel
              animals={filteredAnimals}
              emptyMessage="No animals match the current filters."
              isLoading={animalsQuery.isPending}
              maxHeight={{ xs: 520, md: "calc(100vh - 320px)" }}
              onSelectAnimal={setSelectedAnimalId}
              selectedAnimalId={selectedAnimalId}
            />
          </Stack>
        </Paper>
        {!isSmallScreen ? (
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2.5, sm: 3 },
              border: "1px solid",
              borderColor: alpha(theme.palette.primary.main, 0.08),
              boxShadow: `0 14px 32px ${alpha(theme.palette.common.black, 0.05)}`,
            }}
          >
            <Stack spacing={2}>
              <Box
                sx={{
                  maxHeight: "calc(100vh - 220px)",
                  overflowY: "auto",
                  pr: 0.75,
                }}
              >
                <AnimalDetailsPanel animalId={selectedAnimalId} />
              </Box>
            </Stack>
          </Paper>
        ) : null}
      </Box>
      <AnimalDetailsDrawer
        animalId={selectedAnimalId}
        onClose={() => setSelectedAnimalId(null)}
        open={isSmallScreen && selectedAnimalId !== null}
      />
    </Stack>
    </>
  );
}

function animalMatchesFilters(animal: Animal, filters: AnimalFiltersValue) {
  if (filters.species && animal.species !== filters.species) {
    return false;
  }

  if (filters.status && animal.status !== filters.status) {
    return false;
  }

  if (filters.location && animal.location !== filters.location) {
    return false;
  }

  if (filters.ages.length > 0 && animal.age && !filters.ages.includes(animal.age)) {
    return false;
  }

  if (filters.sexes.length > 0 && animal.sex && !filters.sexes.includes(animal.sex)) {
    return false;
  }

  const normalizedSearchTerm = filters.searchTerm.trim().toLowerCase();

  if (!normalizedSearchTerm) {
    return true;
  }

  return [animal.id, animal.name, animal.age, animal.breed, animal.location]
    .filter((value): value is string => Boolean(value))
    .some((value) => value.toLowerCase().includes(normalizedSearchTerm));
}
