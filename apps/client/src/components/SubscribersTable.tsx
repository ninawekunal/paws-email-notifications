import { useState, type ReactNode } from "react";
import type { Animal, NotificationDeliveryStatus, Subscriber } from "@paws/contracts";
import DeleteIcon from "@mui/icons-material/Delete";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import {
  Box,
  Button,
  Chip,
  Collapse,
  IconButton,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import type { Theme } from "@mui/material/styles";
import { alpha, useTheme } from "@mui/material/styles";

type SubscribersTableProps = {
  emptyMessage: string;
  isLoading: boolean;
  lookupAnimal?: Animal | null;
  matchingAnimalCounts: Record<string, number>;
  maxHeight?: number | string | Record<string, number | string>;
  onEditFilters: (subscriber: Subscriber) => void;
  onManageAnimals: (subscriber: Subscriber) => void;
  onSendNotification?: (subscriber: Subscriber) => Promise<void>;
  onDeleteSubscriber?: (subscriber: Subscriber) => Promise<void>;
  sendingNotificationFor?: string | null;
  deletingSubscriberId?: string | null;
  subscribers: Subscriber[];
};

export function SubscribersTable({
  emptyMessage,
  isLoading,
  lookupAnimal,
  matchingAnimalCounts,
  maxHeight = 560,
  onEditFilters,
  onManageAnimals,
  onSendNotification,
  onDeleteSubscriber,
  sendingNotificationFor,
  deletingSubscriberId,
  subscribers,
}: SubscribersTableProps) {
  const theme = useTheme();
  const rows = [...subscribers].sort((left, right) => {
    if (left.active !== right.active) {
      return Number(right.active) - Number(left.active);
    }
    return left.email.localeCompare(right.email);
  });

  return (
    <TableContainer
      sx={{
        maxHeight,
        borderRadius: 3,
        border: "1px solid",
        borderColor: alpha(theme.palette.primary.main, 0.08),
        bgcolor: "rgba(255, 255, 255, 0.76)",
      }}
    >
      <Table stickyHeader size="small" aria-label="Subscribers table">
        <TableHead>
          <TableRow>
            <HeaderCell sx={{ width: 48, p: 0.5 }} />
            <HeaderCell>Recipient</HeaderCell>
            <HeaderCell>Animals</HeaderCell>
            <HeaderCell>{lookupAnimal ? "Lookup status" : "Delivery summary"}</HeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {isLoading ? (
            Array.from({ length: 6 }, (_, index) => <SubscriberTableSkeletonRow key={index} />)
          ) : rows.length > 0 ? (
            rows.map((subscriber) => (
              <SubscriberRow
                key={subscriber.id}
                lookupAnimal={lookupAnimal ?? null}
                matchingAnimalCount={matchingAnimalCounts[subscriber.id] ?? 0}
                onEditFilters={onEditFilters}
                onManageAnimals={onManageAnimals}
                onSendNotification={onSendNotification}
                onDeleteSubscriber={onDeleteSubscriber}
                isSendingNotification={sendingNotificationFor === subscriber.id}
                isDeletingSubscriber={deletingSubscriberId === subscriber.id}
                subscriber={subscriber}
                theme={theme}
              />
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={4} sx={{ py: 5 }}>
                <Stack spacing={1} alignItems="center">
                  <Typography sx={{ fontWeight: 700 }}>No recipients found</Typography>
                  <Typography sx={{ color: "text.secondary", textAlign: "center" }}>
                    {emptyMessage}
                  </Typography>
                </Stack>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

type SubscriberRowProps = {
  lookupAnimal: Animal | null;
  matchingAnimalCount: number;
  onEditFilters: (subscriber: Subscriber) => void;
  onManageAnimals: (subscriber: Subscriber) => void;
  onSendNotification?: (subscriber: Subscriber) => Promise<void>;
  onDeleteSubscriber?: (subscriber: Subscriber) => Promise<void>;
  isSendingNotification?: boolean;
  isDeletingSubscriber?: boolean;
  subscriber: Subscriber;
  theme: Theme;
};

function SubscriberRow({
  lookupAnimal,
  matchingAnimalCount,
  onEditFilters,
  onManageAnimals,
  onSendNotification,
  onDeleteSubscriber,
  isSendingNotification = false,
  isDeletingSubscriber = false,
  subscriber,
  theme,
}: SubscriberRowProps) {
  const [open, setOpen] = useState(false);

  const lookupStatus = lookupAnimal ? getLookupStatus(subscriber, lookupAnimal.id) : null;
  const sentAnimalsCount = subscriber.animalNotificationStatuses.filter(
    (s) => s.deliveryStatus === "sent",
  ).length;
  const queuedAnimalsCount = subscriber.animalNotificationStatuses.filter(
    (s) => s.deliveryStatus === "queued" || s.deliveryStatus === "sending",
  ).length;
  const preferenceChips = getPreferenceSummaryChips(subscriber);

  // Check if notification was sent today
  const lastNotificationToday =
    subscriber.lastNotificationAt &&
    new Date(subscriber.lastNotificationAt).toDateString() === new Date().toDateString();
  const canSendNotification = !lastNotificationToday && subscriber.status === "active";

  return (
    <>
      <TableRow
        hover
        sx={{
          "& > td": { borderBottom: open ? 0 : undefined },
          "&:last-of-type > td": { borderBottom: 0 },
        }}
      >
        {/* Expand toggle */}
        <TableCell sx={{ width: 48, p: 0.5 }}>
          <IconButton
            size="small"
            onClick={() => setOpen((prev) => !prev)}
            aria-label={open ? "Collapse row" : "Expand row"}
          >
            {open ? (
              <KeyboardArrowUpIcon fontSize="small" />
            ) : (
              <KeyboardArrowDownIcon fontSize="small" />
            )}
          </IconButton>
        </TableCell>

        {/* Recipient */}
        <TableCell sx={{ minWidth: 220 }}>
          <Stack spacing={0.75}>
            <Typography sx={{ fontWeight: 700 }}>{subscriber.email}</Typography>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              <Chip
                label={subscriber.status.replaceAll("_", " ")}
                size="small"
                sx={subscriberStatusChipStyles(theme, subscriber.status)}
              />
              <Typography variant="caption" sx={{ color: "text.secondary" }}>
                Updated {formatTimestamp(subscriber.updatedAt)}
              </Typography>
            </Stack>
          </Stack>
        </TableCell>

        {/* Animals */}
        <TableCell sx={{ minWidth: 180 }}>
          <Stack spacing={0.5}>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {matchingAnimalCount} animals match
            </Typography>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>
              {subscriber.selectedAnimalIds.length > 0
                ? `${subscriber.selectedAnimalIds.length} manually selected`
                : "All matching animals allowed"}
            </Typography>
          </Stack>
        </TableCell>

        {/* Delivery / lookup */}
        <TableCell sx={{ minWidth: 200 }}>
          {lookupAnimal && lookupStatus ? (
            <Stack spacing={0.75}>
              <Chip
                label={lookupStatus.label}
                size="small"
                sx={deliveryStatusChipStyles(theme, lookupStatus.status)}
              />
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                {lookupStatus.deliveredAt
                  ? `Last delivered ${formatTimestamp(lookupStatus.deliveredAt)}`
                  : "No delivery recorded yet"}
              </Typography>
            </Stack>
          ) : (
            <Stack spacing={0.5}>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                {sentAnimalsCount} sent
                {queuedAnimalsCount > 0 && `, ${queuedAnimalsCount} pending`}
              </Typography>
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                {subscriber.lastNotificationAt
                  ? `Last notification ${formatTimestamp(subscriber.lastNotificationAt)}`
                  : "No notifications delivered yet"}
              </Typography>
            </Stack>
          )}
        </TableCell>
      </TableRow>

      {/* Collapsible details row */}
      <TableRow>
        <TableCell colSpan={4} sx={{ py: 0, borderBottom: open ? undefined : 0 }}>
          <Collapse in={open} timeout="auto" unmountOnExit>
            <Box
              sx={{
                py: 1.5,
                px: 1,
                bgcolor: alpha(theme.palette.primary.main, 0.025),
                borderTop: "1px solid",
                borderColor: alpha(theme.palette.primary.main, 0.07),
              }}
            >
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
                alignItems={{ sm: "center" }}
                justifyContent="space-between"
                flexWrap="wrap"
                useFlexGap
              >
                {/* Preference chips */}
                <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" sx={{ flex: 1 }}>
                  {preferenceChips.length > 0 ? (
                    preferenceChips.map((chip) => (
                      <Chip key={chip} label={chip} size="small" variant="outlined" />
                    ))
                  ) : (
                    <Typography variant="body2" sx={{ color: "text.secondary" }}>
                      No preference filters set — all matching animals included.
                    </Typography>
                  )}
                </Stack>

                {/* Action buttons */}
                <Stack direction="row" spacing={1} flexShrink={0}>
                  {onSendNotification && (
                    <Button
                      onClick={() => onSendNotification(subscriber)}
                      size="small"
                      variant="outlined"
                      disabled={!canSendNotification || isSendingNotification}
                    >
                      {isSendingNotification ? "Sending..." : "Send notification"}
                    </Button>
                  )}
                  <Button
                    onClick={() => onManageAnimals(subscriber)}
                    size="small"
                    variant="outlined"
                  >
                    Choose animals
                  </Button>
                  <Button
                    onClick={() => onEditFilters(subscriber)}
                    size="small"
                    variant="contained"
                  >
                    Change notification rules
                  </Button>
                  {onDeleteSubscriber && (
                    <Button
                      onClick={() => onDeleteSubscriber(subscriber)}
                      size="small"
                      variant="outlined"
                      color="error"
                      startIcon={<DeleteIcon />}
                      disabled={isDeletingSubscriber}
                    >
                      {isDeletingSubscriber ? "Deleting..." : "Delete"}
                    </Button>
                  )}
                </Stack>
              </Stack>
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
}

function HeaderCell({ children, sx }: { children?: ReactNode; sx?: object }) {
  return (
    <TableCell
      sx={{
        bgcolor: "rgba(246, 242, 235, 0.95)",
        color: "text.secondary",
        fontSize: 12,
        fontWeight: 800,
        letterSpacing: "0.12em",
        textTransform: "uppercase",
        ...sx,
      }}
    >
      {children}
    </TableCell>
  );
}

function SubscriberTableSkeletonRow() {
  return (
    <>
      <TableRow>
        <TableCell sx={{ width: 48 }}>
          <Skeleton variant="circular" width={28} height={28} />
        </TableCell>
        <TableCell>
          <Skeleton width={220} height={22} />
          <Skeleton width={150} height={18} />
        </TableCell>
        <TableCell>
          <Skeleton width={130} height={22} />
          <Skeleton width={160} height={18} />
        </TableCell>
        <TableCell>
          <Skeleton width={130} height={22} />
          <Skeleton width={170} height={18} />
        </TableCell>
      </TableRow>
    </>
  );
}

function getPreferenceSummaryChips(subscriber: Subscriber) {
  const chips: string[] = [];

  chips.push(subscriber.preferences.species === "all" ? "All animals" : subscriber.preferences.species);

  if (subscriber.preferences.breeds.length > 0) {
    chips.push(`${subscriber.preferences.breeds.length} breed filter${subscriber.preferences.breeds.length > 1 ? "s" : ""}`);
  }

  if (subscriber.preferences.ages.length > 0) {
    chips.push(subscriber.preferences.ages.join(", "));
  }

  if (subscriber.preferences.locations.length > 0) {
    chips.push(
      subscriber.preferences.locations.length === 1
        ? subscriber.preferences.locations[0]!
        : `${subscriber.preferences.locations.length} locations`,
    );
  }

  if (subscriber.preferences.sexes.length > 0) {
    chips.push(
      subscriber.preferences.sexes.map((sex) => sex[0]!.toUpperCase() + sex.slice(1)).join(" / "),
    );
  }

  if (subscriber.selectedAnimalIds.length > 0) {
    chips.push("Manual animal list");
  }

  return chips;
}

function getLookupStatus(subscriber: Subscriber, animalId: string) {
  const record = subscriber.animalNotificationStatuses.find(
    (status) => status.animalId === animalId,
  );

  if (!record) {
    return {
      deliveredAt: undefined,
      label: "Not sent",
      status: "not_sent" as const,
    };
  }

  return {
    deliveredAt: record.deliveredAt,
    label: record.deliveryStatus.replaceAll("_", " "),
    status: record.deliveryStatus,
  };
}

function subscriberStatusChipStyles(theme: Theme, status: Subscriber["status"]) {
  switch (status) {
    case "active":
      return {
        bgcolor: alpha(theme.palette.success.main, 0.12),
        color: theme.palette.success.dark,
        fontWeight: 700,
      };
    case "pending_verification":
      return {
        bgcolor: alpha(theme.palette.warning.main, 0.18),
        color: theme.palette.warning.dark,
        fontWeight: 700,
      };
    case "unsubscribed":
      return {
        bgcolor: alpha(theme.palette.grey[600], 0.16),
        color: theme.palette.grey[800],
        fontWeight: 700,
      };
    default:
      return {
        bgcolor: alpha(theme.palette.error.main, 0.12),
        color: theme.palette.error.dark,
        fontWeight: 700,
      };
  }
}

function deliveryStatusChipStyles(
  theme: Theme,
  status: NotificationDeliveryStatus | "not_sent",
) {
  switch (status) {
    case "sent":
      return {
        bgcolor: alpha(theme.palette.success.main, 0.12),
        color: theme.palette.success.dark,
        fontWeight: 700,
      };
    case "failed":
      return {
        bgcolor: alpha(theme.palette.error.main, 0.12),
        color: theme.palette.error.dark,
        fontWeight: 700,
      };
    case "queued":
    case "sending":
      return {
        bgcolor: alpha(theme.palette.warning.main, 0.16),
        color: theme.palette.warning.dark,
        fontWeight: 700,
      };
    case "skipped":
      return {
        bgcolor: alpha(theme.palette.info.main, 0.14),
        color: theme.palette.info.dark,
        fontWeight: 700,
      };
    default:
      return {
        bgcolor: alpha(theme.palette.grey[600], 0.12),
        color: theme.palette.grey[800],
        fontWeight: 700,
      };
  }
}

function formatTimestamp(timestamp?: string) {
  if (!timestamp) {
    return "Unknown";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(timestamp));
}
