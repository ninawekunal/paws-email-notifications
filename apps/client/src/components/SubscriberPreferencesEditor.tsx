import { useMemo } from "react";
import {
  type SubscriberPreferences,
  type SubscriberSpeciesPreference,
} from "@paws/contracts";
import {
  Box,
  Chip,
  FormLabel,
  MenuItem,
  Slider,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import FemaleIcon from "@mui/icons-material/Female";
import MaleIcon from "@mui/icons-material/Male";
import { BrandCatIcon } from "./BrandCatIcon";
import { BrandDogIcon } from "./BrandDogIcon";

type SubscriberPreferencesEditorProps = {
  matchingAnimalsCount?: number;
  options: {
    ages: string[];
    breeds: string[];
    locations: string[];
  };
  onChange: (nextPreferences: SubscriberPreferences) => void;
  /** When false the species/sex selectors are hidden (rendered by the parent instead). Default: true. */
  showSpeciesAndSex?: boolean;
  value: SubscriberPreferences;
};

/** Parse an age string like "3 years 2 months" into total months for range comparison. */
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

export function SubscriberPreferencesEditor({
  matchingAnimalsCount,
  options,
  onChange,
  showSpeciesAndSex = true,
  value,
}: SubscriberPreferencesEditorProps) {
  const theme = useTheme();

  function updatePreference<Key extends keyof SubscriberPreferences>(
    key: Key,
    nextValue: SubscriberPreferences[Key],
  ) {
    onChange({ ...value, [key]: nextValue });
  }

  function handleSpeciesToggle(species: "cat" | "dog") {
    if (species === "dog") return;
    const next: SubscriberSpeciesPreference =
      value.species === "cat" ? "all" : "cat";
    updatePreference("species", next);
  }

  function handleSexToggle(sex: "male" | "female") {
    updatePreference("sexes", value.sexes.includes(sex) ? [] : [sex]);
  }

  // Sort available ages by month value so the slider is chronologically ordered.
  const sortedAges = useMemo(
    () =>
      [...options.ages]
        .map((label) => ({ label, months: parseAgeToMonths(label) }))
        .sort((a, b) => a.months - b.months),
    [options.ages],
  );

  // Derive the [minIdx, maxIdx] slider value from the stored ages array.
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
    const minLabel = sortedAges[minIdx]?.label ?? "";
    const maxLabel = sortedAges[maxIdx]?.label ?? "";
    return minLabel === maxLabel ? minLabel : `${minLabel} – ${maxLabel}`;
  }, [ageSliderValue, sortedAges]);

  function handleAgeSliderChange(_: Event, newValue: number | number[]) {
    if (sortedAges.length === 0) return;
    const [minIdx, maxIdx] = newValue as [number, number];
    if (minIdx === 0 && maxIdx === sortedAges.length - 1) {
      updatePreference("ages", []);
    } else {
      updatePreference(
        "ages",
        sortedAges.slice(minIdx, maxIdx + 1).map((a) => a.label),
      );
    }
  }

  const catSelected = value.species === "cat" || value.species === "all";
  const dogSelected = value.species === "dog" || value.species === "all";

  const sectionLabelSx = {
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: "0.1em",
    textTransform: "uppercase" as const,
    color: theme.palette.text.secondary,
    display: "block",
    mb: 0.75,
  };

  return (
    <Stack spacing={2.5}>
      {/* Species + Sex — only when not inlined by parent */}
      {showSpeciesAndSex && (
        <Stack direction={{ xs: "column", sm: "row" }} spacing={3} alignItems="flex-start">
          <SpeciesSelector
            catSelected={catSelected}
            dogSelected={dogSelected}
            onToggle={handleSpeciesToggle}
            sectionLabelSx={sectionLabelSx}
            iconSize={40}
            circleSize={56}
          />
          <SexSelector
            sexes={value.sexes}
            onToggle={handleSexToggle}
            sectionLabelSx={sectionLabelSx}
            iconSize="medium"
            circleSize={46}
          />
        </Stack>
      )}

      {/* Age, Breeds, Locations — 3-column on md, stacked on xs */}
      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: {
            xs: "1fr",
            md: "repeat(3, minmax(0, 1fr))",
          },
        }}
      >
        {/* Age slider */}
        <Box>
          <FormLabel sx={sectionLabelSx}>Age</FormLabel>
          {sortedAges.length > 0 ? (
            <Box sx={{ px: 1.5, pt: 2.5 }}>
              <Slider
                value={ageSliderValue}
                onChange={handleAgeSliderChange}
                min={0}
                max={Math.max(0, sortedAges.length - 1)}
                step={1}
                marks={sortedAges.map((_, idx) => ({ value: idx }))}
                valueLabelDisplay="auto"
                valueLabelFormat={(idx: number) => sortedAges[idx]?.label ?? ""}
                disableSwap
                size="small"
              />
              <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mt: 0.25 }}>
                {ageRangeLabel}
              </Typography>
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Sync animals to unlock age filter.
            </Typography>
          )}
        </Box>

        {/* Breeds */}
        <TextField
          fullWidth
          label="Breeds"
          onChange={(event) => updatePreference("breeds", toStringArray(event.target.value))}
          select
          SelectProps={{
            MenuProps: menuProps,
            multiple: true,
            renderValue: (selected) => renderSelectedValues(selected as string[]),
          }}
          value={value.breeds}
        >
          {options.breeds.length > 0 ? (
            options.breeds.map((breed) => (
              <MenuItem key={breed} value={breed}>
                {breed}
              </MenuItem>
            ))
          ) : (
            <MenuItem disabled value="">
              Sync animals to unlock breed filters.
            </MenuItem>
          )}
        </TextField>

        {/* Locations */}
        <TextField
          fullWidth
          label="Locations"
          onChange={(event) =>
            updatePreference("locations", toStringArray(event.target.value))
          }
          select
          SelectProps={{
            MenuProps: menuProps,
            multiple: true,
            renderValue: (selected) => renderSelectedValues(selected as string[]),
          }}
          value={value.locations}
        >
          {options.locations.length > 0 ? (
            options.locations.map((location) => (
              <MenuItem key={location} value={location}>
                {location}
              </MenuItem>
            ))
          ) : (
            <MenuItem disabled value="">
              Sync animals to unlock location filters.
            </MenuItem>
          )}
        </TextField>
      </Box>

      {/* Matching animals summary */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        alignItems={{ sm: "center" }}
        justifyContent="space-between"
        sx={{
          px: 1.5,
          py: 1.25,
          borderRadius: 3,
          bgcolor: alpha(theme.palette.primary.main, 0.05),
        }}
      >
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Leave a category empty to match every value in that group. Manual animal selection can
          further narrow the recipient after these filters are saved.
        </Typography>
        {typeof matchingAnimalsCount === "number" ? (
          <Chip
            label={`${matchingAnimalsCount} matching animals`}
            sx={{
              bgcolor: alpha(theme.palette.primary.main, 0.12),
              color: theme.palette.primary.dark,
              fontWeight: 700,
            }}
          />
        ) : null}
      </Stack>
    </Stack>
  );
}

// ─── Shared sub-components used both here and in SubscribersView ──────────────

type SpeciesSelectorProps = {
  catSelected: boolean;
  dogSelected: boolean;
  circleSize: number;
  iconSize: number;
  onToggle: (species: "cat" | "dog") => void;
  sectionLabelSx: object;
};

export function SpeciesSelector({
  catSelected,
  dogSelected,
  circleSize,
  iconSize,
  onToggle,
  sectionLabelSx,
}: SpeciesSelectorProps) {
  const theme = useTheme();
  return (
    <Box>
      <FormLabel sx={sectionLabelSx}>Animal type</FormLabel>
      <Stack direction="row" spacing={1.25} alignItems="center">
        <Tooltip title="Cats">
          <Box
            onClick={() => onToggle("cat")}
            role="checkbox"
            aria-checked={catSelected}
            aria-label="Cats"
            sx={{
              width: circleSize,
              height: circleSize,
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              border: "2px solid",
              borderColor: catSelected ? theme.palette.primary.main : theme.palette.divider,
              bgcolor: catSelected ? alpha(theme.palette.primary.main, 0.1) : "transparent",
              transition: "all 0.18s ease",
              "&:hover": catSelected
                ? { bgcolor: alpha(theme.palette.primary.main, 0.16) }
                : { bgcolor: alpha(theme.palette.action.hover, 0.06) },
            }}
          >
            <BrandCatIcon sx={{ fontSize: iconSize }} />
          </Box>
        </Tooltip>
        <Tooltip title="Dogs — coming soon">
          <Box
            aria-disabled="true"
            aria-label="Dogs (coming soon)"
            sx={{
              width: circleSize,
              height: circleSize,
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "2px solid",
              borderColor: dogSelected ? theme.palette.primary.main : theme.palette.divider,
              bgcolor: dogSelected ? alpha(theme.palette.primary.main, 0.1) : "transparent",
              opacity: 0.38,
              cursor: "not-allowed",
            }}
          >
            <BrandDogIcon sx={{ fontSize: iconSize }} />
          </Box>
        </Tooltip>
      </Stack>
    </Box>
  );
}

type SexSelectorProps = {
  circleSize: number;
  iconSize: "small" | "medium" | "large";
  onToggle: (sex: "male" | "female") => void;
  sectionLabelSx: object;
  sexes: Array<"male" | "female">;
};

export function SexSelector({
  circleSize,
  iconSize,
  onToggle,
  sectionLabelSx,
  sexes,
}: SexSelectorProps) {
  const theme = useTheme();
  return (
    <Box>
      <FormLabel sx={sectionLabelSx}>Sex</FormLabel>
      <Stack direction="row" spacing={1.25} alignItems="center">
        {(["male", "female"] as const).map((sex) => {
          const selected = sexes.includes(sex);
          return (
            <Tooltip key={sex} title={sex === "male" ? "Male" : "Female"}>
              <Box
                onClick={() => onToggle(sex)}
                role="radio"
                aria-checked={selected}
                aria-label={sex === "male" ? "Male" : "Female"}
                sx={{
                  width: circleSize,
                  height: circleSize,
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  border: "2px solid",
                  borderColor: selected ? theme.palette.primary.main : theme.palette.divider,
                  bgcolor: selected ? alpha(theme.palette.primary.main, 0.1) : "transparent",
                  color: selected ? theme.palette.primary.main : theme.palette.text.secondary,
                  transition: "all 0.18s ease",
                  "&:hover": selected
                    ? { bgcolor: alpha(theme.palette.primary.main, 0.16) }
                    : { bgcolor: alpha(theme.palette.action.hover, 0.06) },
                }}
              >
                {sex === "male" ? (
                  <MaleIcon fontSize={iconSize} />
                ) : (
                  <FemaleIcon fontSize={iconSize} />
                )}
              </Box>
            </Tooltip>
          );
        })}
      </Stack>
    </Box>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function renderSelectedValues(values: string[], labels?: Record<string, string>) {
  if (values.length === 0) {
    return "All";
  }

  return (
    <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap">
      {values.map((value) => (
        <Chip key={value} label={labels?.[value] ?? value} size="small" />
      ))}
    </Stack>
  );
}

export function toStringArray(value: string | string[]) {
  return Array.isArray(value)
    ? value
    : value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
}

const menuProps = {
  PaperProps: {
    sx: {
      maxHeight: 360,
    },
  },
};
