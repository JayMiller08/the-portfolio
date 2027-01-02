import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Code2, Clapperboard, Sparkles, ArrowRight } from "lucide-react";

interface TrackCard {
  to: string;
  icon: typeof Code2;
  eyebrow: string;
  title: string;
  description: string;
  points: string[];
  featured?: boolean;
  ctaLabel: string;
}

const TRACKS: TrackCard[] = [
  {
    to: "/ugc",
    icon: Sparkles,
    eyebrow: "For AI & SaaS growth teams",
    title: "UGC & Short-Form Ads",
    description:
      "Developer-led TikTok, Reels, and Shorts creatives shot by someone who actually builds software—ready in 72 hours.",
    points: [
      "Transparent USD test packs & retainers",
      "3 swappable hooks + live UI screen demos",
      "1.7M+ organic tech views track record",
    ],
    featured: true,
    ctaLabel: "Open UGC Storefront",
  },
  {
    to: "/dev",
    icon: Code2,
    eyebrow: "For businesses & product teams",
    title: "AI Automation & Dev",
    description:
      "Multi-tenant WhatsApp AI lead & booking assistants for SA SMEs plus production TypeScript, React, and cloud apps.",
    points: [
      "WhatsApp AI Lead & Booking Assistant",
      "StudentOS PWA (React, Supabase, Gemini)",
      "Java From Zero Interactive Course",
    ],
    ctaLabel: "Explore Engineering",
  },
  {
    to: "/creator",
    icon: Clapperboard,
    eyebrow: "For brands & media partners",
    title: "Creator Track Record",
    description:
      "Commercial tech-education work, multi-platform reach, scripting pipeline, and six flagship videos.",
    points: [
      "Zaio 12-month contract & Chatbox AI collab",
      "TikTok, IG Reels & YouTube Shorts",
      "4-beat retention & editing workflow",
    ],
    ctaLabel: "See Creator Work",
  },
];

/**
 * The three entry points on the landing page, matching Jay's 2027 focus:
 * paid AI/SaaS UGC, AI automation/engineering builds, and creator proof.
 */
export const RouteChooser = () => {
  return (
    <section className="py-16 border-t border-neutral-100">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-black mb-3 text-center text-neutral-950 tracking-tight">
            What did you come here for?
          </h2>
          <p className="text-center text-neutral-600 mb-10 text-lg font-medium">
            Pick the track that matches what you need—code, AI systems, or high-converting video.
          </p>

          <div className="grid md:grid-cols-3 gap-6">
            {TRACKS.map((track, index) => {
              const Icon = track.icon;
              return (
                <motion.div
                  key={track.to}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.08 }}
                >
                  <Link
                    to={track.to}
                    className={`group flex h-full flex-col rounded-2xl border p-7 transition-all duration-300 motion-safe:hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 ${
                      track.featured
                        ? "border-neutral-900 bg-neutral-950 text-white shadow-[0_12px_36px_-8px_rgba(0,0,0,0.28)]"
                        : "border-neutral-200/60 bg-white text-neutral-900 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:shadow-[0_8px_30px_-4px_rgba(0,0,0,0.08)]"
                    }`}
                  >
                    <Icon
                      aria-hidden="true"
                      className={`h-8 w-8 mb-4 ${track.featured ? "text-jc-cyan" : "text-neutral-800"}`}
                    />

                    <p
                      className={`text-xs font-bold uppercase tracking-widest mb-2 ${
                        track.featured ? "text-jc-cyan" : "text-neutral-500"
                      }`}
                    >
                      {track.eyebrow}
                    </p>
                    <h3 className="text-2xl font-bold mb-2">{track.title}</h3>
                    <p
                      className={`leading-relaxed mb-5 text-sm ${
                        track.featured ? "text-neutral-300" : "text-neutral-600"
                      }`}
                    >
                      {track.description}
                    </p>

                    <ul className="space-y-1.5 mb-6 flex-1">
                      {track.points.map((point) => (
                        <li
                          key={point}
                          className={`flex items-start gap-2 text-sm ${
                            track.featured ? "text-neutral-200" : "text-neutral-600"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`font-bold mt-0.5 ${track.featured ? "text-jc-cyan" : "text-neutral-900"}`}
                          >
                            &bull;
                          </span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>

                    <span
                      className={`inline-flex items-center gap-2 font-semibold mt-auto text-sm ${
                        track.featured ? "text-jc-cyan" : "text-neutral-900"
                      }`}
                    >
                      {track.ctaLabel}
                      <ArrowRight
                        aria-hidden="true"
                        className="h-4 w-4 motion-safe:group-hover:translate-x-1 transition-transform"
                      />
                    </span>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
