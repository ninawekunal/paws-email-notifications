import {
  CreateSubscriberInputSchema,
  SubscriberSchema,
  UpdateSubscriberPreferencesInputSchema,
  UpdateSubscriberSelectedAnimalsInputSchema,
  type CreateSubscriberInput,
  type Subscriber,
  type UpdateSubscriberPreferencesInput,
  type UpdateSubscriberSelectedAnimalsInput,
} from "@paws/contracts";
import { fetchJson, useApiBaseUrl } from "./apiClient";

export async function getSubscribers(apiBaseUrl: string): Promise<Subscriber[]> {
  const data = await fetchJson<unknown>(`${apiBaseUrl}/subscribers`);
  return SubscriberSchema.array().parse(data);
}

export async function createSubscriber(
  apiBaseUrl: string,
  input: CreateSubscriberInput,
): Promise<Subscriber> {
  const data = await fetchJson<unknown>(`${apiBaseUrl}/subscribers`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(CreateSubscriberInputSchema.parse(input)),
  });

  return SubscriberSchema.parse(data);
}

export async function updateSubscriberPreferences(
  apiBaseUrl: string,
  subscriberId: string,
  input: UpdateSubscriberPreferencesInput,
): Promise<Subscriber> {
  const data = await fetchJson<unknown>(`${apiBaseUrl}/subscribers/${subscriberId}/preferences`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(UpdateSubscriberPreferencesInputSchema.parse(input)),
  });

  return SubscriberSchema.parse(data);
}

export async function updateSubscriberSelectedAnimals(
  apiBaseUrl: string,
  subscriberId: string,
  input: UpdateSubscriberSelectedAnimalsInput,
): Promise<Subscriber> {
  const data = await fetchJson<unknown>(`${apiBaseUrl}/subscribers/${subscriberId}/selected-animals`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(UpdateSubscriberSelectedAnimalsInputSchema.parse(input)),
  });

  return SubscriberSchema.parse(data);
}

export async function getEmailTemplateConfig(apiBaseUrl: string): Promise<{
  catCount: number;
  dogCount: number;
}> {
  const data = await fetchJson<unknown>(`${apiBaseUrl}/email-template-config`);
  return {
    catCount: (data as Record<string, unknown>).catCount as number,
    dogCount: (data as Record<string, unknown>).dogCount as number,
  };
}

export async function updateEmailTemplateConfig(
  apiBaseUrl: string,
  catCount: number,
  dogCount: number,
): Promise<{ catCount: number; dogCount: number }> {
  const data = await fetchJson<unknown>(`${apiBaseUrl}/email-template-config`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ catCount, dogCount }),
  });

  return {
    catCount: (data as Record<string, unknown>).catCount as number,
    dogCount: (data as Record<string, unknown>).dogCount as number,
  };
}

export async function sendNotificationToSubscriber(
  apiBaseUrl: string,
  subscriberId: string,
): Promise<{ success: boolean; message: string }> {
  const data = await fetchJson<unknown>(`${apiBaseUrl}/subscribers/${subscriberId}/send-notification`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({}),
  });

  return {
    success: (data as Record<string, unknown>).success as boolean,
    message: (data as Record<string, unknown>).message as string,
  };
}

export async function deleteSubscriber(
  apiBaseUrl: string,
  subscriberId: string,
): Promise<void> {
  await fetchJson<unknown>(`${apiBaseUrl}/subscribers/${subscriberId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
  });
}

export function useSubscribersEndpoint() {
  return `${useApiBaseUrl()}/subscribers`;
}
