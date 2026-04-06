import type { Animal } from "@paws/contracts";
import type { AppConfig } from "../shared/types/index.js";

export type PendingAnimalHint = {
  imageUrl?: string;
  name: string;
};

export type PawsCatsListingAnimal = {
  age?: string;
  breed?: string;
  detailUrl: string;
  id: string;
  imageUrl?: string;
  location?: string;
  name: string;
  sex?: Animal["sex"];
  spayedNeutered?: boolean;
};

export type PawsCatsListingResult = {
  openAnimals: PawsCatsListingAnimal[];
  pendingAnimals: PendingAnimalHint[];
  scrapedAt: string;
  sourceUrl: string;
};

export type PawsCatsScrapeResult = {
  openAnimals: Animal[];
  pendingAnimals: PendingAnimalHint[];
  scrapedAt: string;
  sourceUrl: string;
};

const PAWS_MIRROR_TIMEOUT_MS = 20_000;
const PAWS_MIRROR_MAX_ATTEMPTS = 3;
const PAWS_DETAIL_FETCH_CONCURRENCY = 3;

export async function scrapePawsCatsListing(
  appConfig: AppConfig,
): Promise<PawsCatsListingResult> {
  const listingMarkdown = await fetchPawsMarkdown(appConfig.pawsContentProxyBaseUrl, appConfig.pawsCatsUrl);
  const openAnimals = parseAvailableAnimalCards(listingMarkdown);
  const pendingAnimals = parsePendingAnimalHints(listingMarkdown);

  return {
    openAnimals,
    pendingAnimals,
    scrapedAt: new Date().toISOString(),
    sourceUrl: appConfig.pawsCatsUrl,
  };
}

export async function scrapePawsCats(
  appConfig: AppConfig,
  listingResult?: PawsCatsListingResult,
): Promise<PawsCatsScrapeResult> {
  const listing = listingResult ?? (await scrapePawsCatsListing(appConfig));

  const openAnimals = await mapWithConcurrency(listing.openAnimals, PAWS_DETAIL_FETCH_CONCURRENCY, async (card) => {
      const detailMarkdown = await fetchPawsMarkdown(appConfig.pawsContentProxyBaseUrl, card.detailUrl);
      return parseAnimalDetailPage(detailMarkdown, card);
    });

  return {
    openAnimals,
    pendingAnimals: listing.pendingAnimals,
    scrapedAt: listing.scrapedAt,
    sourceUrl: listing.sourceUrl,
  };
}

function buildMirrorUrl(mirrorBaseUrl: string, targetUrl: string) {
  return `${mirrorBaseUrl}${targetUrl}`;
}

async function fetchPawsMarkdown(mirrorBaseUrl: string, targetUrl: string) {
  const mirroredUrl = buildMirrorUrl(mirrorBaseUrl, targetUrl);

  for (let attempt = 1; attempt <= PAWS_MIRROR_MAX_ATTEMPTS; attempt += 1) {
    const response = await fetch(mirroredUrl, {
      headers: {
        Accept: "text/plain, text/markdown;q=0.9, */*;q=0.8",
        "User-Agent": "paws-email-notifications/0.1 (+https://github.com/kninawe/paws-email-notifications)",
      },
      signal: AbortSignal.timeout(PAWS_MIRROR_TIMEOUT_MS),
    });

    if (response.ok) {
      const body = await response.text();
      const markdownSeparator = "Markdown Content:\n";
      const markdownIndex = body.indexOf(markdownSeparator);

      return markdownIndex >= 0 ? body.slice(markdownIndex + markdownSeparator.length).trim() : body.trim();
    }

    if (response.status === 429 && attempt < PAWS_MIRROR_MAX_ATTEMPTS) {
      await sleep(getRetryDelayMs(response.headers.get("retry-after"), attempt));
      continue;
    }

    throw new Error(
      `Unable to fetch PAWS content for ${targetUrl}: ${response.status} ${response.statusText}.`,
    );
  }

  throw new Error(`Unable to fetch PAWS content for ${targetUrl}: retry attempts exhausted.`);
}

function parseAvailableAnimalCards(markdown: string): PawsCatsListingAnimal[] {
  const cards = [
    ...markdown.matchAll(
      /\[\!\[Image [^\]]+\]\((?<imageUrl>[^)]+)\)\s*###\s*(?<summary>[^\]]+?)\]\((?<detailUrl>https:\/\/www\.paws\.org\/animal\?animal_id=(?<id>\d+))\)/g,
    ),
  ];

  return cards.map((match) => {
    const id = match.groups?.id;
    const detailUrl = match.groups?.detailUrl;
    const summary = match.groups?.summary?.trim();

    if (!id || !detailUrl || !summary) {
      throw new Error("Encountered an adoptable cat card without an animal id or detail URL.");
    }

    const listingSummary = parseListingSummary(summary);

    return {
      age: listingSummary.age,
      breed: listingSummary.breed,
      id,
      detailUrl,
      imageUrl: match.groups?.imageUrl,
      location: listingSummary.location,
      name: listingSummary.name,
      sex: listingSummary.sex,
      spayedNeutered: listingSummary.spayedNeutered,
    };
  });
}

function parsePendingAnimalHints(markdown: string): PendingAnimalHint[] {
  const hints = [
    ...markdown.matchAll(
      /Adoption Pending!\[Image [^\]]+\]\((?<imageUrl>[^)]+)\)\s*\n+\s*###\s+(?<name>[^\n]+)/g,
    ),
  ];

  return hints
    .map((match) => ({
      imageUrl: match.groups?.imageUrl,
      name: match.groups?.name?.trim() ?? "",
    }))
    .filter((hint) => hint.name.length > 0);
}

function parseAnimalDetailPage(markdown: string, card: PawsCatsListingAnimal): Animal {
  const meetHeadingMatch = markdown.match(/^## Meet (?<name>[^\n]+)$/m);

  if (!meetHeadingMatch?.groups?.name) {
    throw new Error(`Unable to find a "Meet" heading on PAWS detail page ${card.detailUrl}.`);
  }

  const detailsSection = extractAnimalDetailsSection(markdown, meetHeadingMatch[0]);
  const lines = detailsSection
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const imageUrls: string[] = [];
  const facts = new Map<string, string>();
  const descriptionLines: string[] = [];

  for (const line of lines) {
    const imageMatch = line.match(/^!\[Image [^\]]+\]\((?<imageUrl>[^)]+)\)$/);

    if (imageMatch?.groups?.imageUrl) {
      imageUrls.push(imageMatch.groups.imageUrl);
      continue;
    }

    const factMatch = line.match(/^\*\s+(?<key>[^:]+):\s*(?<value>.+)$/);

    if (factMatch?.groups?.key && factMatch.groups.value) {
      facts.set(factMatch.groups.key.trim(), factMatch.groups.value.trim());
      continue;
    }

    descriptionLines.push(line);
  }

  const detailId = facts.get("ID");

  if (detailId && detailId !== card.id) {
    throw new Error(`PAWS detail page id mismatch for ${card.detailUrl}: expected ${card.id}, received ${detailId}.`);
  }

  const uniqueImageUrls = [...new Set([card.imageUrl, ...imageUrls].filter((imageUrl): imageUrl is string => Boolean(imageUrl)))];

  return {
    id: card.id,
    species: "cat",
    name: meetHeadingMatch.groups.name.trim(),
    breed: facts.get("Breed"),
    age: facts.get("Age"),
    location: facts.get("Location"),
    status: "open",
    imageUrl: uniqueImageUrls[0],
    imageUrls: uniqueImageUrls.length > 0 ? uniqueImageUrls : undefined,
    sourceUrl: card.detailUrl,
    description: descriptionLines.join(" ").replace(/\s+/g, " ").trim() || undefined,
    sex: parseAnimalSex(facts.get("Gender")),
    size: facts.get("Size"),
    color: facts.get("Color"),
    spayedNeutered: parseSpayNeuterValue(facts.get("Spayed / Neutered")),
  };
}

function extractAnimalDetailsSection(markdown: string, meetHeading: string) {
  const sectionStart = markdown.indexOf(meetHeading);

  if (sectionStart < 0) {
    throw new Error("Unable to locate the animal details section in the PAWS detail page.");
  }

  const likeThisOneIndex = markdown.indexOf("\n\n[Like this one?]", sectionStart);
  const sectionEnd = likeThisOneIndex >= 0 ? likeThisOneIndex : markdown.length;

  return markdown.slice(sectionStart + meetHeading.length, sectionEnd).trim();
}

function parseAnimalSex(value?: string): Animal["sex"] {
  if (!value) {
    return undefined;
  }

  const normalizedValue = value.trim().toLowerCase();

  if (normalizedValue === "female") {
    return "female";
  }

  if (normalizedValue === "male") {
    return "male";
  }

  return undefined;
}

function parseSpayNeuterValue(value?: string) {
  if (!value) {
    return undefined;
  }

  const normalizedValue = value.trim().toLowerCase();

  if (normalizedValue === "yes") {
    return true;
  }

  if (normalizedValue === "no") {
    return false;
  }

  return undefined;
}

function parseListingSummary(summary: string) {
  const match = summary.match(
    /^(?<name>.+?) (?<sex>Female|Male) \/ (?<altered>Spayed|Neutered) (?<breed>.+?) (?<age>\d+\s+years?(?:\s+\d+\s+months?)?) (?<location>.+)$/,
  );

  if (!match?.groups?.name) {
    return {
      age: undefined,
      breed: undefined,
      location: undefined,
      name: summary,
      sex: undefined,
      spayedNeutered: undefined,
    };
  }

  return {
    age: match.groups.age?.trim(),
    breed: match.groups.breed?.trim(),
    location: match.groups.location?.trim(),
    name: match.groups.name.trim(),
    sex: parseAnimalSex(match.groups.sex),
    spayedNeutered: true,
  };
}

async function mapWithConcurrency<TInput, TOutput>(
  items: TInput[],
  concurrency: number,
  iteratee: (item: TInput) => Promise<TOutput>,
) {
  const results: TOutput[] = new Array(items.length);
  let nextIndex = 0;

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (nextIndex < items.length) {
      const currentIndex = nextIndex;
      nextIndex += 1;
      results[currentIndex] = await iteratee(items[currentIndex]);
    }
  });

  await Promise.all(workers);

  return results;
}

function getRetryDelayMs(retryAfterHeader: string | null, attempt: number) {
  const retryAfterSeconds = retryAfterHeader ? Number(retryAfterHeader) : Number.NaN;

  if (!Number.isNaN(retryAfterSeconds) && retryAfterSeconds > 0) {
    return retryAfterSeconds * 1000;
  }

  return attempt * 1500;
}

function sleep(delayMs: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, delayMs);
  });
}
