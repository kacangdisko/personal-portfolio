import type { Project } from "@/lib/types";

export const projects: Project[] = [
  {
    slug: "style-transfer",
    title: "Boomer to Gen Alpha Style Transfer",
    tagline:
      "A 24,885-pair parallel corpus and five fine-tuned seq2seq models for generational style transfer.",
    role: "Project Lead, Dataset Generation, Experimentation",
    team: "Team of 3",
    period: "2026",
    stack: [
      "Python",
      "PyTorch",
      "Transformers",
      "T5 / FLAN-T5 / BART",
      "Gemini API",
      "Hugging Face Spaces",
    ],
    image: "/images/projects/style-transfer.jpg",
    imageAlt:
      "The Boomer to Gen Alpha style transfer demo, showing an input sentence and its rewritten output.",
    body: "Generational slang drifts fast enough that a model trained on general English rewrites it into something nobody says. I led a 3-person team to engineer an LLM synthetic data pipeline (Gemini API) with automated filtering and validation, building a 24,885-pair parallel English corpus, then fine-tuned and benchmarked five T5, FLAN-T5, and BART models under one fixed training configuration.",
    highlights: [
      "bart-base led held-out tests: 19.20 BLEU, 41.67 chrF, 0.446 ROUGE-L",
      "Scored 3.17 / 4 on fluency across 10 human raters",
      "Winning model deployed on Hugging Face Spaces",
      "Led dataset generation and ran the fine-tuning experiments",
    ],
    metrics: [
      { value: "24,885 pairs", label: "Parallel corpus" },
      { value: "19.20 BLEU", label: "bart-base (41.67 chrF)" },
      { value: "3.17 / 4", label: "Human fluency rating" },
    ],
    githubRepo: "kacangdisko/styletransfer-nlp",
    links: [{ label: "Repository", href: "https://github.com/kacangdisko/styletransfer-nlp" }],
  },

  {
    slug: "bansos",
    title: "BanSos: Flood Risk and Community Reporting Platform",
    tagline: "Flood risk scoring and community reporting for Jakarta neighbourhoods.",
    role: "Project Leader, Ideator, Risk Model",
    team: "Team of 4",
    period: "2026",
    stack: [
      "Python",
      "pandas",
      "GeoPandas",
      "Shapely",
      "FastAPI",
      "React",
      "TypeScript",
      "Supabase",
      "Docker",
      "GitHub Actions",
    ],
    image: "/images/projects/bansos.jpg",
    imageAlt: "The BanSos map view, showing per-location flood risk scores.",
    body: "Flood warnings in Jakarta arrive as city-wide advisories, which is useless if you need to know whether your street floods. BanSos combines rainfall forecasts, water level readings, and administrative boundaries into a coordinate-level risk score, and lets residents file reports that feed back into the picture.",
    highlights: [
      "Designed the coordinate-based risk scoring logic joining forecast, sensor, and boundary data",
      "Led product direction across five Agile sprints",
      "Coordinated a FastAPI backend, React + TypeScript frontend, and Supabase data layer",
      "Shipped with Docker and GitHub Actions CI/CD",
    ],
    metrics: [
      { value: "Coordinate-level", label: "Flood risk scoring" },
      { value: "5 Agile sprints", label: "Product leadership" },
    ],
    githubRepo: "BansosSoftwareEngineering/BanSos",
    links: [
      { label: "Repository", href: "https://github.com/BansosSoftwareEngineering/BanSos" },
    ],
  },

  {
    slug: "burnoutcheck",
    title: "BurnoutCheck: Developer Burnout Prediction",
    tagline: "A web tool predicting developer burnout risk from daily work and lifestyle inputs.",
    role: "Experimentation, UI Design, Report Writing",
    team: "Team of 4",
    period: "2026",
    stack: ["Python", "scikit-learn", "React", "Tailwind CSS"],
    image: "/images/projects/burnoutcheck.jpg",
    imageAlt: "The BurnoutCheck input form and its risk result state.",
    body: "Built a web tool predicting developer burnout risk from daily work and lifestyle inputs. We trained and compared classical machine learning models to build a soft-voting ensemble, paired with a React and Tailwind CSS interface featuring dynamic UI states.",
    highlights: [
      "Soft-voting ensemble of five classical models: 80.8% accuracy, 0.804 macro F1",
      "About 3 points above the strongest individual model",
      "Ran model experimentation and designed the React + Tailwind interface with dynamic UI states",
      "Authored the final project report",
    ],
    metrics: [
      { value: "80.8% accuracy", label: "5-model soft-voting ensemble" },
      { value: "0.804 macro F1", label: "+3 pts over best single model" },
    ],
    githubRepo: "kacangdisko/Burnout_prediction",
    links: [{ label: "Repository", href: "https://github.com/kacangdisko/Burnout_prediction" }],
  },
];
