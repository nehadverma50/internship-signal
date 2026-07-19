import { candidate } from "@/app/data/candidate";
import type { Job } from "@/app/data/jobs";

export type ResumeSkillGroup = {
  label: string;
  items: string[];
};

type ResumeExperience = {
  company: string;
  role: string;
  location: string;
  dates: string;
  bullets: string[];
};

export type StructuredResumeContent = {
  summary: string;
  skillGroups: ResumeSkillGroup[];
  experience: {
    primary: ResumeExperience;
    internship: ResumeExperience;
    independent: ResumeExperience;
  };
  selectedProject: {
    name: string;
    dates: string;
    description: string;
  };
  additionalProjects: Array<{
    name: string;
    dates: string;
    description: string;
  }>;
  research: string;
  credentials: string;
};

export type RoleTermCoverage = {
  verified: string[];
  notVerified: string[];
  percent: number;
};

const SKILL_GROUPS: ResumeSkillGroup[] = [
  {
    label: "Languages",
    items: [...candidate.skills.programming],
  },
  {
    label: "AI / ML",
    items: [...candidate.skills.ai],
  },
  {
    label: "Data",
    items: [...candidate.skills.data],
  },
  {
    label: "Engineering / Cloud",
    items: [...candidate.skills.backend],
  },
];

function normalise(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9+#.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function includesPhrase(corpus: string, phrase: string) {
  const normalisedPhrase = normalise(phrase);
  return normalisedPhrase.length > 0 && ` ${corpus} `.includes(` ${normalisedPhrase} `);
}

function findSelectedProject(job: Job) {
  return (
    candidate.projects.find((project) => project.name === job.selectedProject) ??
    candidate.projects[0]
  );
}

function orderForRole(items: string[], job: Job) {
  const priorities = job.skills.map(normalise);
  return [...items].sort((left, right) => {
    const leftIndex = priorities.findIndex((term) =>
      normalise(left).includes(term),
    );
    const rightIndex = priorities.findIndex((term) =>
      normalise(right).includes(term),
    );
    const leftRank = leftIndex < 0 ? Number.MAX_SAFE_INTEGER : leftIndex;
    const rightRank = rightIndex < 0 ? Number.MAX_SAFE_INTEGER : rightIndex;
    return leftRank - rightRank;
  });
}

function resumeExperience(
  experience: (typeof candidate.experience)[number] | (typeof candidate.independentExperience)[number],
): ResumeExperience {
  return {
    company: experience.company,
    role: experience.role,
    location: experience.location,
    dates: experience.dates,
    bullets: [...experience.bullets],
  };
}

export function getResumeContent(job: Job): StructuredResumeContent {
  const selected = findSelectedProject(job);
  const additionalProjects = candidate.projects.filter(
    (project) => project.name !== selected.name,
  );
  const publicationCount = candidate.publications.length;

  return {
    summary: job.tailoredSummary,
    skillGroups: SKILL_GROUPS.map((group) => ({
      ...group,
      items: orderForRole(group.items, job),
    })),
    experience: {
      primary: resumeExperience(candidate.experience[0]),
      internship: resumeExperience(candidate.experience[1]),
      independent: resumeExperience(candidate.independentExperience[0]),
    },
    selectedProject: {
      name: selected.name,
      dates: selected.dates,
      description: selected.description,
    },
    additionalProjects: additionalProjects.map((project) => ({
      name: project.name,
      dates: project.dates,
      description: project.description,
    })),
    research: `${publicationCount} example publication${publicationCount === 1 ? "" : "s"} covering applied machine learning and secure systems.`,
    credentials: candidate.certifications.join("; "),
  };
}

const TERM_EVIDENCE_ALIASES: Record<string, string[]> = {
  "llm apis": ["large language model apis", "llm integration"],
  llms: ["large language model apis", "llm integration"],
  "data modelling": ["data preparation", "data ingestion"],
  "model evaluation": ["built and evaluated", "model trade offs", "feature selection experiments"],
  benchmarking: ["compared multiple convolutional architectures", "model trade offs"],
  evaluation: ["built and evaluated", "evaluated generated outputs", "model trade offs"],
  experimentation: ["feature selection experiments", "compared multiple convolutional architectures"],
  "software engineering": ["applications developer", "customer facing workflow features"],
  statistics: ["statistical analysis", "statistical and machine learning analysis"],
  "machine learning": ["machine learning analysis", "scikit learn", "random forest"],
  "ai agents": ["agentic workflow tooling", "agent assisted workflow"],
  "agentic workflows": ["agentic workflow tooling", "agent assisted workflow"],
  "workflow automation": ["agentic workflow tooling", "schedules official ats discovery"],
  "ats data pipelines": ["official ats discovery", "normalises and deduplicates listings"],
};

export function getRoleTermCoverage(job: Job): RoleTermCoverage {
  const content = getResumeContent(job);
  const corpus = normalise(
    [
      content.summary,
      ...content.skillGroups.flatMap((group) => group.items),
      content.experience.primary.role,
      ...content.experience.primary.bullets,
      content.experience.internship.role,
      ...content.experience.internship.bullets,
      content.experience.independent.role,
      ...content.experience.independent.bullets,
      content.selectedProject.name,
      content.selectedProject.description,
      ...content.additionalProjects.flatMap((project) => [project.name, project.description]),
      content.research,
      content.credentials,
    ].join(" "),
  );

  const verified = job.keywords.filter((term) => {
    const normalisedTerm = normalise(term);
    if (includesPhrase(corpus, normalisedTerm)) return true;
    return (TERM_EVIDENCE_ALIASES[normalisedTerm] ?? []).some((alias) =>
      includesPhrase(corpus, alias),
    );
  });
  const verifiedSet = new Set(verified);
  const notVerified = job.keywords.filter((term) => !verifiedSet.has(term));

  return {
    verified,
    notVerified,
    percent: job.keywords.length
      ? Math.round((verified.length / job.keywords.length) * 100)
      : 0,
  };
}
