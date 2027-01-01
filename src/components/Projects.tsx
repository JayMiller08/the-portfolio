import { ProjectCard } from "./ProjectCard";

export const Projects = () => {
  const featuredProjects = [
    {
      title: "WhatsApp AI Lead & Booking Assistant",
      description:
        "South African service SMEs lose high-value leads whenever WhatsApp enquiries go unanswered after 17:00 or on weekends. I built a multi-tenant WhatsApp AI receptionist for local clinics, solar installers, and property agencies using TypeScript, Node.js, Supabase Postgres (RLS), Google Gemini Interactions API, Meta WhatsApp Cloud API, and Cal.com so businesses qualify leads, quote approved ZAR ranges, and confirm SAST bookings 24/7.",
      technologies: ["TypeScript", "Node.js", "Gemini API", "Supabase RLS", "WhatsApp Cloud API", "Cal.com"],
      features: [
        "Multi-tenant Postgres schema with Row-Level Security and webhook idempotency",
        "Structured Gemini tool calling for SAST slot checks, bookings, and human escalation",
        "Built-in POPIA STOP opt-out enforcement and X-Hub-Signature-256 verification",
        "Split-screen browser simulator for live 60-second client demos",
      ],
    },
    {
      title: "2027 R300k Net Command Center",
      description:
        "Solo builders and creators often confuse gross revenue with net profit and drift across side projects without outbound accountability. I built a cloud-synced financial and execution web app for my 2027 R300,000 net target using Vite, Express, Firebase Auth (Google Sign-In), Firestore Enterprise, and Google Cloud Run, combining live SARS 2026/27 individual tax math with weekly outbound guardrails and a dual-engine CRM.",
      technologies: ["Vite", "Express", "Firebase Auth", "Firestore", "Google Cloud Run"],
      liveUrl: "https://jay-2027-tracker-anpetq3yvq-nw.a.run.app",
      features: [
        "Real-time SARS 2026/27 tax bracket engine (gross to exact net take-home)",
        "Weekly outbound scoreboard (50 UGC pitches, 15 SME audits, cross-posted videos)",
        "Per-user Firestore Security Rules audited for strict owner isolation",
        "Cross-device sync across phone and desktop with JSON backup export/import",
      ],
    },
    {
      title: "StudentOS",
      description:
        "University students lose hours every week deciding what to work on next while assignments, deadlines, and habits stay scattered across disconnected apps. I built StudentOS as a mobile-first academic command center using React 19, TypeScript, Vite, Supabase (Postgres, Auth, and Edge Functions), and Google Gemini to score every task against urgency and weight and surface the single highest-priority action.",
      technologies: ["React", "TypeScript", "Supabase", "Tailwind CSS", "Gemini AI", "PWA"],
      githubUrl: "https://github.com/JayMiller08/studentos",
      liveUrl: "https://studentos-theta.vercel.app",
      features: [
        "Priority engine scoring every task 0–100 to surface the next action",
        "AI coach and Smart Plan scheduler grounded in real deadlines",
        "Reload-proof Pomodoro focus center with deep-work mode",
        "Offline-capable PWA with subscriptions and plan gating",
      ],
    },
    {
      title: "Java From Zero — Interactive Course",
      description:
        "First-year South African CS students frequently stall between reading an exam prompt and writing working Java code. I built a self-paced interactive Java course hosted directly on this site using React, TypeScript, Supabase, and Paystack, pairing bite-sized lessons with practical South African capstone projects and automated progress tracking.",
      technologies: ["React", "TypeScript", "Java", "Supabase", "Paystack"],
      liveUrl: "https://www.jaymthethwa.co.za/java",
      features: [
        "Self-paced curriculum with free Module 1 preview (Kota Shop Receipt project)",
        "Interactive code traces, quizzes, and real IDE project milestones",
        "Integrated Paystack ZAR checkout and per-student unlock state",
      ],
    },
    {
      // No repository, stack or feature list here on purpose: my involvement is
      // organisational, and listing any of those would imply I wrote the code.
      title: "AmanziGuard — Iqembulamanzi NPC",
      description:
        "A web-based civic reporting system enabling eMalahleni residents to report sewer spills and water-infrastructure damage directly to their local municipality, track repair crew dispatch, and follow progress via an incident reference number.",
      role: "Deputy Chairperson, Iqembulamanzi NPC (August 2025 – present). Associated with Tshwane University of Technology.",
    },
  ];

  return (
    <section id="projects" className="py-24">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl md:text-5xl font-black mb-4 text-center text-neutral-950 tracking-tight">
            Shipped Systems &amp; Projects
          </h2>
          <p className="text-center text-neutral-600 mb-12 text-lg font-medium max-w-2xl mx-auto">
            Production AI automations, cloud-synced web apps, and community platforms built for real users.
          </p>

          <div className="grid lg:grid-cols-2 gap-8 items-stretch mb-12">
            {featuredProjects.map((project, index) => (
              <ProjectCard key={project.title} {...project} index={index} />
            ))}
          </div>

          <div className="text-center">
            <a
              href="https://github.com/JayMiller08?tab=repositories"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center text-neutral-900 hover:text-neutral-600 font-semibold text-base group transition-colors"
            >
              View all repositories on GitHub
              <span aria-hidden="true" className="ml-2 group-hover:translate-x-1 transition-transform">
                →
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
