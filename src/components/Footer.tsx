import { Github, Mail, Heart, Linkedin, Instagram, Youtube, Video } from "lucide-react";
import { Link } from "react-router-dom";

export const Footer = () => {
  const currentYear = new Date().getFullYear();

  // Sections live on different routes now, so these are route links rather
  // than bare anchors that would only resolve on the landing page.
  const quickLinks = [
    { label: "UGC for AI & SaaS Brands", to: "/ugc" },
    { label: "AI & Developer Work", to: "/dev" },
    { label: "Creator Track Record", to: "/creator" },
    { label: "Client Checkout (Paystack)", to: "/pay" },
    { label: "Resources", to: "/artifacts" },
    { label: "Java Course", to: "/java" },
  ];

  const socials = [
    { label: "TikTok", href: "https://www.tiktok.com/@realjaycoding", icon: Video },
    { label: "Instagram", href: "https://www.instagram.com/thereeljaymiller", icon: Instagram },
    { label: "YouTube", href: "https://www.youtube.com/@realjaycoding", icon: Youtube },
    { label: "GitHub", href: "https://github.com/JayMiller08", icon: Github },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/kwandumusa-mthethwa/", icon: Linkedin },
    { label: "Email", href: "mailto:realjaycoding@gmail.com", icon: Mail },
  ];

  return (
    <footer className="border-t border-border bg-background py-12">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8 mb-8">
            <div>
              <h3 className="font-bold text-xl mb-4 text-neutral-900">Jay Mthethwa</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                AI automation builder and developer-led tech UGC creator based in South Africa.
                Shipping practical AI systems for local businesses and high-converting short-form
                video for global SaaS brands.
              </p>
            </div>

            <div>
              <h4 className="font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-sm">
                {quickLinks.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="text-muted-foreground hover:text-foreground transition-colors rounded-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neutral-900 focus-visible:ring-offset-2"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">Connect</h4>
              <p className="text-sm text-muted-foreground mb-4">
                <a
                  href="mailto:realjaycoding@gmail.com"
                  className="font-medium text-neutral-900 hover:underline"
                >
                  realjaycoding@gmail.com
                </a>
              </p>
              <div className="flex flex-wrap gap-4">
                {socials.map(({ label, href, icon: Icon }) => {
                  const isExternal = href.startsWith("http");
                  return (
                    <a
                      key={label}
                      href={href}
                      target={isExternal ? "_blank" : undefined}
                      rel={isExternal ? "noopener noreferrer" : undefined}
                      className="text-muted-foreground hover:text-foreground transition-colors rounded-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neutral-900 focus-visible:ring-offset-2"
                      aria-label={label}
                      title={label}
                    >
                      <Icon aria-hidden="true" className="h-5 w-5" />
                    </a>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="border-t border-border pt-8 text-center text-sm text-muted-foreground">
            <p className="flex items-center justify-center gap-1">
              © {currentYear} Jay Mthethwa. Built with{" "}
              <Heart aria-hidden="true" className="h-4 w-4 text-neutral-500" /> using React &amp;
              Tailwind CSS
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};
