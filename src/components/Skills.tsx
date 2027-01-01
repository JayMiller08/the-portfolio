import { motion } from "framer-motion";
import { Badge } from "./ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";

/**
 * How far along I actually am with something. Ordered most to least depth.
 * These are the only permitted values, so a level cannot drift into prose.
 */
export type SkillLevel = "Strong" | "Working" | "Building with" | "Exploring";

interface Skill {
  name: string;
  level: SkillLevel;
}

interface SkillCategory {
  title: string;
  skills: Skill[];
}

export const Skills = () => {
  const skillCategories: SkillCategory[] = [
    {
      title: "Languages & Data",
      skills: [
        { name: "TypeScript", level: "Strong" },
        { name: "Java", level: "Strong" },
        { name: "JavaScript", level: "Strong" },
        { name: "SQL / PostgreSQL", level: "Working" },
        { name: "HTML / CSS", level: "Strong" },
      ],
    },
    {
      title: "Full-Stack & AI Systems",
      skills: [
        { name: "React & Vite", level: "Strong" },
        { name: "Node.js & Express", level: "Working" },
        { name: "Google Gemini API", level: "Working" },
        { name: "Supabase & Firestore", level: "Working" },
        { name: "Tailwind CSS", level: "Strong" },
        { name: "Meta WhatsApp Cloud API", level: "Building with" },
      ],
    },
    {
      title: "Cloud, Auth & Testing",
      skills: [
        { name: "Git & GitHub", level: "Strong" },
        { name: "Vercel & Cloud Run", level: "Working" },
        { name: "Firebase Auth & Rules", level: "Working" },
        { name: "Vitest & Supertest", level: "Working" },
        { name: "Linux & Docker", level: "Building with" },
      ],
    },
    {
      title: "Creator & UGC Production",
      skills: [
        { name: "4-Beat Hook Scripting", level: "Strong" },
        { name: "CapCut Desktop", level: "Strong" },
        { name: "Remotion Video Code", level: "Working" },
        { name: "SaaS Product Demos", level: "Strong" },
        { name: "Paid Social Variations", level: "Working" },
      ],
    },
  ];

  // Background darkens with depth of experience. Text tones are chosen so every
  // pill clears WCAG AA against its own background, including the lightest tier.
  const getLevelColor = (level: SkillLevel) => {
    switch (level) {
      case "Strong":
        return "bg-neutral-900 text-white font-semibold";
      case "Working":
        return "bg-neutral-200 text-neutral-900 font-semibold";
      case "Building with":
        return "bg-neutral-100 text-neutral-800 font-medium";
      case "Exploring":
        return "bg-neutral-50 text-neutral-700 font-medium border border-neutral-200";
    }
  };

  return (
    <section id="skills" className="py-24 bg-neutral-50/50 border-t border-neutral-100">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl md:text-5xl font-black mb-4 text-center text-neutral-950 tracking-tight">
              Stack &amp; Capabilities
            </h2>
            <p className="text-center text-neutral-500 mb-12 text-lg font-medium">
              The engineering, AI automation, and video production tools I ship with daily.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-6">
            {skillCategories.map((category, categoryIndex) => (
              <motion.div
                key={category.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: categoryIndex * 0.1 }}
              >
                <Card className="h-full bg-white border border-neutral-200/60 rounded-2xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)]">
                  <CardHeader>
                    <CardTitle className="text-xl font-bold text-neutral-900">{category.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-3">
                      {category.skills.map((skill) => (
                        <div key={skill.name} className="flex flex-col gap-1.5">
                          <Badge variant="outline" className="font-semibold border-neutral-300 text-neutral-800 bg-white shadow-sm">
                            {skill.name}
                          </Badge>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full w-fit ${getLevelColor(skill.level)}`}>
                            {skill.level}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="mt-12 text-center"
          >
            <Card className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-[0_4px_24px_rgba(0,0,0,0.04)]">
              <CardContent className="p-8">
                <h3 className="text-2xl font-black mb-2 text-neutral-900 tracking-tight">2027 Engineering Focus</h3>
                <p className="text-neutral-500 mb-6 font-medium max-w-2xl mx-auto">
                  Shipping productized WhatsApp AI lead-handling systems for South African service
                  businesses and building developer-grade video pipelines for AI and SaaS brands.
                </p>
                <div className="flex flex-wrap gap-2 justify-center">
                  <Badge variant="secondary" className="text-xs bg-neutral-100 text-neutral-800 border-neutral-250/60 font-semibold">Multi-Tenant AI Workflows</Badge>
                  <Badge variant="secondary" className="text-xs bg-neutral-100 text-neutral-800 border-neutral-250/60 font-semibold">POPIA-Compliant Webhooks</Badge>
                  <Badge variant="secondary" className="text-xs bg-neutral-100 text-neutral-800 border-neutral-250/60 font-semibold">Cloud Run &amp; Firestore</Badge>
                  <Badge variant="secondary" className="text-xs bg-neutral-100 text-neutral-800 border-neutral-250/60 font-semibold">Programmatic Video (Remotion)</Badge>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
