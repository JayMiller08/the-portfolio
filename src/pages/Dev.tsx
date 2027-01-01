import { Layout } from "@/components/Layout";
import { Hero } from "@/components/Hero";
import { Projects } from "@/components/Projects";
import { Skills } from "@/components/Skills";
import { CrossTrackLink } from "@/components/CrossTrackLink";
import { Contact } from "@/components/Contact";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { useHashScroll } from "@/hooks/useHashScroll";

/**
 * The developer track. Leads with the projects and the stack; the content work
 * is present, but condensed to a single line.
 */
const Dev = () => {
  useDocumentMeta({
    title: "Jay Mthethwa | AI Automation & Full-Stack Developer",
    description:
      "South African full-stack and AI automation builder. TypeScript, React, Gemini API, Cloud Run, Firebase, and Supabase. Projects include WhatsApp AI Lead & Booking Assistant, 2027 R300k Net Command Center, and StudentOS.",
  });
  useHashScroll();

  return (
    <Layout>
      <Hero variant="dev" />
      <Projects />
      <Skills />
      <CrossTrackLink from="dev" />
      <Contact />
    </Layout>
  );
};

export default Dev;
