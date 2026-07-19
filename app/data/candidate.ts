export type EvidenceFact = {
  id: string;
  label: string;
  evidence: string;
};

export const candidate = {
  name: "Demo Candidate",
  email: "candidate@example.com",
  phone: "+44 20 0000 0000",
  linkedin: "linkedin.com/in/demo-candidate",
  headline: "Incoming MSc Artificial Intelligence candidate",
  summary:
    "Applied AI engineer with enterprise software experience, production LLM integration, independent agentic workflow tooling, and hands-on machine-learning projects.",
  education: [
    {
      school: "Example University",
      degree: "MSc Artificial Intelligence",
      dates: "Sep 2026 - Sep 2027",
    },
    {
      school: "Example Institute of Technology",
      degree: "BSc Computer Science, First Class",
      dates: "Sep 2019 - Jun 2023",
    },
  ],
  skills: {
    programming: ["Python", "Java", "TypeScript", "JavaScript", "SQL"],
    ai: [
      "LLM integration",
      "Generative AI",
      "TensorFlow",
      "Keras",
      "scikit-learn",
      "Deep learning",
      "Computer vision",
      "Classification",
      "Random Forest",
      "Feature selection",
      "Agent-assisted workflows",
      "Workflow automation",
    ],
    data: [
      "pandas",
      "NumPy",
      "OpenCV",
      "Matplotlib",
      "Data ingestion",
      "Data cleaning",
      "Statistical analysis",
    ],
    backend: [
      "Next.js",
      "Spring AI",
      "Spring Boot",
      "Microservices",
      "Cloud infrastructure",
    ],
  },
  experience: [
    {
      company: "Northstar Systems",
      role: "Applications Developer",
      location: "London, UK",
      dates: "Jul 2023 - Present",
      bullets: [
        "Develop customer-facing workflow features using Java, SQL, and JavaScript.",
        "Integrated large language model APIs with Spring AI and Spring Boot to support natural-language workflow queries.",
        "Contributed to a monolith-to-microservices architecture migration and resolved product defects across existing business logic.",
      ],
    },
    {
      company: "Transit Analytics",
      role: "Data Analyst Intern",
      location: "Remote",
      dates: "Jun 2022 - Jul 2022",
      bullets: [
        "Ingested, cleaned, and standardised operational data using Python and spreadsheets.",
        "Applied statistical and machine-learning analysis and presented findings through visualisations and reports.",
      ],
    },
  ],
  independentExperience: [
    {
      company: "Internship Signal",
      role: "Independent Developer, Agentic Workflow Tooling",
      location: "Independent Project",
      dates: "2026 - Present",
      bullets: [
        "Built an agent-assisted workflow that schedules official ATS discovery, normalises and deduplicates listings, matches descriptions against verified evidence, generates searchable one-page PDFs, and tracks application stages.",
      ],
      skills: ["TypeScript", "Python", "SQL", "Workflow automation", "PDF generation"],
    },
  ],
  projects: [
    {
      name: "Network Intrusion Classification",
      dates: "2023",
      description:
        "Built and evaluated a Random Forest intrusion classifier with feature-selection experiments on a public benchmark dataset.",
      skills: ["Python", "pandas", "Random Forest"],
    },
    {
      name: "Visual Event Classifier",
      dates: "2022",
      description:
        "Compared multiple convolutional architectures for binary image classification and documented model trade-offs.",
      skills: ["Python", "OpenCV", "scikit-learn", "Deep learning"],
    },
    {
      name: "Conditional Image Synthesis",
      dates: "2021",
      description:
        "Trained a conditional generative model on a public image dataset and evaluated generated outputs qualitatively.",
      skills: ["Python", "TensorFlow", "Keras"],
    },
  ],
  publications: [
    {
      title: "Applied Machine Learning for Secure Systems",
      venue: "Example Research Symposium, 2025",
      url: "https://example.com/research",
    },
  ],
  certifications: ["Cloud AI Fundamentals", "Cloud Practitioner"],
} as const;

export const evidenceFacts: EvidenceFact[] = [
  {
    id: "enterprise-llm",
    label: "Enterprise LLM integration",
    evidence: "Connected LLM APIs to a customer-facing workflow using Spring AI and Spring Boot.",
  },
  {
    id: "data-foundations",
    label: "Data pipeline foundations",
    evidence: "Ingested, cleaned, and standardised operational data using Python.",
  },
  {
    id: "applied-ml",
    label: "Applied ML projects",
    evidence: "Built classification, computer-vision, and generative-model projects.",
  },
  {
    id: "agentic-workflow",
    label: "Agentic workflow tooling",
    evidence: "Built a scheduled discovery, evidence-matching, PDF-generation, and application-tracking workflow.",
  },
];

export const confirmationQueue = [
  "Replace the synthetic candidate fixture with your own verified evidence.",
  "Add work-authorisation wording only after status is known.",
  "Add tools, metrics, and outcomes only with direct evidence.",
];
