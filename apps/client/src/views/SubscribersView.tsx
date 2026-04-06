import { useEffect, useDeferredValue, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DEFAULT_SUBSCRIBER_PREFERENCES,
  animalMatchesSubscriberPreferences,
  type NotificationDeliveryStatus,
  type Subscriber,
  type SubscriberPreferences,
} from "@paws/contracts";
import AlternateEmailRoundedIcon from "@mui/icons-material/AlternateEmailRounded";
import SearchIcon from "@mui/icons-material/Search";
import {
  Alert,
  Box,
  Button,
  Chip,
  InputAdornment,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import type { AlertColor } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { getAnimals } from "../controllers/animals.controller";
import { useApiBaseUrl } from "../controllers/apiClient";
import {
  createSubscriber,
  getSubscribers,
  updateSubscriberPreferences,
  updateSubscriberSelectedAnimals,
  getEmailTemplateConfig,
  updateEmailTemplateConfig,
  sendNotificationToSubscriber,
  deleteSubscriber,
} from "../controllers/subscribers.controller";
import { PageHeader } from "../components/PageHeader";
import { SubscriberAnimalsDialog } from "../components/SubscriberAnimalsDialog";
import { SubscriberFiltersDialog } from "../components/SubscriberFiltersDialog";
import {
  SpeciesSelector,
  SexSelector,
  SubscriberPreferencesEditor,
} from "../components/SubscriberPreferencesEditor";
import { SubscribersTable } from "../components/SubscribersTable";
import { EmailTemplateConfigurator } from "../components/EmailTemplateConfigurator";
import { BrandCatIcon } from "../components/BrandCatIcon";
import { BrandDogIcon } from "../components/BrandDogIcon";

type ToastState = {
  message: string;
  open: boolean;
  severity: AlertColor;
};

const initialToastState: ToastState = {
  message: "",
  open: false,
  severity: "success",
};

const sectionLabelSx = {
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: "0.1em",
  textTransform: "uppercase" as const,
  display: "block",
  mb: 0.75,
};

export function SubscribersView() {
  const theme = useTheme();
  const apiBaseUrl = useApiBaseUrl();
  const queryClient = useQueryClient();

  // Add-recipient form state
  const [newRecipientEmail, setNewRecipientEmail] = useState("");
  const [newRecipientPreferences, setNewRecipientPreferences] = useState<SubscriberPreferences>({
    ...DEFAULT_SUBSCRIBER_PREFERENCES,
    statuses: ["open"], // Only "open" animals by default, exclude pending
  });

  // Email template configuration state
  const [emailTemplateCatCount, setEmailTemplateCatCount] = useState(3);
  const [emailTemplateDogCount, setEmailTemplateDogCount] = useState(3);
  const [emailTemplateConfigEditing, setEmailTemplateConfigEditing] = useState(false);
  const [emailTemplateConfigLoading, setEmailTemplateConfigLoading] = useState(false);
  const [emailTemplateConfigSaving, setEmailTemplateConfigSaving] = useState(false);

  // Notification sending state
  const [sendingNotificationFor, setSendingNotificationFor] = useState<string | null>(null);

  // Delete subscriber state
  const [deletingSubscriberId, setDeletingSubscriberId] = useState<string | null>(null);

  // Table filter state
  const [recipientSearch, setRecipientSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<Subscriber["status"] | "all">("all");
  const [catFilterActive, setCatFilterActive] = useState(true);
  const [locationFilter, setLocationFilter] = useState<string[]>([]);
  const [breedFilter, setBreedFilter] = useState<string[]>([]);
  const [lookupAnimalId, setLookupAnimalId] = useState("");
  const [deliveryLookupFilter, setDeliveryLookupFilter] = useState<
    NotificationDeliveryStatus | "all" | "not_sent"
  >("all");

  const [editingSubscriber, setEditingSubscriber] = useState<Subscriber | null>(null);
  const [managingAnimalsSubscriber, setManagingAnimalsSubscriber] = useState<Subscriber | null>(
    null,
  );
  const [toast, setToast] = useState<ToastState>(initialToastState);
  const deferredRecipientSearch = useDeferredValue(recipientSearch);

  const subscribersQuery = useQuery({
    queryKey: ["subscribers"],
    queryFn: () => getSubscribers(apiBaseUrl),
  });
  const animalsQuery = useQuery({
    queryKey: ["animals"],
    queryFn: () => getAnimals(apiBaseUrl),
  });
  const createSubscriberMutation = useMutation({
    mutationFn: (input: { email: string; preferences: SubscriberPreferences }) =>
      createSubscriber(apiBaseUrl, input),
  });
  const updatePreferencesMutation = useMutation({
    mutationFn: (input: { preferences: SubscriberPreferences; subscriberId: string }) =>
      updateSubscriberPreferences(apiBaseUrl, input.subscriberId, {
        preferences: input.preferences,
      }),
  });
  const updateSelectedAnimalsMutation = useMutation({
    mutationFn: (input: { selectedAnimalIds: string[]; subscriberId: string }) =>
      updateSubscriberSelectedAnimals(apiBaseUrl, input.subscriberId, {
        selectedAnimalIds: input.selectedAnimalIds,
      }),
  });
  const deleteSubscriberMutation = useMutation({
    mutationFn: (subscriberId: string) => deleteSubscriber(apiBaseUrl, subscriberId),
  });

  // Load email template config on mount
  useEffect(() => {
    setEmailTemplateConfigLoading(true);
    getEmailTemplateConfig(apiBaseUrl)
      .then((config) => {
        setEmailTemplateCatCount(config.catCount);
        setEmailTemplateDogCount(config.dogCount);
      })
      .catch((error) => {
        console.error("Failed to load email template config:", error);
      })
      .finally(() => {
        setEmailTemplateConfigLoading(false);
      });
  }, [apiBaseUrl]);

  const handleEmailTemplateConfigSave = async (catCount: number, dogCount: number) => {
    setEmailTemplateConfigSaving(true);
    try {
      await updateEmailTemplateConfig(apiBaseUrl, catCount, dogCount);
      setToast({
        message: "Email template configuration saved successfully",
        open: true,
        severity: "success",
      });
    } catch (error) {
      setToast({
        message: error instanceof Error ? error.message : "Failed to save email template configuration",
        open: true,
        severity: "error",
      });
    } finally {
      setEmailTemplateConfigSaving(false);
    }
  };

  const handleSendNotification = async (subscriber: Subscriber) => {
    setSendingNotificationFor(subscriber.id);
    try {
      const result = await sendNotificationToSubscriber(apiBaseUrl, subscriber.id);
      if (result.success) {
        setToast({
          message: `Notification sent to ${subscriber.email}`,
          open: true,
          severity: "success",
        });
        // Refresh subscribers query to update lastNotificationAt
        await queryClient.invalidateQueries({ queryKey: ["subscribers"] });
      } else {
        setToast({
          message: result.message || "Failed to send notification",
          open: true,
          severity: "error",
        });
      }
    } catch (error) {
      setToast({
        message: error instanceof Error ? error.message : "Failed to send notification",
        open: true,
        severity: "error",
      });
    } finally {
      setSendingNotificationFor(null);
    }
  };

  const handleDeleteSubscriber = async (subscriber: Subscriber) => {
    setDeletingSubscriberId(subscriber.id);
    try {
      await deleteSubscriberMutation.mutateAsync(subscriber.id);
      setToast({
        message: `Recipient ${subscriber.email} deleted successfully`,
        open: true,
        severity: "success",
      });
      // Refresh subscribers query
      await queryClient.invalidateQueries({ queryKey: ["subscribers"] });
    } catch (error) {
      setToast({
        message: error instanceof Error ? error.message : "Failed to delete recipient",
        open: true,
        severity: "error",
      });
    } finally {
      setDeletingSubscriberId(null);
    }
  };

  const subscribers = subscribersQuery.data ?? [];
  const animals = animalsQuery.data ?? [];
  const lookupAnimal = animals.find((animal) => animal.id === lookupAnimalId) ?? null;
  const filterOptions = useMemo(
    () => ({
      ages: getUniqueOptionValues(animals.map((animal) => animal.age)),
      breeds: getUniqueOptionValues(animals.map((animal) => animal.breed)),
      locations: getUniqueOptionValues(animals.map((animal) => animal.location)),
    }),
    [animals],
  );
  const matchingAnimalCounts = useMemo(
    () =>
      Object.fromEntries(
        subscribers.map((subscriber) => [
          subscriber.id,
          animals.filter((animal) =>
            animalMatchesSubscriberPreferences(animal, subscriber.preferences),
          ).length,
        ]),
      ),
    [animals, subscribers],
  );
  const newRecipientMatchingAnimalsCount = useMemo(
    () =>
      animals.filter((animal) =>
        animalMatchesSubscriberPreferences(animal, newRecipientPreferences),
      ).length,
    [animals, newRecipientPreferences],
  );
  const dogsAvailable = useMemo(
    () => animals.some((animal) => animal.species === "dog"),
    [animals],
  );

  const filteredSubscribers = useMemo(() => {
    const normalizedSearchTerm = deferredRecipientSearch.trim().toLowerCase();

    return subscribers.filter((subscriber) => {
      if (
        normalizedSearchTerm &&
        !subscriber.email.toLowerCase().includes(normalizedSearchTerm)
      ) {
        return false;
      }

      if (statusFilter !== "all" && subscriber.status !== statusFilter) {
        return false;
      }

      if (!catFilterActive) {
        if (
          subscriber.preferences.species !== "dog" &&
          subscriber.preferences.species !== "all"
        ) {
          return false;
        }
      }

      if (locationFilter.length > 0) {
        const prefs = subscriber.preferences.locations;
        if (prefs.length > 0 && !prefs.some((loc) => locationFilter.includes(loc))) {
          return false;
        }
      }

      if (breedFilter.length > 0) {
        const prefs = subscriber.preferences.breeds;
        if (prefs.length > 0 && !prefs.some((breed) => breedFilter.includes(breed))) {
          return false;
        }
      }

      if (lookupAnimalId && deliveryLookupFilter !== "all") {
        const lookupStatus =
          subscriber.animalNotificationStatuses.find(
            (status) => status.animalId === lookupAnimalId,
          )?.deliveryStatus ?? "not_sent";

        if (lookupStatus !== deliveryLookupFilter) {
          return false;
        }
      }

      return true;
    });
  }, [
    breedFilter,
    catFilterActive,
    deferredRecipientSearch,
    deliveryLookupFilter,
    locationFilter,
    lookupAnimalId,
    statusFilter,
    subscribers,
  ]);

  async function refreshSubscriberData() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["subscribers"] }),
      queryClient.invalidateQueries({ queryKey: ["animals"] }),
    ]);
  }

  async function handleCreateSubscriber() {
    if (!newRecipientEmail.trim()) {
      setToast({ message: "Recipient email is required.", open: true, severity: "error" });
      return;
    }
    try {
      await createSubscriberMutation.mutateAsync({
        email: newRecipientEmail.trim(),
        preferences: newRecipientPreferences,
      });
      await refreshSubscriberData();
      setNewRecipientEmail("");
      setNewRecipientPreferences(DEFAULT_SUBSCRIBER_PREFERENCES);
      setToast({ message: "Recipient saved successfully.", open: true, severity: "success" });
    } catch (error) {
      setToast({ message: getErrorMessage(error), open: true, severity: "error" });
    }
  }

  async function handleSaveSubscriberFilters(preferences: SubscriberPreferences) {
    if (!editingSubscriber) return;
    try {
      await updatePreferencesMutation.mutateAsync({
        subscriberId: editingSubscriber.id,
        preferences,
      });
      await refreshSubscriberData();
      setEditingSubscriber(null);
      setToast({ message: "Recipient filters updated.", open: true, severity: "success" });
    } catch (error) {
      setToast({ message: getErrorMessage(error), open: true, severity: "error" });
    }
  }

  async function handleSaveSelectedAnimals(selectedAnimalIds: string[]) {
    if (!managingAnimalsSubscriber) return;
    try {
      await updateSelectedAnimalsMutation.mutateAsync({
        selectedAnimalIds,
        subscriberId: managingAnimalsSubscriber.id,
      });
      await refreshSubscriberData();
      setManagingAnimalsSubscriber(null);
      setToast({
        message:
          selectedAnimalIds.length > 0
            ? "Manual animal access saved."
            : "Manual animal access cleared. The recipient will receive all matching animals again.",
        open: true,
        severity: "success",
      });
    } catch (error) {
      setToast({ message: getErrorMessage(error), open: true, severity: "error" });
    }
  }

  function clearTableFilters() {
    setRecipientSearch("");
    setStatusFilter("all");
    setCatFilterActive(true);
    setLocationFilter([]);
    setBreedFilter([]);
    setLookupAnimalId("");
    setDeliveryLookupFilter("all");
  }

  // Species toggle for inline Add Recipient row
  function handleNewRecipientSpeciesToggle(species: "cat" | "dog") {
    if (species === "dog") return;
    setNewRecipientPreferences((prev) => ({
      ...prev,
      species: prev.species === "cat" ? "all" : "cat",
    }));
  }

  // Sex toggle for inline Add Recipient row
  function handleNewRecipientSexToggle(sex: "male" | "female") {
    setNewRecipientPreferences((prev) => ({
      ...prev,
      sexes: prev.sexes.includes(sex) ? [] : [sex],
    }));
  }

  const catSelected =
    newRecipientPreferences.species === "cat" ||
    newRecipientPreferences.species === "all";
  const dogSelected =
    newRecipientPreferences.species === "dog" ||
    newRecipientPreferences.species === "all";

  const iconCircleBase = {
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    border: "2px solid transparent",
    transition: "all 0.18s ease",
    flexShrink: 0,
  };

  return (
    <>
      <SubscriberFiltersDialog
        animals={animals}
        filterOptions={filterOptions}
        isSaving={updatePreferencesMutation.isPending}
        onClose={() => setEditingSubscriber(null)}
        onSave={handleSaveSubscriberFilters}
        open={editingSubscriber !== null}
        subscriber={editingSubscriber}
      />
      <SubscriberAnimalsDialog
        animals={animals}
        isSaving={updateSelectedAnimalsMutation.isPending}
        onClose={() => setManagingAnimalsSubscriber(null)}
        onSave={handleSaveSelectedAnimals}
        open={managingAnimalsSubscriber !== null}
        subscriber={managingAnimalsSubscriber}
      />
      <Snackbar
        autoHideDuration={5000}
        onClose={() => setToast((current) => ({ ...current, open: false }))}
        open={toast.open}
      >
        <Alert
          onClose={() => setToast((current) => ({ ...current, open: false }))}
          severity={toast.severity}
          sx={{ width: "100%" }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
      <Stack spacing={2.5}>
        <PageHeader
          title="Subscribers"
          description="Manage recipient filters, confirm animal delivery history, and fine-tune which matching animals each person can receive."
          Icon={AlternateEmailRoundedIcon}
          accent="primary"
        />

        {/* ── Add recipient ── */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.5, sm: 3 },
            border: "1px solid",
            borderColor: alpha(theme.palette.primary.main, 0.08),
            boxShadow: `0 14px 32px ${alpha(theme.palette.common.black, 0.05)}`,
          }}
        >
          <Stack spacing={2.5}>
            <Stack spacing={0.75}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Add recipient
              </Typography>
              <Typography sx={{ color: "text.secondary" }}>
                Create a recipient and define the animal filters that have to match before
                notifications are allowed.
              </Typography>
            </Stack>

            {/* Email + Animal type + Sex on one row */}
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              alignItems={{ sm: "flex-end" }}
            >
              {/* Email — takes half the width on sm+ */}
              <TextField
                label="Recipient email"
                onChange={(event) => setNewRecipientEmail(event.target.value)}
                placeholder="foster-coordinator@example.org"
                type="email"
                value={newRecipientEmail}
                sx={{ flex: 1, minWidth: 0 }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: "text.secondary", fontSize: 20 }} />
                    </InputAdornment>
                  ),
                }}
              />

              {/* Animal type */}
              <SpeciesSelector
                catSelected={catSelected}
                dogSelected={dogSelected}
                onToggle={handleNewRecipientSpeciesToggle}
                sectionLabelSx={{ ...sectionLabelSx, color: theme.palette.text.secondary }}
                iconSize={30}
                circleSize={46}
              />

              {/* Sex */}
              <SexSelector
                sexes={newRecipientPreferences.sexes as Array<"male" | "female">}
                onToggle={handleNewRecipientSexToggle}
                sectionLabelSx={{ ...sectionLabelSx, color: theme.palette.text.secondary }}
                iconSize="small"
                circleSize={40}
              />
            </Stack>

            {/* Age (slider) + Breeds + Locations */}
            <SubscriberPreferencesEditor
              matchingAnimalsCount={newRecipientMatchingAnimalsCount}
              onChange={setNewRecipientPreferences}
              options={filterOptions}
              showSpeciesAndSex={false}
              value={newRecipientPreferences}
            />

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
              justifyContent="space-between"
              alignItems={{ sm: "center" }}
            >
              <Alert severity="info" sx={{ flex: 1, borderRadius: 3 }}>
                The recipient will only qualify for animals that match these filters. A manual list
                can further narrow which animals they receive.
              </Alert>
              <Button
                disabled={createSubscriberMutation.isPending}
                onClick={handleCreateSubscriber}
                variant="contained"
              >
                {createSubscriberMutation.isPending ? "Saving recipient..." : "Add recipient"}
              </Button>
            </Stack>
          </Stack>
        </Paper>

        {/* ── Recipient table ── */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.5, sm: 3 },
            border: "1px solid",
            borderColor: alpha(theme.palette.primary.main, 0.08),
            boxShadow: `0 14px 32px ${alpha(theme.palette.common.black, 0.05)}`,
          }}
        >
          <Stack spacing={2.5}>
            <Stack spacing={0.75}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Recipient table
              </Typography>
              <Typography sx={{ color: "text.secondary" }}>
                Filter the table by recipient metadata or pick an animal to see which recipients
                have already been notified about it.
              </Typography>
            </Stack>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1}
              alignItems={{ sm: "center" }}
              justifyContent="space-between"
            >
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                <Chip
                  label={`${filteredSubscribers.length} recipients`}
                  sx={{
                    bgcolor: alpha(theme.palette.primary.main, 0.1),
                    color: theme.palette.primary.dark,
                    fontWeight: 700,
                  }}
                />
                {lookupAnimal ? (
                  <Chip
                    label={`Delivery lookup: ${lookupAnimal.name}`}
                    sx={{
                      bgcolor: alpha(theme.palette.secondary.main, 0.12),
                      color: theme.palette.secondary.dark,
                      fontWeight: 700,
                    }}
                  />
                ) : null}
              </Stack>
              <Button onClick={clearTableFilters} variant="text">
                Clear filters
              </Button>
            </Stack>

            {/* Animal type icon filter row */}
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 600 }}>
                Animal type:
              </Typography>
              <Tooltip title="Cats">
                <Box
                  onClick={() => setCatFilterActive((prev) => !prev)}
                  role="checkbox"
                  aria-checked={catFilterActive}
                  aria-label="Filter by cats"
                  sx={{
                    ...iconCircleBase,
                    width: 40,
                    height: 40,
                    cursor: "pointer",
                    background: catFilterActive
                      ? "linear-gradient(135deg, #F28938, #F6B386)"
                      : "transparent",
                    borderColor: catFilterActive ? "transparent" : theme.palette.divider,
                    boxShadow: catFilterActive ? "0 2px 8px rgba(242,137,56,0.35)" : "none",
                    "&:hover": {
                      boxShadow: catFilterActive
                        ? "0 4px 12px rgba(242,137,56,0.45)"
                        : `0 2px 6px ${alpha(theme.palette.common.black, 0.08)}`,
                    },
                  }}
                >
                  <BrandCatIcon sx={{ fontSize: 26 }} />
                </Box>
              </Tooltip>
              <Tooltip title="Dogs — coming soon">
                <Box
                  aria-disabled="true"
                  aria-label="Dogs (coming soon)"
                  sx={{
                    ...iconCircleBase,
                    width: 40,
                    height: 40,
                    cursor: "not-allowed",
                    background: "linear-gradient(135deg, #F28938, #F6B386)",
                    borderColor: "transparent",
                    opacity: 0.38,
                  }}
                >
                  <BrandDogIcon sx={{ fontSize: 26 }} />
                </Box>
              </Tooltip>
            </Stack>

            {/* Text field filters */}
            <Box
              sx={{
                display: "grid",
                gap: 1.5,
                gridTemplateColumns: {
                  xs: "1fr",
                  md: "repeat(2, minmax(0, 1fr))",
                  xl: lookupAnimal
                    ? "repeat(5, minmax(0, 1fr))"
                    : "repeat(4, minmax(0, 1fr))",
                },
              }}
            >
              <TextField
                fullWidth
                label="Search recipient"
                onChange={(event) => setRecipientSearch(event.target.value)}
                value={recipientSearch}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: "text.secondary", fontSize: 20 }} />
                    </InputAdornment>
                  ),
                }}
              />
              <TextField
                fullWidth
                label="Recipient status"
                onChange={(event) =>
                  setStatusFilter(event.target.value as Subscriber["status"] | "all")
                }
                select
                value={statusFilter}
              >
                <MenuItem value="all">All statuses</MenuItem>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="pending_verification">Pending verification</MenuItem>
                <MenuItem value="unsubscribed">Unsubscribed</MenuItem>
                <MenuItem value="bounced">Bounced</MenuItem>
              </TextField>
              <TextField
                fullWidth
                size="small"
                label="Locations"
                onChange={(event) =>
                  setLocationFilter(
                    Array.isArray(event.target.value)
                      ? event.target.value
                      : [event.target.value].filter(Boolean),
                  )
                }
                select
                SelectProps={{
                  multiple: true,
                  displayEmpty: true,
                  MenuProps: { PaperProps: { sx: { maxHeight: 320 } } },
                }}
                value={locationFilter}
              >
                {filterOptions.locations.length > 0 ? (
                  filterOptions.locations.map((loc) => (
                    <MenuItem key={loc} value={loc}>
                      {loc}
                    </MenuItem>
                  ))
                ) : (
                  <MenuItem disabled value="">
                    No locations available yet
                  </MenuItem>
                )}
              </TextField>
              <TextField
                fullWidth
                size="small"
                label="Breeds"
                onChange={(event) =>
                  setBreedFilter(
                    Array.isArray(event.target.value)
                      ? event.target.value
                      : [event.target.value].filter(Boolean),
                  )
                }
                select
                SelectProps={{
                  multiple: true,
                  displayEmpty: true,
                  MenuProps: { PaperProps: { sx: { maxHeight: 320 } } },
                }}
                value={breedFilter}
              >
                {filterOptions.breeds.length > 0 ? (
                  filterOptions.breeds.map((breed) => (
                    <MenuItem key={breed} value={breed}>
                      {breed}
                    </MenuItem>
                  ))
                ) : (
                  <MenuItem disabled value="">
                    No breeds available yet
                  </MenuItem>
                )}
              </TextField>
              {lookupAnimal ? (
                <TextField
                  fullWidth
                  label="Lookup delivery status"
                  onChange={(event) =>
                    setDeliveryLookupFilter(
                      event.target.value as NotificationDeliveryStatus | "all" | "not_sent",
                    )
                  }
                  select
                  value={deliveryLookupFilter}
                >
                  <MenuItem value="all">Any delivery state</MenuItem>
                  <MenuItem value="sent">Sent</MenuItem>
                  <MenuItem value="queued">Queued</MenuItem>
                  <MenuItem value="sending">Sending</MenuItem>
                  <MenuItem value="failed">Failed</MenuItem>
                  <MenuItem value="skipped">Skipped</MenuItem>
                  <MenuItem value="not_sent">Not sent</MenuItem>
                </TextField>
              ) : null}
            </Box>

            {lookupAnimal ? (
              <Alert severity="info" sx={{ borderRadius: 3 }}>
                The table is currently showing whether each recipient has already received a
                notification for {lookupAnimal.name}.
              </Alert>
            ) : null}
            <SubscribersTable
              emptyMessage="Create a recipient above or clear the current filters if you expected to see one."
              isLoading={subscribersQuery.isPending || animalsQuery.isPending}
              lookupAnimal={lookupAnimal}
              matchingAnimalCounts={matchingAnimalCounts}
              maxHeight={{ xs: 540, md: "calc(100vh - 320px)" }}
              onEditFilters={setEditingSubscriber}
              onManageAnimals={setManagingAnimalsSubscriber}
              onSendNotification={handleSendNotification}
              sendingNotificationFor={sendingNotificationFor}
              onDeleteSubscriber={handleDeleteSubscriber}
              deletingSubscriberId={deletingSubscriberId}
              subscribers={filteredSubscribers}
            />
          </Stack>
        </Paper>

        {/* Email Template Configuration */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.5, sm: 3 },
            border: "1px solid",
            borderColor: alpha(theme.palette.primary.main, 0.08),
            boxShadow: `0 14px 32px ${alpha(theme.palette.common.black, 0.05)}`,
          }}
        >
          <Stack spacing={2.5}>
            <EmailTemplateConfigurator
              enabled={emailTemplateConfigEditing}
              onEnabledChange={setEmailTemplateConfigEditing}
              onSave={handleEmailTemplateConfigSave}
              isSaving={emailTemplateConfigSaving}
              catCount={emailTemplateCatCount}
              onCatCountChange={setEmailTemplateCatCount}
              dogCount={emailTemplateDogCount}
              onDogCountChange={setEmailTemplateDogCount}
              dogsAvailable={dogsAvailable}
            />
          </Stack>
        </Paper>
      </Stack>
    </>
  );
}

function getUniqueOptionValues(values: Array<string | undefined>) {
  return [...new Set(values.filter((value): value is string => Boolean(value?.trim())))]
    .map((value) => value.trim())
    .sort((left, right) => left.localeCompare(right));
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "Something went wrong while updating recipients.";
}
