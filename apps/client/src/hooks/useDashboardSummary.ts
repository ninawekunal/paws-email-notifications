import { useQuery } from "@tanstack/react-query";
import { getAnimals } from "../controllers/animals.controller";
import { getSubscribers } from "../controllers/subscribers.controller";
import { getScraperRules } from "../controllers/scraperRules.controller";
import { useApiBaseUrl } from "../controllers/apiClient";

export function useDashboardSummary() {
  const apiBaseUrl = useApiBaseUrl();

  const animals = useQuery({
    queryKey: ["animals"],
    queryFn: () => getAnimals(apiBaseUrl),
  });
  const subscribers = useQuery({
    queryKey: ["subscribers"],
    queryFn: () => getSubscribers(apiBaseUrl),
  });
  const scraperRules = useQuery({
    queryKey: ["scraper-rules"],
    queryFn: () => getScraperRules(apiBaseUrl),
  });

  return { animals, subscribers, scraperRules };
}
