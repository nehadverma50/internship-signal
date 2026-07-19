export type Eligibility = "likely" | "check" | "conflict" | "ineligible";

export type KeywordAdvice = {
  term: string;
  guidance: string;
};

export type Job = {
  id: string;
  company: string;
  title: string;
  location: string;
  mode: string;
  duration: string;
  timing: string;
  url: string;
  source: "Greenhouse" | "Ashby" | "Lever" | "Company careers";
  verifiedAt: string;
  score: number;
  eligibility: Eligibility;
  eligibilityNote: string;
  sponsorship: string;
  summary: string;
  keywords: string[];
  strengths: string[];
  naturalAdds: KeywordAdvice[];
  confirmFirst: KeywordAdvice[];
  realGaps: KeywordAdvice[];
  companyStyle: string;
  tailoredSummary: string;
  tailoredBullets: string[];
  skills: string[];
  selectedProject: string;
};

export const jobs: Job[] = [
  {
    id: "demo-ml-engineering-intern",
    company: "Example AI Labs",
    title: "Machine Learning Engineering Intern",
    location: "London, UK",
    mode: "Hybrid",
    duration: "12 weeks",
    timing: "Summer 2027",
    url: "https://example.com/jobs/ml-engineering-intern",
    source: "Company careers",
    verifiedAt: "Demo data",
    score: 91,
    eligibility: "likely",
    eligibilityNote: "Synthetic demo role with a study-compatible summer window.",
    sponsorship: "Demo data",
    summary: "Build and evaluate applied machine-learning features with Python and production engineering practices.",
    keywords: ["Python", "Machine learning", "Model evaluation", "SQL", "Software engineering"],
    strengths: ["Python ML projects", "Enterprise software delivery", "SQL", "Model comparisons"],
    naturalAdds: [
      { term: "Model evaluation", guidance: "Connect evaluation language to the verified classification experiments." },
      { term: "Production engineering", guidance: "Lead with customer-facing delivery and architecture contribution." },
    ],
    confirmFirst: [
      { term: "MLOps", guidance: "Add only after a deployment or model-monitoring workflow is verified." },
    ],
    realGaps: [
      { term: "PyTorch", guidance: "The demo profile currently evidences TensorFlow and Keras instead." },
    ],
    companyStyle: "Use concise technical evidence, name implementation choices, and avoid unsupported scale claims.",
    tailoredSummary: "Incoming MSc Artificial Intelligence candidate with enterprise engineering, Python ML projects, SQL, and model-comparison experience.",
    tailoredBullets: [
      "Integrated LLM APIs into a customer-facing workflow using Spring AI and Spring Boot.",
      "Built and evaluated classification, computer-vision, and generative-model projects using Python.",
    ],
    skills: ["Python", "SQL", "scikit-learn", "TensorFlow", "Keras", "Software engineering"],
    selectedProject: "Network Intrusion Classification",
  },
  {
    id: "demo-data-science-intern",
    company: "Example Analytics",
    title: "Data Science Intern",
    location: "UK / Remote",
    mode: "Remote",
    duration: "10 weeks",
    timing: "Open now",
    url: "https://example.com/jobs/data-science-intern",
    source: "Company careers",
    verifiedAt: "Demo data",
    score: 86,
    eligibility: "check",
    eligibilityNote: "Synthetic demo role; confirm exact weekly hours and work authorisation.",
    sponsorship: "Not stated",
    summary: "Prepare data, build statistical models, and communicate findings to product stakeholders.",
    keywords: ["Python", "pandas", "Statistics", "Data cleaning", "Stakeholders"],
    strengths: ["Data preparation", "Statistical analysis", "Python", "Visual reporting"],
    naturalAdds: [
      { term: "Problem framing", guidance: "Show how operational questions became analytical specifications." },
    ],
    confirmFirst: [
      { term: "Causal inference", guidance: "Do not claim causal analysis without a verified experiment." },
    ],
    realGaps: [
      { term: "Causal inference", guidance: "The demo profile covers predictive and descriptive analysis instead." },
    ],
    companyStyle: "Lead with data quality, modelling choices, and clear communication of results.",
    tailoredSummary: "Incoming MSc Artificial Intelligence candidate with Python data preparation, statistical analysis, and stakeholder communication experience.",
    tailoredBullets: [
      "Ingested, cleaned, and standardised operational data using Python and spreadsheets.",
      "Applied statistical and machine-learning analysis and presented findings through visualisations and reports.",
    ],
    skills: ["Python", "pandas", "NumPy", "Statistical analysis", "Data cleaning"],
    selectedProject: "Network Intrusion Classification",
  },
  {
    id: "demo-agentic-software-intern",
    company: "Example Workflow Systems",
    title: "Agentic Software Engineering Intern",
    location: "London, UK",
    mode: "On-site",
    duration: "3 months",
    timing: "Open now",
    url: "https://example.com/jobs/agentic-software-intern",
    source: "Company careers",
    verifiedAt: "Demo data",
    score: 82,
    eligibility: "check",
    eligibilityNote: "Synthetic demo role; confirm dates and timetable compatibility.",
    sponsorship: "Not stated",
    summary: "Prototype agent-assisted workflows and integrate AI capabilities into production software.",
    keywords: ["AI agents", "TypeScript", "Workflow automation", "LLM APIs", "Evaluation"],
    strengths: ["Agentic workflow tooling", "TypeScript", "LLM integration", "Enterprise engineering"],
    naturalAdds: [
      { term: "Agentic workflows", guidance: "Name the bounded discovery, matching, document, and tracking stages." },
    ],
    confirmFirst: [
      { term: "Evaluation harness", guidance: "Add only when a repeatable quality process is verified." },
    ],
    realGaps: [
      { term: "Fine-tuning", guidance: "LLM API integration does not establish model fine-tuning." },
    ],
    companyStyle: "Use implementation detail and bounded claims; distinguish workflow automation from autonomous action.",
    tailoredSummary: "Applied AI engineer with enterprise software delivery, LLM integration, TypeScript, and independent agentic workflow tooling.",
    tailoredBullets: [
      "Built an agent-assisted workflow for scheduled discovery, evidence matching, PDF generation, and application tracking.",
      "Integrated LLM APIs into a customer-facing workflow using Spring AI and Spring Boot.",
    ],
    skills: ["TypeScript", "Python", "Workflow automation", "LLM integration", "Spring AI"],
    selectedProject: "Conditional Image Synthesis",
  },
];

export const sourceRegistry = [
  { provider: "Ashby", boards: ["configured-board"] },
  { provider: "Greenhouse", boards: ["configured-board"] },
] as const;
