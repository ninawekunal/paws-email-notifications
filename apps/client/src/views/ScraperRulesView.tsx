import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import { Paper, Stack, Typography } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { PageHeader } from "../components/PageHeader";

export function ScraperRulesView() {
  const theme = useTheme();

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Scraper rules"
        description="Define how PAWS data gets collected and staged for processing."
        Icon={TuneRoundedIcon}
        accent="primary"
      />
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, sm: 3 },
          border: "1px solid",
          borderColor: alpha(theme.palette.primary.main, 0.08),
          boxShadow: `0 14px 32px ${alpha(theme.palette.common.black, 0.05)}`,
        }}
      >
        <Typography sx={{ color: "text.secondary", textAlign: { xs: "center", sm: "left" } }}>
          Cron schedule configuration will live here.
        </Typography>
      </Paper>
    </Stack>
  );
}
