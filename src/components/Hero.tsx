import { motion } from "framer-motion";
import { Github, Code2, Sparkles, ArrowRight, CalendarDays, Braces, Play, Download, Clapperboard } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "./ui/button";
import { StatRow } from "./StatRow";
import { ReachStats } from "./ReachStats";
import { useGitHubStats } from "@/hooks/useGitHubStats";

export type HeroVariant = "landing" | "dev" | "creator";

interface HeroCopy {
  badge: string;
  tagline: string;
  intro: string;
}

/**
 * One hero, three emphases aligned to 2027 positioning:
 * - Developer-led UGC & short-form ads for AI/SaaS brands
 * - Practical AI automation & full-stack systems for businesses
 * - Creator proof (1.7M+ organic views, Zaio 12-month contract, Chatbox AI collab)
 */
const COPY: Record<HeroVariant, HeroCopy> = {
  landing: {
    badge: "AI Builder & Tech UGC Creator • South Africa",
    tagline: "AI automation builder & developer-led UGC creator",
    intro:
      "Final-year Computer Science student at Tshwane University of Technology. I create high-converting short-form UGC ads for AI & SaaS brands (1.7M+ organic tech views) and build WhatsApp AI lead & booking systems for South African businesses.",
  },
  dev: {
    badge: "AI Automation & Full-Stack Systems",
    tagline: "Full-stack & AI systems developer",
    intro:
      "I ship multi-tenant AI automations and production web applications with TypeScript, React, Node.js, Supabase, Google Gemini, Firebase, and Meta WhatsApp Cloud API—focused on measurable ROI over demos.",
  },
  creator: {
    badge: "1.7M+ Organic Tech Views • AI & SaaS UGC",
    tagline: "Developer-led tech & UGC creator",
    intro:
      "I write, shoot, and edit native short-form tech video across TikTok, Instagram Reels, and YouTube Shorts—backed by a 12-month commercial contract with Zaio (Nov 2025 – Oct 2026) and paid AI brand collaborations.",
  },
};

const scrollTo = (id: string) =>
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

export const Hero = ({ variant = "landing" }: { variant?: HeroVariant }) => {
  const { stats } = useGitHubStats();
  const copy = COPY[variant];

  // Stars, followers and following are deliberately not surfaced: they are small
  // numbers that read as achievements when displayed this prominently.
  const githubItems = [
    { icon: Github, value: String(stats.publicRepos), label: "Total repositories" },
    { icon: Braces, value: stats.topLanguage, label: "Top language", variant: "text" as const },
    { icon: CalendarDays, value: String(stats.memberSince), label: "On GitHub since" },
  ];

  const showGitHub = variant === "landing" || variant === "dev";
  const showReach = variant === "landing" || variant === "creator";

  return (
    <section className="relative overflow-visible bg-white pt-2 pb-16">
      <div className="container relative z-10 mx-auto px-4 bg-transparent pt-0 mt-0">
        <div className="max-w-6xl mx-auto relative bg-transparent pt-0 mt-0">
          <div className="hidden sm:block absolute top-0 right-0 z-20">
            <Link
              to="/ugc"
              className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-neutral-950 border border-neutral-900 text-xs text-white font-semibold hover:bg-neutral-800 motion-safe:hover:scale-105 hover:shadow-md transition-all duration-300 ease-in-out group shadow-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neutral-900 focus-visible:ring-offset-2"
            >
              <span>UGC Packages (USD)</span>
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-neutral-900 shadow-sm motion-safe:group-hover:translate-x-1 transition-transform duration-300">
                <ArrowRight aria-hidden="true" className="h-3 w-3" />
              </span>
            </Link>
          </div>

          <div className="flex flex-col lg:grid lg:grid-cols-2 lg:gap-8 items-center pt-4 mt-0 bg-transparent">
            <div className="lg:col-span-1 flex flex-col text-left pt-0 mt-0 bg-transparent relative z-10 w-full">
              <motion.div
                initial={{ opacity: 0, y: 35 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
              >
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-neutral-100 border border-neutral-200 mb-6 w-fit mx-auto lg:mx-0">
                  {variant === "dev" ? (
                    <Code2 aria-hidden="true" className="h-4 w-4 text-neutral-800" />
                  ) : (
                    <Sparkles aria-hidden="true" className="h-4 w-4 text-neutral-800" />
                  )}
                  <span className="text-sm font-semibold text-neutral-800">{copy.badge}</span>
                </div>

                <h1 className="text-5xl md:text-6xl lg:text-7xl lg:whitespace-nowrap font-black mb-6 text-neutral-950 tracking-tight leading-none select-none text-center lg:text-left">
                  <span className="inline-block">
                    {"Jay".split("").map((letter, index) => (
                      <span key={"jay-" + index} className="pulsate-hover">
                        {letter}
                      </span>
                    ))}
                  </span>
                  {"\u00A0"}
                  <span className="inline-block">
                    {"Mthethwa".split("").map((letter, index) => (
                      <span key={"mth-" + index} className="pulsate-hover">
                        {letter}
                      </span>
                    ))}
                  </span>
                </h1>

                <p className="text-xl md:text-2xl text-neutral-800 mb-4 font-semibold text-center lg:text-left">
                  {copy.tagline}
                </p>

                <p className="text-base md:text-lg text-neutral-600 mb-8 max-w-xl text-center lg:text-left mx-auto lg:mx-0">
                  {copy.intro}
                </p>

                <div className="flex flex-wrap gap-3 items-center justify-center lg:justify-start mb-8 bg-transparent">
                  {variant === "landing" && (
                    <>
                      <Button variant="hero" size="lg" asChild>
                        <Link to="/ugc">
                          <Clapperboard aria-hidden="true" className="mr-2 h-5 w-5" />
                          UGC &amp; Packages
                        </Link>
                      </Button>
                      <Button variant="outline" size="lg" asChild>
                        <Link to="/dev">
                          <Code2 aria-hidden="true" className="mr-2 h-5 w-5" />
                          AI &amp; Dev Projects
                        </Link>
                      </Button>
                      <Button variant="outline" size="lg" asChild>
                        <a href="https://github.com/JayMiller08" target="_blank" rel="noopener noreferrer">
                          <Github aria-hidden="true" className="mr-2 h-5 w-5" />
                          GitHub
                        </a>
                      </Button>
                    </>
                  )}

                  {variant === "dev" && (
                    <>
                      <Button variant="hero" size="lg" onClick={() => scrollTo("projects")}>
                        View Projects
                      </Button>
                      <Button variant="outline" size="lg" asChild>
                        <a href="https://github.com/JayMiller08" target="_blank" rel="noopener noreferrer">
                          <Github aria-hidden="true" className="mr-2 h-5 w-5" />
                          GitHub
                        </a>
                      </Button>
                      <Button variant="outline" size="lg" asChild>
                        <Link to="/pay?track=automation">
                          Book WhatsApp AI Pilot
                        </Link>
                      </Button>
                    </>
                  )}

                  {variant === "creator" && (
                    <>
                      <Button variant="hero" size="lg" asChild>
                        <Link to="/ugc">
                          <Clapperboard aria-hidden="true" className="mr-2 h-5 w-5" />
                          See UGC Packages
                        </Link>
                      </Button>
                      <Button variant="outline" size="lg" onClick={() => scrollTo("media")}>
                        <Play aria-hidden="true" className="mr-2 h-5 w-5" />
                        Watch Flagship Videos
                      </Button>
                      <Button variant="outline" size="lg" asChild>
                        <a
                          href="/Kwandumusa-Mthethwa-CV-Content-Creator.pdf"
                          download="Kwandumusa-Mthethwa-CV-Content-Creator.pdf"
                        >
                          <Download aria-hidden="true" className="mr-2 h-5 w-5" />
                          Download CV
                        </a>
                      </Button>
                    </>
                  )}
                </div>

                <div className="space-y-6 w-full">
                  {showReach && <ReachStats className="w-full" />}
                  {showGitHub && (
                    <StatRow items={githubItems} ariaLabel="GitHub activity" className="w-full" />
                  )}
                </div>
              </motion.div>
            </div>

            <div className="hidden lg:flex lg:col-span-1 flex-col justify-end items-center lg:items-end bg-transparent overflow-visible w-full">
              <img
                src="/images/jay.jpg"
                alt="Jay Mthethwa"
                className="w-[70%] max-w-[260px] mx-auto lg:w-full lg:max-w-[450px] lg:ml-auto h-auto object-contain mix-blend-multiply"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
