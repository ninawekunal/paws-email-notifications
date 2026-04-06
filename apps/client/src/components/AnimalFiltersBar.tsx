import { useMemo } from "react";
import type { AnimalStatus, AnimalSpecies } from "@paws/contracts";
import FilterListRoundedIcon from "@mui/icons-material/FilterListRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import FemaleIcon from "@mui/icons-material/Female";
import MaleIcon from "@mui/icons-material/Male";
import FmdGoodIcon from "@mui/icons-material/FmdGood";
import {
  Box,
  Button,
  Chip,
  FormLabel,
  InputAdornment,
  MenuItem,
  Paper,
  Slider,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { BrandCatIcon } from "./BrandCatIcon";
import { BrandDogIcon } from "./BrandDogIcon";

/** Parse age string to months for range comparison */
function parseAgeToMonths(age: string): number {
  const s = age.toLowerCase().trim();
  if (!s || s === "baby" || s === "kitten" || s === "puppy") return 0;
  let months = 0;
  const y = s.match(/(\d+)\s*year/);
  const m = s.match(/(\d+)\s*month/);
  const w = s.match(/(\d+)\s*week/);
  if (y) months += parseInt(y[1]!, 10) * 12;
  if (m) months += parseInt(m[1]!, 10);
  if (w) months += Math.round(parseInt(w[1]!, 10) / 4.33);
  return months;
}

/** Extract just the years from an age string */
function getYearsOnly(age: string): string {
  const s = age.toLowerCase().trim();
  if (!s || s === "baby" || s === "kitten" || s === "puppy") return age;
  const y = s.match(/(\d+)\s*year/);
  if (y) {
    return `${y[1]} year${y[1] === "1" ? "" : "s"}`;
  }
  return age;
}

export type AnimalFiltersValue = {
  ages: string[];
  location: string;
  searchTerm: string;
  sexes: string[];
  species: "" | AnimalSpecies;
  status: "" | AnimalStatus;
};

type AnimalFiltersBarProps = {
  allAges: string[];
  availableSpecies: AnimalSpecies[];
  availableStatuses: AnimalStatus[];
  filteredCount: number;
  locations: string[];
  onAgesChange: (value: string[]) => void;
  onLocationChange: (value: string) => void;
  onReset: () => void;
  onSearchTermChange: (value: string) => void;
  onSexesChange: (value: string[]) => void;
  onSpeciesChange: (value: AnimalFiltersValue["species"]) => void;
  onStatusChange: (value: AnimalFiltersValue["status"]) => void;
  totalCount: number;
  value: AnimalFiltersValue;
};

export function AnimalFiltersBar({
  allAges,
  availableSpecies,
  availableStatuses,
  filteredCount,
  locations,
  onAgesChange,
  onLocationChange,
  onReset,
  onSearchTermChange,
  onSexesChange,
  onSpeciesChange,
  onStatusChange,
  totalCount,
  value,
}: AnimalFiltersBarProps) {
  const theme = useTheme();

  const hasActiveFilters =
    value.searchTerm.trim().length > 0 ||
    value.species.length > 0 ||
    value.status.length > 0 ||
    value.location.length > 0 ||
    value.ages.length > 0 ||
    value.sexes.length > 0;

  // Sort available ages by month value
  const sortedAges = useMemo(
    () =>
      [...allAges]
        .map((label) => ({ label, months: parseAgeToMonths(label) }))
        .sort((a, b) => a.months - b.months),
    [allAges],
  );

  // Derive slider value from selected ages
  const ageSliderValue = useMemo((): [number, number] => {
    const maxIdx = Math.max(0, sortedAges.length - 1);
    if (sortedAges.length === 0 || value.ages.length === 0) return [0, maxIdx];
    const months = value.ages.map(parseAgeToMonths);
    const minMonth = Math.min(...months);
    const maxMonth = Math.max(...months);
    let minIdx = 0;
    let maxI = maxIdx;
    for (let i = 0; i < sortedAges.length; i++) {
      if (sortedAges[i]!.months >= minMonth) {
        minIdx = i;
        break;
      }
    }
    for (let i = sortedAges.length - 1; i >= 0; i--) {
      if (sortedAges[i]!.months <= maxMonth) {
        maxI = i;
        break;
      }
    }
    return [minIdx, maxI];
  }, [sortedAges, value.ages]);

  const ageRangeLabel = useMemo(() => {
    const [minIdx, maxIdx] = ageSliderValue;
    if (sortedAges.length === 0) return "";
    if (minIdx === 0 && maxIdx === sortedAges.length - 1) return "Any age";
    const minLabel = getYearsOnly(sortedAges[minIdx]?.label ?? "");
    const maxLabel = getYearsOnly(sortedAges[maxIdx]?.label ?? "");
    return minLabel === maxLabel ? minLabel : `${minLabel} – ${maxLabel}`;
  }, [ageSliderValue, sortedAges]);

  function handleAgeSliderChange(_: Event, newValue: number | number[]) {
    if (sortedAges.length === 0) return;
    const [minIdx, maxIdx] = newValue as [number, number];
    if (minIdx === 0 && maxIdx === sortedAges.length - 1) {
      onAgesChange([]);
    } else {
      onAgesChange(sortedAges.slice(minIdx, maxIdx + 1).map((a) => a.label));
    }
  }

  function toggleSex(sex: "male" | "female") {
    if (value.sexes.includes(sex)) {
      onSexesChange(value.sexes.filter((s) => s !== sex));
    } else {
      onSexesChange([...value.sexes, sex]);
    }
  }

  const catSelected = value.species === "cat" || value.species === "";
  const dogSelected = value.species === "dog" || value.species === "";

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, sm: 2.5 },
        border: "1px solid",
        borderColor: alpha(theme.palette.primary.main, 0.08),
        boxShadow: `0 14px 32px ${alpha(theme.palette.common.black, 0.05)}`,
      }}
    >
      <Stack spacing={2}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", md: "center" }}
          spacing={1.5}
        >
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              Filters
            </Typography>
            <Typography sx={{ color: "text.secondary" }}>
              Narrow the saved animal roster before opening a full profile.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            <Chip
              icon={<FilterListRoundedIcon />}
              label={`${filteredCount} shown`}
              sx={{
                bgcolor: alpha(theme.palette.secondary.main, 0.12),
                color: theme.palette.secondary.dark,
                fontWeight: 700,
              }}
            />
            <Chip label={`${totalCount} total`} variant="outlined" />
            <Button onClick={onReset} disabled={!hasActiveFilters} variant="text">
              Clear filters
            </Button>
          </Stack>
        </Stack>

        {/* Search, Status, Location row */}
        <Box
          sx={{
            display: "grid",
            gap: 2,
            gridTemplateColumns: {
              xs: "1fr",
              sm: "1fr",
              md: "repeat(3, minmax(0, 1fr))",
            },
          }}
        >
          <TextField
            label="Search animals"
            value={value.searchTerm}
            onChange={(event) => onSearchTermChange(event.target.value)}
            placeholder="Name, breed, location, or ID"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          />

          <TextField
            select
            label="Status"
            value={value.status}
            onChange={(event) => onStatusChange(event.target.value as AnimalFiltersValue["status"])}
            size="small"
          >
            <MenuItem value="">All statuses</MenuItem>
            {availableStatuses.map((status) => (
              <MenuItem key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            label="Location"
            value={value.location}
            onChange={(event) => onLocationChange(event.target.value)}
            size="small"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <FmdGoodIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          >
            <MenuItem value="">All locations</MenuItem>
            {locations.map((location) => (
              <MenuItem key={location} value={location}>
                {location}
              </MenuItem>
            ))}
          </TextField>
        </Box>

        {/* Animal Type, Sex, Age Slider row */}
        <Stack
          direction="row"
          spacing={0.5}
          alignItems="flex-start"
          useFlexGap
          sx={{
            flexWrap: "wrap",
          }}
        >
          {/* Animal Type Icons */}
          <Box sx={{ flex: 1, minWidth: "auto" }}>
            <FormLabel sx={{ fontSize: 12, fontWeight: 600, display: "block", mb: 0.75 }}>
              Animal type
            </FormLabel>
            <Stack direction="row" spacing={1} alignItems="center">
              <Tooltip title="Cats">
                <Box
                  onClick={() =>
                    onSpeciesChange(
                      value.species === "cat" ? "" : "cat",
                    )
                  }
                  role="checkbox"
                  aria-checked={value.species === "cat" || value.species === ""}
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    border: "2px solid",
                    borderColor:
                      value.species === "" || value.species === "cat"
                        ? theme.palette.primary.main
                        : theme.palette.divider,
                    bgcolor:
                      value.species === "" || value.species === "cat"
                        ? alpha(theme.palette.primary.main, 0.1)
                        : "transparent",
                    transition: "all 0.18s ease",
                  }}
                >
                  <BrandCatIcon sx={{ fontSize: 26 }} />
                </Box>
              </Tooltip>
              <Tooltip title={availableSpecies.includes("dog") ? "Dogs" : "No dogs available"}>
                <Box
                  onClick={() => {
                    if (availableSpecies.includes("dog")) {
                      onSpeciesChange(
                        value.species === "dog" ? "" : "dog",
                      );
                    }
                  }}
                  role="checkbox"
                  aria-checked={value.species === "dog" || value.species === ""}
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: availableSpecies.includes("dog") ? "pointer" : "not-allowed",
                    border: "2px solid",
                    borderColor:
                      value.species === "" || value.species === "dog"
                        ? theme.palette.primary.main
                        : theme.palette.divider,
                    bgcolor:
                      value.species === "" || value.species === "dog"
                        ? alpha(theme.palette.primary.main, 0.1)
                        : "transparent",
                    opacity: availableSpecies.includes("dog") ? 1 : 0.5,
                    transition: "all 0.18s ease",
                  }}
                >
                  <BrandDogIcon sx={{ fontSize: 26 }} />
                </Box>
              </Tooltip>
            </Stack>
          </Box>

          {/* Sex Icons */}
          <Box sx={{ flex: 1, minWidth: "auto" }}>
            <FormLabel sx={{ fontSize: 12, fontWeight: 600, display: "block", mb: 0.75 }}>
              Sex
            </FormLabel>
            <Stack direction="row" spacing={1} alignItems="center">
              {(["male", "female"] as const).map((sex) => {
                const selected = value.sexes.includes(sex);
                return (
                  <Tooltip key={sex} title={sex === "male" ? "Male" : "Female"}>
                    <Box
                      onClick={() => toggleSex(sex)}
                      role="checkbox"
                      aria-checked={selected}
                      sx={{
                        width: 36,
                        height: 36,
                        borderRadius: "50%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        border: "2px solid",
                        borderColor: selected
                          ? theme.palette.primary.main
                          : theme.palette.divider,
                        bgcolor: selected
                          ? alpha(theme.palette.primary.main, 0.1)
                          : "transparent",
                        color: selected ? theme.palette.primary.main : theme.palette.text.secondary,
                        transition: "all 0.18s ease",
                      }}
                    >
                      {sex === "male" ? (
                        <MaleIcon fontSize="small" />
                      ) : (
                        <FemaleIcon fontSize="small" />
                      )}
                    </Box>
                  </Tooltip>
                );
              })}
            </Stack>
          </Box>

          {/* Age Slider */}
          {sortedAges.length > 0 && (
            <Box sx={{ flex: 1, minWidth: "auto" }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                <FormLabel sx={{ fontSize: 12, fontWeight: 600 }}>Age</FormLabel>
                <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 600 }}>
                  {ageRangeLabel}
                </Typography>
              </Stack>
              <Box sx={{ px: 1, pt: 1 }}>
                <Slider
                  value={ageSliderValue}
                  onChange={handleAgeSliderChange}
                  min={0}
                  max={Math.max(0, sortedAges.length - 1)}
                  step={null}
                  marks={sortedAges.map((_, idx) => ({ value: idx }))}
                  valueLabelDisplay="off"
                  valueLabelFormat={(idx: number) => getYearsOnly(sortedAges[idx]?.label ?? "")}
                  disableSwap
                  size="small"
                />
              </Box>
            </Box>
          )}
        </Stack>
      </Stack>
    </Paper>
  );
}
