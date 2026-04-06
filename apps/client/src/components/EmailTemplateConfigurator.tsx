import { useState } from "react";
import { Box, Button, Stack, TextField, Typography, Checkbox, FormControlLabel, Alert } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { BrandCatIcon } from "./BrandCatIcon";
import { BrandDogIcon } from "./BrandDogIcon";

type EmailTemplateConfiguratorProps = {
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  onSave?: (catCount: number, dogCount: number) => Promise<void>;
  isSaving?: boolean;
  catCount?: number;
  onCatCountChange?: (count: number) => void;
  dogCount?: number;
  onDogCountChange?: (count: number) => void;
  dogsAvailable?: boolean;
};

export function EmailTemplateConfigurator({
  enabled,
  onEnabledChange,
  onSave,
  isSaving = false,
  catCount = 3,
  onCatCountChange,
  dogCount = 3,
  onDogCountChange,
  dogsAvailable = true,
}: EmailTemplateConfiguratorProps) {
  const theme = useTheme();
  const [localCatCount, setLocalCatCount] = useState(catCount);
  const [localDogCount, setLocalDogCount] = useState(dogCount);

  const handleSave = async () => {
    if (onSave) {
      await onSave(localCatCount, localDogCount);
    }
    onCatCountChange?.(localCatCount);
    onDogCountChange?.(localDogCount);
    onEnabledChange(false);
  };

  const handleCancel = () => {
    setLocalCatCount(catCount);
    setLocalDogCount(dogCount);
    onEnabledChange(false);
  };

  const handleCountChange = (value: string, min: number, max: number): number => {
    const num = parseInt(value, 10);
    if (isNaN(num)) return min;
    return Math.max(min, Math.min(max, num));
  };

  return (
    <Box
      sx={{
        borderRadius: 3,
        border: "1px solid",
        borderColor: alpha(theme.palette.primary.main, 0.12),
        bgcolor: alpha(theme.palette.primary.main, 0.02),
        p: 3,
      }}
    >
      <Stack spacing={2.5}>
        {/* Header */}
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              Email Template Animals
            </Typography>
            <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.5 }}>
              Configure how many open animals to display in notification emails. Animals are
              automatically sorted by most recent.
            </Typography>
          </Box>
          <FormControlLabel
            control={<Checkbox checked={enabled} onChange={(e) => onEnabledChange(e.target.checked)} />}
            label="Edit"
            sx={{ flexShrink: 0 }}
          />
        </Stack>

        {enabled ? (
          <>
            {/* Config Form */}
            <Stack spacing={2}>
              {/* Cats Count */}
              <Box>
                <Stack direction="row" spacing={1} alignItems="center" mb={1}>
                  <BrandCatIcon sx={{ fontSize: 24 }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Cats
                  </Typography>
                </Stack>
                <TextField
                  type="number"
                  label="Number of cats to display"
                  value={localCatCount}
                  onChange={(e) =>
                    setLocalCatCount(handleCountChange(e.target.value, 1, 5))
                  }
                  inputProps={{ min: 1, max: 5 }}
                  size="small"
                  helperText="Between 1 and 5 (most recent open cats)"
                  sx={{ maxWidth: 300 }}
                />
              </Box>

              {/* Dogs Count */}
              <Box>
                <Stack direction="row" spacing={1} alignItems="center" mb={1}>
                  <BrandDogIcon sx={{ fontSize: 24, opacity: dogsAvailable ? 1 : 0.5 }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Dogs
                  </Typography>
                </Stack>
                {dogsAvailable ? (
                  <TextField
                    type="number"
                    label="Number of dogs to display"
                    value={localDogCount}
                    onChange={(e) =>
                      setLocalDogCount(handleCountChange(e.target.value, 1, 5))
                    }
                    inputProps={{ min: 1, max: 5 }}
                    size="small"
                    helperText="Between 1 and 5 (most recent open dogs)"
                    sx={{ maxWidth: 300 }}
                  />
                ) : (
                  <Alert severity="info" sx={{ maxWidth: 300 }}>
                    No dogs available yet in the system.
                  </Alert>
                )}
              </Box>
            </Stack>

            {/* Action Buttons */}
            <Stack direction="row" spacing={1} justifyContent="flex-end" pt={1}>
              <Button variant="outlined" onClick={handleCancel} disabled={isSaving}>
                Cancel
              </Button>
              <Button variant="contained" onClick={handleSave} disabled={isSaving}>
                {isSaving ? "Saving..." : "Save Configuration"}
              </Button>
            </Stack>
          </>
        ) : (
          /* View Mode */
          <Stack spacing={2}>
            <Stack direction="row" spacing={3}>
              <Box>
                <Stack direction="row" spacing={1} alignItems="center" mb={0.5}>
                  <BrandCatIcon sx={{ fontSize: 20 }} />
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    Cats
                  </Typography>
                </Stack>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                  {catCount}
                </Typography>
              </Box>
              {dogsAvailable ? (
                <Box>
                  <Stack direction="row" spacing={1} alignItems="center" mb={0.5}>
                    <BrandDogIcon sx={{ fontSize: 20 }} />
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>
                      Dogs
                    </Typography>
                  </Stack>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    {dogCount}
                  </Typography>
                </Box>
              ) : (
                <Box>
                  <Stack direction="row" spacing={1} alignItems="center" mb={0.5}>
                    <BrandDogIcon sx={{ fontSize: 20, opacity: 0.5 }} />
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>
                      Dogs
                    </Typography>
                  </Stack>
                  <Typography variant="caption" sx={{ color: "text.secondary" }}>
                    Coming soon
                  </Typography>
                </Box>
              )}
            </Stack>
            <Typography variant="caption" sx={{ color: "text.secondary" }}>
              Will display the {catCount} most recent open cat{catCount !== 1 ? "s" : ""}{" "}
              {dogsAvailable && `and ${dogCount} most recent open dog${dogCount !== 1 ? "s" : ""}`}
              {dogsAvailable ? " " : "(no dogs yet) "}in emails.
            </Typography>
          </Stack>
        )}
      </Stack>
    </Box>
  );
}
