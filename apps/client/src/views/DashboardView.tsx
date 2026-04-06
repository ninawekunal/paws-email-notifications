import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import AlternateEmailRoundedIcon from "@mui/icons-material/AlternateEmailRounded";
import AutorenewRoundedIcon from "@mui/icons-material/AutorenewRounded";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import PetsRoundedIcon from "@mui/icons-material/PetsRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  Paper,
  Skeleton,
  Snackbar,
  Stack,
  Typography,
} from "@mui/material";
import type { AlertColor } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { syncAnimals } from "../controllers/animalSync.controller";
import { useApiBaseUrl } from "../controllers/apiClient";
import { CenteredProgressOverlay } from "../components/CenteredProgressOverlay";
import { PageHeader } from "../components/PageHeader";
import { useDashboardSummary } from "../hooks/useDashboardSummary";

type SyncToastState = {
  message: string;
  open: boolean;
  severity: AlertColor;
};

type SyncOverlayState = {
  label: string;
  open: boolean;
  progress: number;
  subtitle: string;
};

const initialOverlayState: SyncOverlayState = {
  label: "",
  open: false,
  progress: 0,
  subtitle: "",
};

export function DashboardView() {
  const theme = useTheme();
  const apiBaseUrl = useApiBaseUrl();
  const queryClient = useQueryClient();
  const { animals, subscribers, scraperRules } = useDashboardSummary();
  const [syncToast, setSyncToast] = useState<SyncToastState>({
    message: "",
    open: false,
    severity: "success",
  });
  const [syncOverlay, setSyncOverlay] = useState<SyncOverlayState>(initialOverlayState);
  const syncMutation = useMutation({
    mutationFn: () => syncAnimals(apiBaseUrl),
  });

  const openAnimalCount = animals.data?.filter((animal) => animal.status === "open").length ?? 0;
  const pendingAnimalCount = animals.data?.filter((animal) => animal.status === "pending").length ?? 0;
  const summaryCards = [
    {
      label: "Animals",
      value: animals.data?.length ?? 0,
      description: "Track the current shelter roster that notifications fan out from.",
      Icon: PetsRoundedIcon,
      iconColor: theme.palette.secondary.main,
      statusCounts: {
        open: openAnimalCount,
        pending: pendingAnimalCount,
      },
    },
    {
      label: "Subscribers",
      value: subscribers.data?.length ?? 0,
      description: "Monitor the people who are ready to receive availability updates.",
      Icon: AlternateEmailRoundedIcon,
      iconColor: theme.palette.primary.main,
    },
    {
      label: "Scraper Rules",
      value: scraperRules.data?.length ?? 0,
      description: "Review the schedules that decide when scrape and notify jobs run.",
      Icon: TuneRoundedIcon,
      iconColor: "#5D6D7E",
    },
  ];
  const summaryCardsAreLoading = animals.isPending || subscribers.isPending || scraperRules.isPending;
  const activeRuleCount = scraperRules.data?.filter((rule) => rule.enabled).length ?? 0;

  async function handleSyncAnimals() {
    if (syncMutation.isPending) {
      return;
    }

    const progressTimers = [
      window.setTimeout(() => {
        setSyncOverlay((current) =>
          current.open
            ? {
                ...current,
                label: "Comparing shelter records",
                progress: 34,
                subtitle: "Checking the latest PAWS listing against the animals already on file.",
              }
            : current,
        );
      }, 700),
      window.setTimeout(() => {
        setSyncOverlay((current) =>
          current.open
            ? {
                ...current,
                label: "Preparing full sync",
                progress: 62,
                subtitle: "If the fast check finds a delta, we fetch the heavier detail pages next.",
              }
            : current,
        );
      }, 1800),
    ];

    setSyncOverlay({
      label: "Checking PAWS for changes",
      open: true,
      progress: 14,
      subtitle: "Running the fast listing check before a full sync.",
    });

    try {
      const result = await syncMutation.mutateAsync();

      setSyncOverlay({
        label: result.ranHeavySync ? "Refreshing dashboard" : "No changes found",
        open: true,
        progress: result.ranHeavySync ? 88 : 100,
        subtitle: result.message,
      });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["animals"] }),
      ]);

      setSyncOverlay({
        label: result.ranHeavySync ? "Animals synced" : "Animals already synced",
        open: true,
        progress: 100,
        subtitle: result.message,
      });

      setSyncToast({
        message: result.message,
        open: true,
        severity: result.hadChanges ? "success" : "info",
      });

      window.setTimeout(() => {
        setSyncOverlay(initialOverlayState);
      }, 700);
    } catch (error) {
      const message = getErrorMessage(error);

      setSyncOverlay({
        label: "Sync failed",
        open: true,
        progress: 100,
        subtitle: message,
      });
      setSyncToast({
        message,
        open: true,
        severity: "error",
      });

      window.setTimeout(() => {
        setSyncOverlay(initialOverlayState);
      }, 900);
    } finally {
      for (const timer of progressTimers) {
        window.clearTimeout(timer);
      }
    }
  }

  return (
    <>
      <CenteredProgressOverlay
        label={syncOverlay.label}
        open={syncOverlay.open}
        progress={syncOverlay.progress}
        subtitle={syncOverlay.subtitle}
      />
      <Stack spacing={{ xs: 2.5, md: 3 }}>
        <PageHeader
          title="Operations dashboard"
          description="Monitor animal inventory, subscriber reach, and sync readiness from one place."
          Icon={DashboardRoundedIcon}
          accent="secondary"
        />
        <Alert severity="info" sx={{ borderRadius: 4, alignItems: "center" }}>
          Sync animals runs a fast listing check first and only triggers the heavier PAWS detail scrape when the shelter roster changes.
        </Alert>
        <Box
          sx={{
            display: "grid",
            gap: 2,
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
              lg: "repeat(3, minmax(0, 1fr))",
            },
          }}
        >
          {summaryCardsAreLoading
            ? summaryCards.map((card) => <SummaryCardSkeleton key={card.label} />)
            : summaryCards.map((card) => {
                const CardIcon = card.Icon;

                return (
                  <Paper
                    key={card.label}
                    elevation={0}
                    sx={{
                      p: { xs: 2.5, sm: 3 },
                      border: "1px solid",
                      borderColor: alpha(theme.palette.primary.main, 0.08),
                      boxShadow: `0 14px 32px ${alpha(theme.palette.common.black, 0.06)}`,
                    }}
                  >
                    <Stack spacing={2.5}>
                      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
                        <Box>
                          <Typography variant="overline" sx={{ color: "text.secondary", letterSpacing: "0.14em" }}>
                            {card.label}
                          </Typography>
                          <Typography variant="h3" sx={{ fontWeight: 700, lineHeight: 1 }}>
                            {card.value}
                          </Typography>
                        </Box>
                        <Avatar
                          sx={{
                            width: 52,
                            height: 52,
                            bgcolor: alpha(card.iconColor, 0.14),
                            color: card.iconColor,
                          }}
                        >
                          <CardIcon />
                        </Avatar>
                      </Stack>
                      <Typography sx={{ color: "text.secondary" }}>{card.description}</Typography>
                    {card.statusCounts ? (
                      <Stack direction="row" spacing={1.25} flexWrap="wrap" alignItems="center">
                        <Chip
                          label={`${card.statusCounts.open} open`}
                          size="small"
                          sx={{
                            bgcolor: alpha(theme.palette.success.main, 0.14),
                            color: theme.palette.success.dark,
                            fontWeight: 700,
                          }}
                        />
                        <Chip
                          label={`${card.statusCounts.pending} pending`}
                          size="small"
                          sx={{
                            bgcolor: alpha(theme.palette.warning.main, 0.14),
                            color: theme.palette.warning.dark,
                            fontWeight: 700,
                          }}
                        />
                      </Stack>
                    ) : null}
                    </Stack>
                  </Paper>
                );
              })}
        </Box>
        <Paper
            elevation={0}
            sx={{
              p: { xs: 2.5, sm: 3 },
              border: "1px solid",
              borderColor: alpha(theme.palette.primary.main, 0.08),
              boxShadow: `0 14px 32px ${alpha(theme.palette.common.black, 0.06)}`,
            }}
          >
            <Stack spacing={2}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1.5}>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    Account actions
                  </Typography>
                  <Typography sx={{ color: "text.secondary" }}>
                    This space is reserved for the lighter admin controls that belong on a high-level dashboard.
                  </Typography>
                </Box>
                <Chip
                  label="Coming soon"
                  sx={{
                    bgcolor: alpha(theme.palette.secondary.main, 0.12),
                    color: theme.palette.secondary.dark,
                    fontWeight: 700,
                  }}
                />
              </Stack>
              <Typography sx={{ color: "text.secondary" }}>
                Future actions like updating the signed-in email, rotating a password, and editing user details can land here without crowding the animal browsing workflow.
              </Typography>
              <Stack spacing={1.25}>
                <ActionPlaceholder
                  description="Keep the authenticated contact email current for the admin account."
                  title="Update email address"
                />
                <ActionPlaceholder
                  description="Offer a secure password change flow without leaving the dashboard."
                  title="Change password"
                />
                <ActionPlaceholder
                  description="Edit basic profile details and other account-level metadata."
                  title="Manage user details"
                />
              </Stack>
            </Stack>
          </Paper>
      </Stack>
      <Snackbar
        open={syncToast.open}
        autoHideDuration={4000}
        onClose={() => setSyncToast((current) => ({ ...current, open: false }))}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert
          severity={syncToast.severity}
          variant="filled"
          onClose={() => setSyncToast((current) => ({ ...current, open: false }))}
          sx={{ borderRadius: 3, alignItems: "center" }}
        >
          {syncToast.message}
        </Alert>
      </Snackbar>
    </>
  );
}

function OverviewFact({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <Box
      sx={{
        borderRadius: 3,
        border: "1px solid",
        borderColor: "rgba(31, 75, 74, 0.08)",
        bgcolor: "rgba(255, 255, 255, 0.72)",
        p: 2,
      }}
    >
      <Typography variant="overline" sx={{ color: "text.secondary", letterSpacing: "0.14em" }}>
        {label}
      </Typography>
      <Typography variant="h5" sx={{ fontWeight: 800 }}>
        {value}
      </Typography>
    </Box>
  );
}

function ActionPlaceholder({
  description,
  title,
}: {
  description: string;
  title: string;
}) {
  return (
    <Box
      sx={{
        borderRadius: 3,
        border: "1px dashed",
        borderColor: "rgba(31, 75, 74, 0.16)",
        bgcolor: "rgba(255, 255, 255, 0.68)",
        p: 2,
      }}
    >
      <Typography sx={{ fontWeight: 700 }}>{title}</Typography>
      <Typography sx={{ color: "text.secondary" }}>{description}</Typography>
    </Box>
  );
}

function SummaryCardSkeleton() {
  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2.5, sm: 3 },
        border: "1px solid",
        borderColor: "rgba(31, 75, 74, 0.08)",
        boxShadow: "0 14px 32px rgba(0, 0, 0, 0.06)",
      }}
    >
      <Stack spacing={2.5}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Skeleton width={88} height={20} />
            <Skeleton width={96} height={58} />
          </Box>
          <Skeleton variant="circular" width={52} height={52} />
        </Stack>
        <Stack spacing={0.75}>
          <Skeleton width="100%" height={22} />
          <Skeleton width="72%" height={22} />
        </Stack>
      </Stack>
    </Paper>
  );
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  return "Sync failed. Try again in a moment.";
}
