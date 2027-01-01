import { Layout } from "@/components/Layout";
import { Hero } from "@/components/Hero";
import { ContentCreation } from "@/components/ContentCreation";
import { CrossTrackLink } from "@/components/CrossTrackLink";
import { Contact } from "@/components/Contact";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { useHashScroll } from "@/hooks/useHashScroll";

/**
 * The creator track. Leads with reach and the Zaio contract; the developer work
 * appears as the reason the content is credible.
 */
const Creator = () => {
  useDocumentMeta({
    title: "Jay Mthethwa | Developer-Led Tech & UGC Creator",
    description:
      "Developer-led short-form tech & UGC video creator. 1.7M+ organic tech views, completed 12-month contract with Zaio Institute of Technology (Nov 2025 – Oct 2026), and paid Chatbox AI campaign.",
  });
  useHashScroll();

  return (
    <Layout>
      <Hero variant="creator" />
      <ContentCreation />
      <CrossTrackLink from="creator" />
      <Contact />
    </Layout>
  );
};

export default Creator;
