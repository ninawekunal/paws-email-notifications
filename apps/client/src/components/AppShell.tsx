import { Outlet } from "react-router-dom";
import { Box, Container } from "@mui/material";
import { AppNavbar } from "./AppNavbar";

export function AppShell() {
  return (
    <Box
      sx={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top left, rgba(234, 125, 47, 0.16), transparent 28%), linear-gradient(180deg, #f6f2eb 0%, #fff 100%)",
      }}
    >
      <AppNavbar />
      <Container maxWidth="lg" sx={{ pt: { xs: 2.5, md: 4 }, pb: { xs: 4, md: 6 } }}>
        <Outlet />
      </Container>
    </Box>
  );
}
