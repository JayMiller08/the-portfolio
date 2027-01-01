import { motion } from "framer-motion";
import { Bot, Video, GraduationCap, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";

export const About = () => {
  const highlights = [
    {
      icon: Video,
      title: "Developer-Led UGC Creator",
      description:
        "1.7M+ organic tech views across short-form video, 12-month commercial contract with Zaio (Nov 2025 – Oct 2026), and paid AI collaborations including Chatbox AI.",
    },
    {
      icon: Bot,
      title: "AI Automation & Web Builder",
      description:
        "Building WhatsApp AI lead & booking assistants for South African service businesses and full-stack TypeScript, Supabase, Firebase, and Gemini apps.",
    },
    {
      icon: GraduationCap,
      title: "Computer Science & Community",
      description:
        "Final-year Diploma in Computer Science (Extended) at Tshwane University of Technology, creator of Java From Zero, and Deputy Chairperson at Iqembulamanzi NPC.",
    },
  ];

  return (
    <section id="about" className="py-24 bg-white border-t border-neutral-100">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="max-w-5xl mx-auto"
        >
          <h2 className="text-4xl md:text-5xl font-black mb-6 text-center text-neutral-950 tracking-tight">
            Builder first. Creator second.
          </h2>

          <div className="prose prose-lg mx-auto mb-12">
            <p className="text-center text-lg text-neutral-600 font-medium max-w-2xl mx-auto leading-relaxed">
              Most tech creators cannot build the tools they promote, and most developers cannot
              hold attention for three seconds on camera. I sit at the overlap: shipping real
              software and AI automations in South Africa while creating developer-credible
              short-form ads for global AI and SaaS brands.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mb-12">
            {highlights.map((item, index) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
              >
                <Card className="h-full bg-white border border-neutral-200/60 rounded-2xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:shadow-[0_8px_30px_-4px_rgba(0,0,0,0.08)] hover:-translate-y-1 transition-all duration-300">
                  <CardContent className="p-6">
                    <item.icon aria-hidden="true" className="h-9 w-9 text-neutral-800 mb-4" />
                    <h3 className="text-xl font-bold text-neutral-900 mb-2">{item.title}</h3>
                    <p className="text-neutral-500 text-sm leading-relaxed">{item.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button variant="hero" size="lg" asChild>
              <Link to="/ugc">
                See UGC Packages &amp; Rates
                <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <a href="https://github.com/JayMiller08" target="_blank" rel="noopener noreferrer">
                View GitHub Profile
              </a>
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
