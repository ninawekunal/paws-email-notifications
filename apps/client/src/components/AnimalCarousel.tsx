import type { Animal } from "@paws/contracts";
import {
  Avatar,
  Box,
  Chip,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { BrandCatIcon } from "./BrandCatIcon";
import { BrandDogIcon } from "./BrandDogIcon";

type AnimalCarouselProps = {
  animals: Animal[];
  emptyMessage: string;
  isLoading: boolean;
  maxHeight?: number | string | Record<string, number | string>;
  onSelectAnimal: (animalId: string) => void;
  selectedAnimalId?: string | null;
};

export function AnimalCarousel({
  animals,
  emptyMessage,
  isLoading,
  maxHeight = 540,
  onSelectAnimal,
  selectedAnimalId,
}: AnimalCarouselProps) {
  const theme = useTheme();

  return (
    <Box
      aria-label="Animal carousel"
      sx={{
        maxHeight,
        overflowY: "auto",
        pr: 0.5,
      }}
    >
      <Stack spacing={0.75}>
        {isLoading ? (
          Array.from({ length: 7 }, (_, index) => <AnimalCardSkeleton key={index} />)
        ) : animals.length > 0 ? (
          animals.map((animal) => {
            const isSelected = animal.id === selectedAnimalId;

            return (
              <Paper
                key={animal.id}
                component="button"
                type="button"
                onClick={() => onSelectAnimal(animal.id)}
                aria-pressed={isSelected}
                elevation={0}
                sx={{
                  width: "100%",
                  px: 1.5,
                  py: 1,
                  appearance: "none",
                  borderRadius: 3,
                  border: "1px solid",
                  borderColor: isSelected
                    ? alpha(theme.palette.secondary.main, 0.28)
                    : alpha(theme.palette.primary.main, 0.08),
                  background: isSelected
                    ? `linear-gradient(135deg, ${alpha(theme.palette.secondary.main, 0.12)}, rgba(255,255,255,0.96))`
                    : "rgba(255,255,255,0.84)",
                  boxShadow: isSelected
                    ? `0 8px 20px ${alpha(theme.palette.secondary.main, 0.14)}`
                    : `0 4px 12px ${alpha(theme.palette.common.black, 0.04)}`,
                  cursor: "pointer",
                  font: "inherit",
                  textAlign: "left",
                  transition:
                    "transform 140ms ease, box-shadow 140ms ease, border-color 140ms ease",
                  "&:hover": {
                    transform: "translateY(-1px)",
                    borderColor: alpha(theme.palette.secondary.main, 0.22),
                    boxShadow: `0 10px 24px ${alpha(theme.palette.secondary.main, 0.13)}`,
                  },
                }}
              >
                <Stack direction="row" spacing={1.25} alignItems="center">
                  {/* Animal photo — falls back to brand icon */}
                  <Avatar
                    src={animal.imageUrl}
                    alt={animal.name}
                    sx={{
                      width: 38,
                      height: 38,
                      flexShrink: 0,
                      bgcolor: alpha(
                        animal.species === "dog"
                          ? theme.palette.primary.main
                          : theme.palette.secondary.main,
                        0.14,
                      ),
                    }}
                  >
                    {animal.species === "cat" ? (
                      <BrandCatIcon sx={{ fontSize: 26 }} />
                    ) : (
                      <BrandDogIcon sx={{ fontSize: 26 }} />
                    )}
                  </Avatar>

                  {/* Name */}
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 700,
                      flex: 1,
                      minWidth: 0,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {animal.name}
                  </Typography>

                  {/* Age label */}
                  {animal.age ? (
                    <Chip
                      label={animal.age}
                      size="small"
                      sx={{
                        flexShrink: 0,
                        fontSize: 11,
                        height: 20,
                        bgcolor: isSelected
                          ? alpha(theme.palette.secondary.main, 0.14)
                          : alpha(theme.palette.primary.main, 0.07),
                        color: isSelected
                          ? theme.palette.secondary.dark
                          : theme.palette.text.secondary,
                        fontWeight: 600,
                      }}
                    />
                  ) : null}

                  {/* Pending indicator dot */}
                  {animal.status === "pending" ? (
                    <Box
                      title="Pending"
                      sx={{
                        width: 7,
                        height: 7,
                        borderRadius: "50%",
                        bgcolor: theme.palette.warning.main,
                        flexShrink: 0,
                      }}
                    />
                  ) : null}
                </Stack>
              </Paper>
            );
          })
        ) : (
          <Paper
            elevation={0}
            sx={{
              p: 3.5,
              borderRadius: 4,
              border: "1px dashed",
              borderColor: alpha(theme.palette.primary.main, 0.14),
              bgcolor: alpha(theme.palette.primary.main, 0.02),
            }}
          >
            <Stack spacing={1} alignItems="center">
              <Typography sx={{ fontWeight: 800 }}>No animals found</Typography>
              <Typography sx={{ color: "text.secondary", textAlign: "center" }}>
                {emptyMessage}
              </Typography>
            </Stack>
          </Paper>
        )}
      </Stack>
    </Box>
  );
}

function AnimalCardSkeleton() {
  return (
    <Paper
      elevation={0}
      sx={{
        px: 1.5,
        py: 1,
        borderRadius: 3,
        border: "1px solid",
        borderColor: "rgba(31, 75, 74, 0.08)",
      }}
    >
      <Stack direction="row" spacing={1.25} alignItems="center">
        <Skeleton variant="circular" width={38} height={38} />
        <Skeleton width="50%" height={20} sx={{ flex: 1 }} />
        <Skeleton width={56} height={20} sx={{ flexShrink: 0 }} />
      </Stack>
    </Paper>
  );
}
