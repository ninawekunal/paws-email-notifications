import { Chip } from "@mui/material";
import type { ChipProps } from "@mui/material";

type MetadataChipProps = {
  value?: any;
  label?: string;
  icon?: React.ReactElement;
  variant?: "filled" | "outlined";
  sx?: ChipProps["sx"];
};

export function MetadataChip({ value, label, icon, variant, sx }: MetadataChipProps) {
  if (!value || !label) return null;
  return <Chip icon={icon} label={label} variant={variant ?? "filled"} sx={sx} />;
}
