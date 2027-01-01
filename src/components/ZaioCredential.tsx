import { motion } from "framer-motion";
import { ExternalLink, Download, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";

/**
 * Commercial creator credentials: the 12-month Zaio Institute of Technology
 * contract (Nov 2025 – Oct 2026) plus paid AI brand collaborations (Chatbox AI).
 */
export const ZaioCredential = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
      className="h-full"
    >
      <Card className="h-full bg-white border border-neutral-200/60 rounded-2xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] flex flex-col justify-between">
        <CardContent className="p-6 md:p-8 flex flex-col justify-between h-full">
          <div className="space-y-4">
            <div>
              <h3 className="text-2xl font-bold text-neutral-900 tracking-tight">
                Contract Tech Creator &mdash;{" "}
                <a
                  href="https://www.zaio.io/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900 transition-colors inline-flex items-center gap-1"
                >
                  Zaio Institute of Technology
                  <ExternalLink aria-hidden="true" className="h-4 w-4 shrink-0" />
                </a>
              </h3>

              <p className="mt-2 text-sm font-semibold text-neutral-600">
                Commercial Contract &middot; Remote &middot; November 2025 &ndash; October 2026 (12 months)
              </p>
            </div>

            <p className="text-neutral-600 leading-relaxed max-w-2xl">
              Wrote, shot, edited, and managed short-form tech education and product promotion
              under the <span className="font-semibold text-neutral-900">@jaywithzaio</span> brand
              channel—translating coding concepts, GitHub workflows, and AI tooling into
              high-retention TikTok and Reels content.
            </p>

            <div className="rounded-xl bg-neutral-50 border border-neutral-200/70 p-4 text-sm text-neutral-700">
              <strong className="text-neutral-900">Paid AI Brand Collab — Chatbox AI (Oct 2026):</strong>{" "}
              End-to-end scripted, reviewed, and delivered commercial TikTok collaboration for an
              AI productivity desktop &amp; mobile client.
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-neutral-100 flex flex-wrap gap-3">
            <Button variant="hero" size="sm" asChild>
              <Link to="/ugc">
                Book a UGC Campaign
                <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a
                href="/Kwandumusa-Mthethwa-CV-Content-Creator.pdf"
                download="Kwandumusa-Mthethwa-CV-Content-Creator.pdf"
              >
                <Download aria-hidden="true" className="mr-2 h-4 w-4" />
                Download Creator CV
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};
