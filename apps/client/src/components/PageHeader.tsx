import type { ElementType } from "react";
import { Avatar, Box, Stack, Typography } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";

type PageHeaderProps = {
  title: string;
  description: string;
  Icon: ElementType;
  accent?: "primary" | "secondary";
};

export function PageHeader({
  title,
  description,
  Icon,
  accent = "primary",
}: PageHeaderProps) {
  const theme = useTheme();
  const accentColor =
    accent === "secondary" ? theme.palette.secondary.main : theme.palette.primary.main;

  return (
    <Stack
      spacing={1.25}
      alignItems="center"
      sx={{ width: "100%" }}
    >
      <Stack
        direction="row"
        spacing={{ xs: 1.25, sm: 1.75 }}
        alignItems="center"
        justifyContent="center"
        sx={{ width: "100%" }}
      >
        <Avatar
          sx={{
            width: { xs: 56, sm: 64 },
            height: { xs: 56, sm: 64 },
            flexShrink: 0,
            bgcolor: alpha(accentColor, 0.14),
            color: accentColor,
            boxShadow: `inset 0 0 0 1px ${alpha(accentColor, 0.12)}`,
          }}
        >
          <Icon sx={{ fontSize: { xs: 28, sm: 32 } }} />
        </Avatar>
        <Typography
          variant="h4"
          sx={{
            minWidth: 0,
            fontWeight: 800,
            fontSize: { xs: "2rem", md: "2.75rem" },
            lineHeight: 1.05,
            textAlign: "center",
          }}
        >
          {title}
        </Typography>
      </Stack>
      <Box sx={{ maxWidth: 960 }}>
        <Typography sx={{ color: "text.secondary", textAlign: "center" }}>
          {description}
        </Typography>
      </Box>
    </Stack>
  );
}
