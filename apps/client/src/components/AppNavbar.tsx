import { useState } from "react";
import { Link as RouterLink, useLocation } from "react-router-dom";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import {
  AppBar,
  Box,
  Button,
  Container,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { BrandCatIcon } from "./BrandCatIcon";
import { appNavItems, getNavItemForPath } from "../shared/navigation";

export function AppNavbar() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const location = useLocation();
  const currentItem = getNavItemForPath(location.pathname);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);

  const navBackground =
    "linear-gradient(125deg, rgba(22, 54, 54, 0.98) 0%, rgba(33, 77, 76, 0.96) 58%, rgba(143, 80, 38, 0.96) 100%)";
  const CurrentIcon = currentItem.Icon;

  return (
    <AppBar position="sticky" elevation={0} color="transparent" sx={{ pt: { xs: 1.5, md: 2 } }}>
      <Container maxWidth="lg" sx={{ display: "flex", justifyContent: { xs: "center", md: "stretch" } }}>
        <Box
          sx={{
            width: "100%",
            maxWidth: { xs: 720, md: "100%" },
            mx: "auto",
            borderRadius: 999,
            border: "1px solid",
            borderColor: alpha(theme.palette.common.white, 0.14),
            background: navBackground,
            backdropFilter: "blur(18px)",
            boxShadow: `0 18px 44px ${alpha("#0f2525", 0.28)}`,
            px: { xs: 1.25, sm: 1.75, md: 2 },
          }}
        >
          <Toolbar
            disableGutters
            sx={{
              gap: { xs: 1.25, md: 2 },
              py: { xs: 1.1, md: 1.25 },
              minHeight: 0,
              flexDirection: "row",
              flexWrap: "wrap",
              justifyContent: { xs: "center", md: "space-between" },
              alignItems: "center",
            }}
          >
            <Box
              component={RouterLink}
              to="/"
              sx={{
                display: "flex",
                alignItems: "center",
                gap: { xs: 1, md: 1.5 },
                textDecoration: "none",
                minWidth: 0,
              }}
            >
              <BrandCatIcon sx={{ fontSize: { xs: 36, md: 42 }, flexShrink: 0 }} />
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  variant="h6"
                  sx={{
                    fontFamily: '"Fraunces", Georgia, serif',
                    fontWeight: 800,
                    color: "#fff7ef",
                    lineHeight: 1,
                    letterSpacing: "-0.03em",
                    fontSize: { xs: "1.5rem", md: "1.9rem" },
                    textAlign: { xs: "left", md: "left" },
                  }}
                >
                  PAWS Admin
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    display: { xs: "none", sm: "block" },
                    color: alpha("#fff7ef", 0.78),
                    letterSpacing: "0.02em",
                  }}
                >
                  Shelter notifications
                </Typography>
              </Box>
            </Box>

            {isMobile ? (
              <Button
                color="inherit"
                onClick={(event) => setMenuAnchor(event.currentTarget)}
                endIcon={<ExpandMoreRoundedIcon />}
                startIcon={<CurrentIcon fontSize="small" />}
                sx={{
                  px: 1.75,
                  py: 0.9,
                  width: { xs: 152, sm: 184 },
                  flexShrink: 0,
                  borderRadius: 999,
                  textTransform: "none",
                  whiteSpace: "nowrap",
                  background:
                    "linear-gradient(135deg, rgba(255, 247, 239, 0.18), rgba(242, 137, 56, 0.28))",
                  border: "1px solid",
                  borderColor: alpha("#fff7ef", 0.16),
                  color: "#fff7ef",
                  fontWeight: 700,
                  fontSize: "0.98rem",
                  boxShadow: `inset 0 1px 0 ${alpha("#fff7ef", 0.1)}`,
                  "&:hover": {
                    background:
                      "linear-gradient(135deg, rgba(255, 247, 239, 0.24), rgba(242, 137, 56, 0.36))",
                  },
                }}
              >
                {currentItem.mobileLabel ?? currentItem.label}
              </Button>
            ) : (
              <Stack
                direction="row"
                spacing={1}
                sx={{ ml: "auto", flexWrap: "wrap", justifyContent: "flex-end" }}
              >
                {appNavItems.map((item) => {
                  const selected = item.to === currentItem.to;
                  const ItemIcon = item.Icon;

                  return (
                    <Button
                      key={item.to}
                      component={RouterLink}
                      to={item.to}
                      startIcon={<ItemIcon fontSize="small" />}
                      variant={selected ? "contained" : "text"}
                      sx={{
                        px: 2,
                        borderRadius: 999,
                        textTransform: "none",
                        border: "1px solid",
                        borderColor: selected
                          ? alpha(theme.palette.secondary.light, 0.4)
                          : alpha(theme.palette.common.white, 0.08),
                        color: selected ? theme.palette.primary.main : alpha("#fff7ef", 0.9),
                        background: selected
                          ? "linear-gradient(135deg, #fff6ef 0%, #f8d8c1 100%)"
                          : alpha(theme.palette.common.white, 0.06),
                        "&:hover": {
                          background: selected
                            ? "linear-gradient(135deg, #fffaf6 0%, #f5caa5 100%)"
                            : alpha(theme.palette.common.white, 0.12),
                        },
                      }}
                    >
                      {item.label}
                    </Button>
                  );
                })}
              </Stack>
            )}
          </Toolbar>
        </Box>
      </Container>

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        transformOrigin={{ vertical: "top", horizontal: "left" }}
        slotProps={{
          paper: {
            sx: {
              mt: 1,
              borderRadius: 3,
              border: "1px solid",
              borderColor: alpha(theme.palette.primary.main, 0.08),
              boxShadow: `0 20px 44px ${alpha("#0f2525", 0.18)}`,
            },
          },
        }}
      >
        {appNavItems.map((item) => {
          const ItemIcon = item.Icon;

          return (
            <MenuItem
              key={item.to}
              component={RouterLink}
              to={item.to}
              selected={item.to === currentItem.to}
              onClick={() => setMenuAnchor(null)}
              sx={{ minWidth: 220 }}
            >
              <ListItemIcon>
                <ItemIcon fontSize="small" />
              </ListItemIcon>
              {item.label}
            </MenuItem>
          );
        })}
      </Menu>
    </AppBar>
  );
}
