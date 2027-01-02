import { Eye, Users, Briefcase, Clock } from "lucide-react";
import { StatRow } from "./StatRow";

/**
 * Content reach & commercial proof. Rendered through the same StatRow as the
 * GitHub figures so both sides carry equal weight.
 *
 * Zaio contract ran November 2025 – October 2026 (12 months), fixed rather than
 * incrementing past the actual contract end date.
 */
export const ReachStats = ({ className = "" }: { className?: string }) => {
  const items = [
    { icon: Eye, value: "1.7M+", label: "Organic tech views (rolling 12 months)" },
    { icon: Users, value: "17K+", label: "Combined TikTok & social reach" },
    { icon: Briefcase, value: "12 mos", label: "Commercial tech creator contract (Zaio)" },
    { icon: Clock, value: "72 hrs", label: "Turnaround for AI & SaaS UGC ad tests" },
  ];

  return (
    <StatRow
      items={items}
      ariaLabel="Content reach and commercial proof"
      className={className}
      footnote="Self-reported across managed tech channels over a rolling 12-month window."
    />
  );
};
