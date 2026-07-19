export type NormalizedJob = {
  id: string;
  provider: string;
  externalId: string;
  company: string;
  title: string;
  location: string;
  workplace: string;
  description: string;
  applyUrl: string;
  descriptionHash: string;
  matchScore: number;
  eligibility: "likely" | "check" | "conflict" | "ineligible";
  eligibilityNote: string;
  publishedAt: string | null;
};

type Source = {
  provider: "ashby" | "greenhouse";
  board: string;
  company: string;
};

// Example: INTERNSHIP_SIGNAL_SOURCES='[{"provider":"ashby","board":"example-board","company":"Example Company"}]'
function configuredSources(value = process.env.INTERNSHIP_SIGNAL_SOURCES): Source[] {
  if (!value?.trim()) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error("INTERNSHIP_SIGNAL_SOURCES must be a valid JSON array");
  }

  if (!Array.isArray(parsed)) {
    throw new Error("INTERNSHIP_SIGNAL_SOURCES must be a JSON array");
  }

  return parsed.map((entry, index) => {
    if (!entry || typeof entry !== "object") {
      throw new Error(`INTERNSHIP_SIGNAL_SOURCES entry ${index + 1} must be an object`);
    }
    const source = entry as Record<string, unknown>;
    const provider = source.provider;
    const board = typeof source.board === "string" ? source.board.trim() : "";
    const company = typeof source.company === "string" ? source.company.trim() : "";
    if ((provider !== "ashby" && provider !== "greenhouse") || !board || !company) {
      throw new Error(`INTERNSHIP_SIGNAL_SOURCES entry ${index + 1} requires provider, board, and company`);
    }
    return { provider, board, company };
  });
}

const sources = configuredSources();

function stripHtml(input: string) {
  return input
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&#39;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function hashText(input: string) {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function hasPartTimePattern(input: string) {
  const text = input.toLowerCase().replace(/\s+/g, " ");
  return /\bpart[- ]time\b/.test(text)
    || /\b(?:this role|this position|working pattern|contract type|hours?)\b.{0,60}\bpart[- ]time\b/.test(text)
    || /\bpart[- ]time\b.{0,60}\b(?:role|position|contract|hours?|per week)\b/.test(text)
    || /\b(?:[1-9]|[12]\d|3[0-5])\s*(?:hours?|hrs?)\s*(?:per|a|\/)\s*week\b/.test(text);
}

export function isRelevant(title: string, description: string) {
  const titleText = title.toLowerCase();
  const descriptionText = description.toLowerCase().replace(/\s+/g, " ");
  const text = `${titleText} ${descriptionText}`;
  const studentRole = /\b(intern|internship|co-op|placement|student)\b/.test(text);
  const aiRole = /\b(machine learning|artificial intelligence|ai\b|ml\b|data scien|deep learning|nlp|computer vision|llm|research engineer|quantitative research)/.test(text);
  const softwareAi = /software engineer/.test(titleText) && /\b(ai|ml|llm|agent|model)/.test(descriptionText);

  const partTimeRole = hasPartTimePattern(text);
  const seniorTitle = /\b(?:senior|staff|principal|lead|manager|head|director|vice president|vp)\b/.test(titleText);
  const explicitAiTitle = /\b(?:ai|ml|machine learning|artificial intelligence|data scientist|data science|applied scientist|research engineer|research assistant|quantitative researcher|nlp|computer vision)\b/.test(titleText);
  const partTimeSoftwareAi = /(?:software engineer|developer)/.test(titleText)
    && (/\b(?:build|develop|deploy|train|evaluate|implement|integrate)\b[^.]{0,100}\b(?:ai|ml|llm|machine learning|artificial intelligence|nlp|computer vision)\b/.test(descriptionText)
      || /\b(?:ai|ml|llm|machine learning|artificial intelligence|nlp|computer vision)\b[^.]{0,100}\b(?:models?|systems?|features?|pipelines?)\b/.test(descriptionText));

  return (studentRole && (aiRole || softwareAi))
    || (partTimeRole && !seniorTitle && (explicitAiTitle || partTimeSoftwareAi));
}

export function isUKScope(location: string, description: string, workplace = "") {
  const locationText = location.toLowerCase();
  const descriptionText = description.toLowerCase();
  const workText = `${locationText} ${workplace.toLowerCase()}`;
  const explicitUK = /\b(?:united kingdom|u\.?k\.?|england|scotland|wales|northern ireland)\b/.test(locationText)
    || /\b(?:london|manchester|edinburgh|glasgow|bristol|leeds)\b/.test(locationText);
  if (explicitUK) return true;

  const remote = /\bremote(?:ly)?\b/.test(workText);
  if (!remote) return false;

  if (/\b(?:europe|emea|worldwide|global|anywhere)\b/.test(locationText)) return true;
  const remoteAccessSignals = [
    /\bremote(?:ly)?\s+(?:from|within|across|in)\s+(?:the\s+)?(?:uk|united kingdom|europe|emea)\b/,
    /\b(?:uk|united kingdom)[- ]based\s+(?:candidates?|employees?|role|position)\b/,
    /\b(?:candidates?|applicants?|employees?)\s+(?:based|located|resident)\s+in\s+(?:the\s+)?(?:uk|united kingdom|europe|emea)\b/,
    /\b(?:right|authori[sz]ation|eligible)\s+to\s+work\s+in\s+(?:the\s+)?(?:uk|united kingdom)\b/,
    /\bwork\s+from\s+anywhere\b/,
    /\bremote\b[^.]{0,90}\b(?:uk|united kingdom|europe|emea|worldwide|global)\b/,
  ];
  return remoteAccessSignals.some((pattern) => pattern.test(descriptionText));
}

function scoreJob(title: string, description: string, location: string) {
  const text = `${title} ${description}`.toLowerCase();
  let score = 45;
  const weightedTerms: Array<[RegExp, number]> = [
    [/\bllm|large language model|generative ai/, 9],
    [/python/, 8],
    [/tensorflow|keras|scikit-learn/, 7],
    [/data (pipeline|ingestion|model)/, 6],
    [/computer vision|classification|deep learning/, 6],
    [/research|publication/, 5],
    [/spring|java|microservice/, 4],
    [/statistics|probability/, 4],
  ];
  for (const [pattern, value] of weightedTerms) if (pattern.test(text)) score += value;
  if (/london|united kingdom|\buk\b|remote/.test(location.toLowerCase())) score += 5;
  if (hasPartTimePattern(text)) score += 4;
  if (/phd required|doctoral candidates only|currently pursuing a phd/.test(text)) score -= 18;
  return Math.max(35, Math.min(96, score));
}

export function assessEligibility(title: string, description: string, location: string, workplace: string) {
  const text = `${title} ${description}`.toLowerCase();
  const partTime = hasPartTimePattern(text);
  const substantialWeeklyHours = /\b(?:2[5-9]|3[0-5])\s*(?:hours?|hrs?)\s*(?:per|a|\/)\s*week\b/.test(text);
  if (/graduat(?:e|ing) in 2028|class of 2028/.test(text)) {
    return { eligibility: "ineligible" as const, note: "The stated graduation window does not match a September 2027 MSc completion." };
  }
  if (/phd required|doctoral candidates only|currently pursuing a phd/.test(text) && !/master['’]?s|msc/.test(text)) {
    return { eligibility: "ineligible" as const, note: "The listing appears to require current doctoral study." };
  }
  if (/fall 2026|september.{0,20}december/.test(text) && /full.?time/.test(text)) {
    return { eligibility: "conflict" as const, note: "A full-time autumn commitment may conflict with the first academic term." };
  }
  if (/no (visa )?sponsorship|must have.*right to work|uk work rights required/.test(text)) {
    return { eligibility: "check" as const, note: `${partTime ? "The role offers a part-time pattern, but " : ""}confirm UK work authorisation before investing time in the application.` };
  }
  if (/remote/i.test(`${location} ${workplace}`) && !/\b(?:united kingdom|u\.?k\.?|england|scotland|wales|northern ireland|london)\b/i.test(location)) {
    return { eligibility: "check" as const, note: `The ${partTime ? "part-time " : ""}remote scope appears to cover Europe or global locations; confirm the employer can engage a UK-based student.` };
  }
  if (partTime && substantialWeeklyHours) {
    return { eligibility: "check" as const, note: "The role is part-time, but the stated weekly commitment may be substantial during term; confirm timetable flexibility before applying." };
  }
  if (partTime) {
    return { eligibility: "likely" as const, note: "The part-time pattern appears compatible with study in principle; confirm weekly hours, term-time flexibility, and work authorisation with the employer." };
  }
  return { eligibility: "likely" as const, note: "No hard eligibility conflict was detected; confirm dates and work pattern with the employer." };
}

async function fetchAshby(source: Source): Promise<NormalizedJob[]> {
  const response = await fetch(`https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(source.board)}?includeCompensation=true`, {
    headers: { "User-Agent": "Internship-Signal/1.0" },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`${source.company}: Ashby returned ${response.status}`);
  const data = (await response.json()) as { jobs?: Array<Record<string, unknown>> };
  return (data.jobs ?? []).flatMap((raw) => {
    const title = String(raw.title ?? "");
    const description = String(raw.descriptionPlain ?? stripHtml(String(raw.descriptionHtml ?? "")));
    if (!isRelevant(title, description)) return [];
    const location = String(raw.location ?? "");
    const workplace = String(raw.workplaceType ?? (raw.isRemote ? "Remote" : ""));
    if (!isUKScope(location, description, workplace)) return [];
    const externalId = String(raw.id ?? raw.jobUrl ?? title);
    const eligibility = assessEligibility(title, description, location, workplace);
    return [{
      id: `ashby-${source.board}-${hashText(externalId)}`,
      provider: "Ashby",
      externalId,
      company: source.company,
      title,
      location,
      workplace,
      description,
      applyUrl: String(raw.applyUrl ?? raw.jobUrl ?? ""),
      descriptionHash: hashText(description),
      matchScore: scoreJob(title, description, location),
      eligibility: eligibility.eligibility,
      eligibilityNote: eligibility.note,
      publishedAt: raw.publishedAt ? String(raw.publishedAt) : null,
    }];
  });
}

async function fetchGreenhouse(source: Source): Promise<NormalizedJob[]> {
  const response = await fetch(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(source.board)}/jobs?content=true`, {
    headers: { "User-Agent": "Internship-Signal/1.0" },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`${source.company}: Greenhouse returned ${response.status}`);
  const data = (await response.json()) as { jobs?: Array<Record<string, unknown>> };
  return (data.jobs ?? []).flatMap((raw) => {
    const title = String(raw.title ?? "");
    const description = stripHtml(String(raw.content ?? ""));
    if (!isRelevant(title, description)) return [];
    const rawLocation = raw.location as { name?: string } | undefined;
    const location = String(rawLocation?.name ?? "");
    const workplace = /remote/i.test(location) ? "Remote" : "";
    if (!isUKScope(location, description, workplace)) return [];
    const externalId = String(raw.id ?? raw.absolute_url ?? title);
    const eligibility = assessEligibility(title, description, location, workplace);
    return [{
      id: `greenhouse-${source.board}-${hashText(externalId)}`,
      provider: "Greenhouse",
      externalId,
      company: source.company,
      title,
      location,
      workplace,
      description,
      applyUrl: String(raw.absolute_url ?? ""),
      descriptionHash: hashText(description),
      matchScore: scoreJob(title, description, location),
      eligibility: eligibility.eligibility,
      eligibilityNote: eligibility.note,
      publishedAt: raw.updated_at ? String(raw.updated_at) : null,
    }];
  });
}

export async function discoverJobs() {
  const results = await Promise.allSettled(
    sources.map((source) => source.provider === "ashby" ? fetchAshby(source) : fetchGreenhouse(source)),
  );
  const jobs: NormalizedJob[] = [];
  const errors: string[] = [];
  const completedSourcePrefixes: string[] = [];
  results.forEach((result, index) => {
    const source = sources[index];
    if (result.status === "fulfilled") {
      jobs.push(...result.value);
      completedSourcePrefixes.push(`${source.provider}-${source.board}-`);
    } else {
      errors.push(`${source.company}: ${result.reason instanceof Error ? result.reason.message : String(result.reason)}`);
    }
  });
  return { jobs, errors, sourcesChecked: sources.length, completedSourcePrefixes };
}
