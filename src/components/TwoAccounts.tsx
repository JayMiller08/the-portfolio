import { motion } from "framer-motion";
import { Card, CardContent } from "./ui/card";

/**
 * Unified 2027 multi-platform distribution overview across TikTok, Instagram Reels,
 * YouTube Shorts, plus the archived @jaywithzaio commercial brand channel.
 */
export const TwoAccounts = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
      className="h-full"
    >
      <Card className="h-full bg-white border border-neutral-200/60 rounded-2xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)]">
        <CardContent className="p-6 md:p-8 space-y-4 text-neutral-600 leading-relaxed max-w-3xl">
          <p className="text-neutral-900 font-semibold">
            One unified tech creator pipeline across three active platforms.
          </p>

          <p>
            <a
              href="https://www.tiktok.com/@realjaycoding"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900 transition-colors"
            >
              TikTok @realjaycoding (11.5K+)
            </a>
            ,{" "}
            <a
              href="https://www.instagram.com/thereeljaymiller"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900 transition-colors"
            >
              Instagram @thereeljaymiller
            </a>
            , and{" "}
            <a
              href="https://www.youtube.com/@realjaycoding"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900 transition-colors"
            >
              YouTube Shorts @realjaycoding
            </a>{" "}
            carry my active 2027 content—testing AI tools, documenting real SA business automations,
            and breaking down engineering workflows in public.
          </p>

          <p>
            <a
              href="https://www.tiktok.com/@jaywithzaio"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900 transition-colors"
            >
              @jaywithzaio (5.7K+)
            </a>{" "}
            serves as the live portfolio archive from my 12-month commercial contract with Zaio
            Institute of Technology (Nov 2025 – Oct 2026).
          </p>

          <p className="text-neutral-900 font-medium">
            Same production rig, zero filler—whether shipping organic series or paid SaaS ad hooks.
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
};
