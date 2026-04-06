import { Backdrop, Box, CircularProgress, Stack, Typography } from "@mui/material";

type CenteredProgressOverlayProps = {
  label: string;
  open: boolean;
  progress: number;
  subtitle: string;
};

export function CenteredProgressOverlay({
  label,
  open,
  progress,
  subtitle,
}: CenteredProgressOverlayProps) {
  return (
    <Backdrop
      open={open}
      sx={{
        zIndex: (theme) => theme.zIndex.drawer + 10,
        bgcolor: "rgba(14, 28, 28, 0.54)",
        backdropFilter: "blur(10px)",
      }}
    >
      <Stack spacing={2.5} alignItems="center" textAlign="center">
        <Box sx={{ position: "relative", display: "inline-flex" }}>
          <CircularProgress
            variant="determinate"
            value={progress}
            size={132}
            thickness={4}
            sx={{
              color: "secondary.main",
              "& .MuiCircularProgress-circle": {
                strokeLinecap: "round",
              },
            }}
          />
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Typography variant="h5" sx={{ color: "#fff7ef", fontWeight: 800 }}>
              {Math.round(progress)}%
            </Typography>
          </Box>
        </Box>
        <Stack spacing={0.75} sx={{ maxWidth: 340 }}>
          <Typography variant="h6" sx={{ color: "#fff7ef", fontWeight: 700 }}>
            {label}
          </Typography>
          <Typography sx={{ color: "rgba(255, 247, 239, 0.78)" }}>{subtitle}</Typography>
        </Stack>
      </Stack>
    </Backdrop>
  );
}
