import { candidate } from "@/app/data/candidate";
import type { Eligibility, Job, KeywordAdvice } from "@/app/data/jobs";

export type LiveJobRow = {
  id: string;
  provider?: string | null;
  company: string;
  title: string;
  location?: string | null;
  workplace?: string | null;
  description?: string | null;
  applyUrl: string;
  matchScore?: number | null;
  eligibility?: string | null;
  eligibilityNote?: string | null;
  publishedAt?: string | null;
  lastSeenAt?: string | null;
  payloadJson?: string | null;
  status?: string | null;
};

type TermRule = {
  term: string;
  pattern: RegExp;
  evidence?: string;
  guidance?: string;
  gap?: string;
  confirm?: string;
};

const termRules: TermRule[] = [
  { term: "Python", pattern: /\bpython\b/i, evidence: "Python-based ML projects and data analysis", guidance: "Name Python beside the project or internship evidence that supports it." },
  { term: "Java", pattern: /\bjava\b/i, evidence: "Enterprise Java feature delivery", guidance: "Keep Java beside the customer-facing workflow work." },
  { term: "TypeScript", pattern: /\btypescript\b/i, evidence: "TypeScript-based agentic workflow tooling", guidance: "Tie TypeScript to the Internship Signal independent project." },
  { term: "JavaScript", pattern: /\bjavascript\b/i, evidence: "Customer-facing JavaScript feature work", guidance: "Retain JavaScript only where the product-work evidence supports it." },
  { term: "SQL", pattern: /\bsql\b/i, evidence: "SQL in customer-facing workflow features", guidance: "Connect SQL to the verified applications-development experience." },
  { term: "LLM APIs", pattern: /\b(?:llm|large language model|generative ai|genai)\b/i, evidence: "Production LLM API integration with Spring AI", guidance: "Lead with the verified Spring AI and Spring Boot LLM API integration." },
  { term: "TensorFlow", pattern: /\btensorflow\b/i, evidence: "TensorFlow generative-modelling project work", guidance: "Connect TensorFlow to the conditional image-synthesis project." },
  { term: "Keras", pattern: /\bkeras\b/i, evidence: "Keras generative-modelling project work", guidance: "Connect Keras to the conditional image-synthesis project." },
  { term: "scikit-learn", pattern: /\b(?:scikit-learn|sklearn)\b/i, evidence: "scikit-learn classification project work", guidance: "Tie scikit-learn to the verified classification evidence." },
  { term: "Computer vision", pattern: /\b(?:computer vision|image classification|visual recognition)\b/i, evidence: "Multi-architecture image-classification comparison", guidance: "Surface the comparison of convolutional architectures and documented trade-offs." },
  { term: "Deep learning", pattern: /\bdeep learning\b/i, evidence: "Deep-learning vision and image-synthesis projects", guidance: "Use deep learning next to a specific verified project." },
  { term: "Random Forest", pattern: /\brandom forest\b/i, evidence: "Random Forest intrusion-classification project", guidance: "Name Random Forest with the network-intrusion classification project." },
  { term: "Spring Boot", pattern: /\bspring boot\b/i, evidence: "Spring Boot enterprise integration work", guidance: "Keep Spring Boot in the LLM integration bullet." },
  { term: "Spring AI", pattern: /\bspring ai\b/i, evidence: "Spring AI LLM integration work", guidance: "Keep Spring AI in the LLM integration bullet." },
  { term: "Microservices", pattern: /\bmicroservices?\b/i, evidence: "Contribution to a monolith-to-microservices migration", guidance: "Describe this as a contribution to migration, not ownership of a distributed platform." },
  { term: "Data ingestion", pattern: /\b(?:data ingestion|ingest(?:ed|ion)?|etl|data pipeline)\b/i, evidence: "Python-based ingestion, cleaning, and standardisation", guidance: "Move the verified data-preparation work into a prominent bullet." },
  { term: "Data modelling", pattern: /\b(?:data model(?:l)?ing|data models?|schema design)\b/i, confirm: "The demo evidence covers data preparation; add data modelling only after a specific schema or model contribution is verified." },
  { term: "Statistical analysis", pattern: /\b(?:statistics?|statistical analysis|probability)\b/i, evidence: "Statistical analysis across operational data and ML projects", guidance: "Use the verified analytical and model-comparison evidence." },
  { term: "Research", pattern: /\b(?:research|publication|scientific)\b/i, evidence: "An example publication and applied-ML project work", guidance: "Place the publication and selected project close to the top for research-heavy roles." },
  { term: "Cross-functional", pattern: /\b(?:cross-functional|stakeholders?|collaborat(?:e|ion)|communication)\b/i, evidence: "Analytical findings communicated through visualisations and reports", guidance: "Use the verified analysis and presentation evidence." },
  { term: "Cloud", pattern: /\b(?:aws|gcp|azure|cloud infrastructure|cloud computing)\b/i, evidence: "Cloud-foundation training", guidance: "Label cloud knowledge as training-backed unless hands-on deployment can be verified." },
  { term: "REST APIs", pattern: /\brest(?:ful)? apis?\b/i, confirm: "The resume confirms LLM API integration but not the transport style; add REST only after confirming it." },
  { term: "Prompt engineering", pattern: /\bprompt engineering\b/i, confirm: "Use this only if prompts were personally designed, tested, or iterated." },
  { term: "NLP", pattern: /\b(?:nlp|natural language processing)\b/i, confirm: "Natural-language query handling is adjacent; claim NLP only if work went beyond API integration." },
  { term: "Model evaluation", pattern: /\b(?:model evaluation|evaluation metrics?|benchmark(?:ing|s)?)\b/i, confirm: "Name metrics or benchmarking only when the evaluation process and results can be verified." },
  { term: "AI agents", pattern: /\b(?:ai agents?|agentic|agent workflows?)\b/i, evidence: "Independent agent-assisted internship workflow", guidance: "Tie agentic workflow tooling to scheduled ATS discovery, evidence matching, PDF generation, and application tracking; do not imply autonomous applications." },
  { term: "Workflow automation", pattern: /\b(?:workflow automation|workflow orchestration|automated workflows?|orchestration)\b/i, evidence: "Scheduled, multi-stage internship workflow automation", guidance: "Name the bounded discovery, matching, document-generation, and tracking stages in Internship Signal." },
  { term: "ATS data pipelines", pattern: /\b(?:ats feeds?|applicant tracking systems?|job data pipelines?)\b/i, evidence: "Official ATS-feed ingestion and listing normalisation", guidance: "Connect ATS data pipelines to official employer feeds, deduplication, and role tracking." },
  { term: "RAG", pattern: /\b(?:rag|retrieval[- ]augmented generation)\b/i, gap: "No retrieval-augmented generation work is evidenced." },
  { term: "Information retrieval", pattern: /\b(?:information retrieval|retrieval systems?|semantic search)\b/i, gap: "No retrieval or search-system implementation is evidenced." },
  { term: "Ranking", pattern: /\b(?:ranking|learning to rank)\b/i, gap: "No search-ranking experience is evidenced." },
  { term: "PyTorch", pattern: /\bpytorch\b/i, gap: "The source resume evidences TensorFlow and Keras, not PyTorch." },
  { term: "Transformers", pattern: /\btransformers?\b/i, gap: "No direct transformer-architecture implementation is evidenced." },
  { term: "Hugging Face", pattern: /\bhugging ?face\b/i, gap: "No Hugging Face tooling is evidenced." },
  { term: "Fine-tuning", pattern: /\b(?:fine[- ]?tuning|sft)\b/i, gap: "LLM API integration does not establish model fine-tuning." },
  { term: "Reinforcement learning", pattern: /\b(?:reinforcement learning|\brl\b|rlhf)\b/i, gap: "No reinforcement-learning work is evidenced." },
  { term: "Distributed training", pattern: /\b(?:distributed training|multi[- ]gpu)\b/i, gap: "No distributed model-training experience is evidenced." },
  { term: "MLOps", pattern: /\b(?:mlops|model deployment|model monitoring)\b/i, gap: "No MLOps platform or model-monitoring evidence appears in the source resume." },
  { term: "Docker", pattern: /\bdocker\b/i, gap: "Docker is not evidenced in the source resume." },
  { term: "Kubernetes", pattern: /\bkubernetes\b/i, gap: "Kubernetes is not evidenced in the source resume." },
  { term: "GCP", pattern: /\b(?:gcp|google cloud)\b/i, gap: "GCP is not evidenced; AWS and OCI certifications are not substitutes." },
  { term: "BigQuery", pattern: /\bbigquery\b/i, gap: "BigQuery is not evidenced in the source resume." },
  { term: "Terraform", pattern: /\bterraform\b/i, gap: "Terraform is not evidenced in the source resume." },
  { term: "Forecasting", pattern: /\bforecast(?:ing|s)?\b/i, gap: "Trend analysis does not establish forecasting experience." },
  { term: "C++", pattern: /\bc\+\+(?!\w)/i, gap: "The source resume lists Python, Java, JavaScript, and SQL rather than C++." },
];

function unique<T>(items: T[]) {
  return [...new Set(items)];
}

function safeDate(value?: string | null) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return "Recently";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function normalizeEligibility(value?: string | null): Eligibility {
  return value === "likely" || value === "conflict" || value === "ineligible" ? value : "check";
}

function sourceName(provider?: string | null): Job["source"] {
  if (/greenhouse/i.test(provider ?? "")) return "Greenhouse";
  if (/ashby/i.test(provider ?? "")) return "Ashby";
  if (/lever/i.test(provider ?? "")) return "Lever";
  return "Company careers";
}

function extractDuration(description: string) {
  const hours = description.match(/\b(?:[1-9]|[12]\d|3[0-5])\s*(?:hours?|hrs?)\s*(?:per|a|\/)\s*week\b/i)?.[0];
  const workPattern = hours ?? (/\bpart[- ]time\b/i.test(description) ? "Part-time" : "");
  const term = description.match(/\b(?:minimum\s+)?\d+(?:\s*[-–]\s*\d+)?\s*(?:weeks?|months?)\b/i)?.[0];
  return [workPattern, term].filter(Boolean).join(" / ") || "See listing";
}

function extractTiming(description: string) {
  const season = description.match(/\b(?:spring|summer|autumn|fall|winter)\s+20\d{2}\b/i);
  if (season) return season[0];
  const month = description.match(/\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+20\d{2}\b/i);
  return month?.[0] ?? "Open now";
}

function sponsorshipSignal(description: string) {
  if (/\b(?:no|without|not (?:offer(?:ing)?|available)|unable to (?:offer|provide)).{0,35}(?:visa )?sponsorship\b/i.test(description)
    || /\b(?:cannot|can't|do not|does not|not able to)\s+(?:offer|provide|support)?\s*(?:visa )?sponsor(?:ship|ing)?\b/i.test(description)
    || /\b(?:visa )?sponsorship\s+(?:is\s+)?(?:not|unavailable)\b/i.test(description)) return "No visa sponsorship";
  if (/\b(?:must|need to) (?:already )?(?:have|hold).{0,45}(?:right|authori[sz]ation) to work (?:in )?(?:the )?(?:uk|united kingdom)\b/i.test(description)) return "UK work rights required";
  if (/\bvisa sponsorship (?:is )?(?:available|offered|provided)\b/i.test(description)) return "Visa sponsorship available";
  return "Sponsorship not stated";
}

function modeSignal(location: string, workplace: string) {
  const text = `${location} ${workplace}`;
  if (/hybrid/i.test(text)) return "Hybrid";
  if (/remote/i.test(text)) return "Remote";
  if (/on[- ]?site|office/i.test(text)) return "On-site";
  return workplace || "See listing";
}

function projectFor(description: string) {
  const project = (name: string) =>
    candidate.projects.find((item) => item.name === name)?.name ?? candidate.projects[0].name;
  if (/computer vision|image|visual|classification/i.test(description)) return project("Visual Event Classifier");
  if (/generative|gan|image generation/i.test(description)) return project("Conditional Image Synthesis");
  return project("Network Intrusion Classification");
}

function factualSummary(matched: TermRule[]) {
  const terms = new Set(matched.map((item) => item.term));
  if (terms.has("AI agents") || terms.has("Workflow automation") || terms.has("TypeScript")) {
    return "Incoming MSc Artificial Intelligence candidate with enterprise software experience, production LLM API integration, and independent agentic workflow tooling for job discovery, evidence matching, tailored PDF generation, and application tracking.";
  }
  if (terms.has("Research") || terms.has("TensorFlow") || terms.has("Computer vision")) {
    return "Incoming MSc Artificial Intelligence candidate with enterprise software experience, applied-ML projects, and an example publication.";
  }
  if (terms.has("LLM APIs") || terms.has("Spring AI")) {
    return "Incoming MSc Artificial Intelligence candidate with enterprise software experience, including LLM API integration for a customer-facing workflow using Spring AI and Spring Boot.";
  }
  return "Incoming MSc Artificial Intelligence candidate with enterprise software delivery and hands-on Python, data-analysis, and applied-ML project experience.";
}

function summaryFromDescription(description: string, keywords: string[]) {
  if (keywords.length) return `The listing focuses on ${keywords.slice(0, 5).join(", ")}.`;
  const sentence = description.split(/(?<=[.!?])\s+/)[0]?.trim();
  return sentence ? `${sentence.slice(0, 220)}${sentence.length > 220 ? "..." : ""}` : "Review the official description for responsibilities and requirements.";
}

export function adaptLiveJob(row: LiveJobRow): Job {
  const description = row.description?.replace(/\s+/g, " ").trim() ?? "";
  const visibleText = `${row.title} ${description}`;
  const matched = termRules.filter((rule) => rule.pattern.test(visibleText));
  const titleKeywords = [
    /machine learning|\bml\b/i.test(row.title) ? "Machine learning" : "",
    /artificial intelligence|\bai\b/i.test(row.title) ? "Artificial intelligence" : "",
    /software engineer/i.test(row.title) ? "Software engineering" : "",
    /research/i.test(row.title) ? "Research" : "",
    /data scien/i.test(row.title) ? "Data science" : "",
  ].filter(Boolean);
  const keywords = unique([...matched.map((item) => item.term), ...titleKeywords]).slice(0, 8);
  const supported = matched.filter((item) => item.evidence);
  const strengths = unique(supported.map((item) => item.evidence!)).slice(0, 4);
  if (!strengths.length) strengths.push("Enterprise software delivery", "Incoming MSc Artificial Intelligence profile");

  const naturalAdds: KeywordAdvice[] = supported.slice(0, 4).map((item) => ({ term: item.term, guidance: item.guidance! }));
  const confirmFirst: KeywordAdvice[] = matched.filter((item) => item.confirm).slice(0, 4).map((item) => ({ term: item.term, guidance: item.confirm! }));
  const realGaps: KeywordAdvice[] = matched.filter((item) => item.gap).slice(0, 5).map((item) => ({ term: item.term, guidance: item.gap! }));
  const derivedScore = Math.min(92, 52 + supported.length * 5 - realGaps.length * 2);
  const score = Math.max(35, Math.min(96, row.provider === "Manual" ? derivedScore : row.matchScore ?? derivedScore));
  const styleTerms = keywords.slice(0, 4);

  return {
    id: row.id,
    company: row.company,
    title: row.title,
    location: row.location?.trim() || "Location in listing",
    mode: modeSignal(row.location ?? "", row.workplace ?? ""),
    duration: extractDuration(description),
    timing: extractTiming(description),
    url: row.applyUrl,
    source: sourceName(row.provider),
    verifiedAt: safeDate(row.lastSeenAt ?? row.publishedAt),
    score,
    eligibility: normalizeEligibility(row.eligibility),
    eligibilityNote: row.eligibilityNote?.trim() || "Confirm dates, study commitments, and UK work authorisation on the employer page.",
    sponsorship: sponsorshipSignal(description),
    summary: summaryFromDescription(description, keywords),
    keywords,
    strengths,
    naturalAdds,
    confirmFirst,
    realGaps,
    companyStyle: styleTerms.length
      ? `The visible description emphasises ${styleTerms.join(", ")}. Mirror those terms only where the resume evidence supports them, and keep claims tied to a named project or role.`
      : "Use the employer's exact role language only where it maps to verified experience, projects, publications, or certifications.",
    tailoredSummary: factualSummary(matched),
    tailoredBullets: [
      ...candidate.experience[0].bullets,
      ...candidate.experience[1].bullets,
      candidate.independentExperience[0].bullets[0],
    ],
    skills: unique(supported.map((item) => item.term)).slice(0, 10),
    selectedProject: projectFor(description),
  };
}

function comparableUrl(value: string) {
  return value.toLowerCase().replace(/\/$/, "").replace(/^https?:\/\/(?:www\.)?/, "");
}

function comparableRole(job: Job) {
  return `${job.company}|${job.title}`.toLowerCase().replace(/[^a-z0-9|]+/g, " ").trim();
}

export function mergeJobs(curated: Job[], liveRows: LiveJobRow[]) {
  const maximumSeedAge = 14 * 24 * 60 * 60 * 1000;
  const now = Date.now();
  const freshSeeds = curated.filter((job) => {
    const verifiedAt = Date.parse(job.verifiedAt);
    return Number.isFinite(verifiedAt) && now - verifiedAt <= maximumSeedAge;
  });
  const currentLive = liveRows.filter((row) => row.status !== "closed").map(adaptLiveJob);
  const closedLive = liveRows.filter((row) => row.status === "closed").map(adaptLiveJob);
  const merged = [...currentLive];
  const seenIds = new Set(currentLive.map((job) => job.id));
  const seenUrls = new Set(currentLive.map((job) => comparableUrl(job.url)));
  const seenRoles = new Set(currentLive.map(comparableRole));
  const closedUrls = new Set(closedLive.map((job) => comparableUrl(job.url)));
  const closedRoles = new Set(closedLive.map(comparableRole));

  for (const live of freshSeeds) {
    const url = comparableUrl(live.url);
    const role = comparableRole(live);
    if (seenIds.has(live.id) || (url && (seenUrls.has(url) || closedUrls.has(url))) || seenRoles.has(role) || closedRoles.has(role)) continue;
    merged.push(live);
    seenIds.add(live.id);
    if (url) seenUrls.add(url);
    seenRoles.add(role);
  }

  return merged.sort((left, right) => right.score - left.score);
}
