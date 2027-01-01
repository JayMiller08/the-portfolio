import { Layout } from "@/components/Layout";
import { Hero } from "@/components/Hero";
import { RouteChooser } from "@/components/RouteChooser";
import { About } from "@/components/About";
import { Contact } from "@/components/Contact";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { useHashScroll } from "@/hooks/useHashScroll";

/**
 * The landing page.
 *
 * Routes visitors cleanly into UGC & Short-Form Ads (/ugc), AI Automation &
 * Engineering (/dev), or Creator Track Record (/creator), while giving anyone
 * who scrolls through the home page the full story and a direct contact path.
 */
const Index = () => {
  useDocumentMeta({
    title: "Jay Mthethwa | AI Builder & Tech UGC Creator",
    description:
      "Developer-led short-form UGC for AI & SaaS brands (1.7M+ organic tech views) and production WhatsApp AI automation & full-stack apps built in South Africa.",
  });
  useHashScroll();

  return (
    <Layout>
      <Hero variant="landing" />
      <RouteChooser />
      <About />
      <Contact />
    </Layout>
  );
};

export default Index;
