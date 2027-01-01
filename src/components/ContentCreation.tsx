import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Instagram, Youtube } from "lucide-react";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { ZaioCredential } from "./ZaioCredential";
import { TwoAccounts } from "./TwoAccounts";
import { CraftBreakdown } from "./CraftBreakdown";
import { VideoGrid } from "./VideoGrid";

/**
 * The content-creation section.
 *
 * Replaces the old "Content & Media" block, which framed this as a
 * self-improvement hobby. Leads with commercial credentials and reach figures,
 * followed by live video evidence and a direct path to /ugc packages.
 */
export const ContentCreation = () => {
  return (
    <section id="media" className="py-24 border-t border-neutral-100">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl md:text-5xl font-black mb-4 text-center text-neutral-950 tracking-tight">
              Content creation &amp; UGC
            </h2>
            <p className="text-center text-neutral-600 mb-12 text-lg font-medium max-w-2xl mx-auto">
              Developer-led short-form video for AI tools, DevTools, and SaaS brands &mdash;
              scripted, shot, and edited end to end with real product demos.
            </p>
          </motion.div>

          <div className="grid lg:grid-cols-2 gap-6 mb-16">
            <ZaioCredential />
            <TwoAccounts />
          </div>

          <div className="mb-16">
            <CraftBreakdown />
          </div>

          <div className="mb-16">
            <h3 className="text-2xl font-bold text-neutral-900 tracking-tight mb-6">
              Six videos worth watching
            </h3>
            <VideoGrid />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <Card className="bg-jc-bg text-jc-fg border border-jc-line rounded-2xl shadow-[0_12px_40px_-10px_rgba(11,18,32,0.35)]">
              <CardHeader>
                <p className="text-xs font-mono font-semibold uppercase tracking-widest text-jc-cyan">
                  AI &amp; SaaS Brand Partnerships
                </p>
                <CardTitle className="text-2xl font-bold text-white">
                  Work With Me &mdash; UGC &amp; Short-Form Ad Packages
                </CardTitle>
                <CardDescription className="text-jc-muted text-base">
                  Transparent USD rates starting at $250 for a single ad test, $600 for a
                  3-video hook pack, or monthly creative retainers with 72-hour turnaround.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-3">
                <Button
                  size="sm"
                  className="bg-jc-cyan text-jc-bg hover:bg-jc-cyan/90 font-semibold"
                  asChild
                >
                  <Link to="/ugc">
                    View /ugc Packages &amp; Quote Builder
                    <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-jc-line bg-jc-surface text-jc-fg hover:bg-jc-raised hover:text-white"
                  asChild
                >
                  <a
                    href="https://www.instagram.com/thereeljaymiller"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Instagram aria-hidden="true" className="mr-2 h-4 w-4" />
                    Instagram
                  </a>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-jc-line bg-jc-surface text-jc-fg hover:bg-jc-raised hover:text-white"
                  asChild
                >
                  <a
                    href="https://www.youtube.com/@realjaycoding"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Youtube aria-hidden="true" className="mr-2 h-4 w-4" />
                    YouTube
                  </a>
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
