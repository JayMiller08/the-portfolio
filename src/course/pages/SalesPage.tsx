// /java: the sales page (§7.1). Everything course-shaped on it (curriculum,
// projects, the early-access banner) comes from the database, so it never
// claims content that doesn't exist yet. All copy is listed for Jay's approval
// in java-course-content/docs/copy-review.md.

import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  FileText,
  FolderGit2,
  GraduationCap,
  Hammer,
  Lightbulb,
  Lock,
  PenLine,
  Rocket,
  Unlock as UnlockIcon,
  Upload,
  Users,
} from "lucide-react";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { cn } from "@/lib/utils";
import { COURSE_PRICE_LABEL, COURSE_TITLE, LEVEL_NAMES } from "../config";
import { useAccess, useOutline } from "../data/hooks";
import type { OutlineModule } from "../lib/api";
import { isFixture, lessonPath, moduleLabel } from "../lib/course";
import { JcButton } from "../components/JcButton";
import { useUnlock } from "../components/Unlock";
import { ErrorState, Loading } from "../components/States";

const STEPS = [
  { icon: BookOpen, title: "Learn", text: "Short lessons, one idea each." },
  { icon: ClipboardCheck, title: "Check yourself", text: "Quizzes, output predictions and bug hunts. Wrong answers explain themselves." },
  { icon: Hammer, title: "Build", text: "A project at the end of every module." },
  { icon: Upload, title: "Push to GitHub", text: "Your code lives in your own repo." },
  { icon: BadgeCheck, title: "Green tick", text: "Automatic tests check it every time you push." },
];

const AUDIENCE = [
  {
    title: "First- and second-years in a Java module",
    text: "Your lecturer moves fast and the textbook weighs more than your laptop. This goes at your pace, with checks that show what you actually understood.",
  },
  {
    title: "Self-taught beginners",
    text: "Never written code? Good. Module 1 starts at installing Java, and nothing assumes you know what a compiler is.",
  },
  {
    title: "You get it in class, then freeze in the test",
    text: "That's what happens when you read code but never write it. Every lesson makes you predict, trace and fix code: the same skills tests ask for.",
  },
];

const FAQ = [
  {
    q: "Do I need any experience?",
    a: "No. Module 1 starts with installing Java and explains every term the first time it appears. If you can use a computer and you're willing to type, you're qualified.",
  },
  {
    q: "Which Java version does it use?",
    a: "Java 21, a long-term support version that universities and companies use. Newer versions run the course code too, and you'll see notes on newer features where they matter.",
  },
  {
    q: "Does it match my university module?",
    a: "It covers what first- and second-year Java modules typically examine, including Swing for desktop apps. Every university's outline is different, though, so check yours against the curriculum above.",
  },
  {
    q: "Can I do it on my phone?",
    a: "You can read the lessons and do the checks on a phone. To write and run code you need a laptop or desktop; a university lab PC works too.",
  },
  {
    q: "What happens when new modules come out?",
    a: "They appear in your course at no extra cost. That's what \"future modules included\" means.",
  },
];

/** "Coming soon. Project: Change Maker." → "Change Maker" */
const plannedProject = (note: string | null) => note?.match(/Project:\s*(.+?)\.?\s*$/)?.[1] ?? null;

function CtaButtons({ firstLesson, hasAccess }: { firstLesson: string; hasAccess: boolean }) {
  const { unlock, busy, error } = useUnlock();
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {hasAccess ? (
          <Link
            to="/java/learn"
            className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-jc-cyan px-5 font-semibold text-jc-bg hover:bg-[#5fe0f3]"
          >
            Continue learning <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        ) : (
          <>
            <Link
              to={firstLesson}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-jc-cyan px-5 font-semibold text-jc-bg hover:bg-[#5fe0f3]"
            >
              Start Module 1 free <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <JcButton variant="ghost" className="min-h-12 px-5 text-base" onClick={unlock} disabled={busy}>
              {busy ? "Opening checkout…" : `Unlock everything – ${COURSE_PRICE_LABEL}`}
            </JcButton>
          </>
        )}
      </div>
      {error && (
        <p className="mt-3 text-sm text-jc-bad" role="alert">
          ✗ {error}
        </p>
      )}
    </div>
  );
}

function ModuleRow({ module }: { module: OutlineModule }) {
  return (
    <li className="rounded-xl border border-jc-line p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="font-semibold">
          <span className="text-jc-cyan">{moduleLabel(module)}</span> · {module.title}
        </h4>
        {module.comingSoon ? (
          <span className="rounded-full border border-jc-line px-2.5 py-0.5 text-xs text-jc-muted">Coming soon</span>
        ) : module.is_preview ? (
          <span className="rounded-full border border-jc-ok/50 bg-jc-ok/10 px-2.5 py-0.5 text-xs font-semibold text-jc-ok">Free</span>
        ) : null}
      </div>
      {module.summary && <p className="mt-1 text-sm text-jc-muted">{module.summary}</p>}
      {module.comingSoon ? (
        module.release_note && <p className="mt-2 text-sm text-jc-muted">{module.release_note}</p>
      ) : (
        <ol className="mt-3 space-y-1 text-sm">
          {module.lessons.map((lesson) => (
            <li key={lesson.id} className="flex items-center gap-2">
              {lesson.is_preview ? (
                <UnlockIcon className="h-3.5 w-3.5 shrink-0 text-jc-ok" aria-label="Free" />
              ) : (
                <Lock className="h-3.5 w-3.5 shrink-0 text-jc-muted" aria-label="Locked" />
              )}
              <span className="min-w-0 flex-1">
                {lesson.is_preview ? (
                  <Link to={lessonPath(module, lesson)} className="hover:text-jc-cyan hover:underline">
                    {lesson.title}
                  </Link>
                ) : (
                  lesson.title
                )}
              </span>
              <span className="shrink-0 text-xs text-jc-muted">{lesson.minutes} min</span>
            </li>
          ))}
          {module.project && (
            <li className="flex items-center gap-2 pt-1 text-jc-coral">
              <FolderGit2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
              Project: {module.project.title}
            </li>
          )}
        </ol>
      )}
    </li>
  );
}

export default function SalesPage() {
  useDocumentMeta({
    title: `${COURSE_TITLE}: learn Java from scratch | Jay Mthethwa`,
    description:
      "A Java course for South African students and beginners: short lessons, instant checks and auto-graded projects that end up on your GitHub. Module 1 is free.",
  });
  const outline = useOutline();
  const { hasAccess } = useAccess();

  if (outline.isLoading) return <Loading />;
  if (outline.error) return <ErrorState error={outline.error} retry={() => outline.refetch()} />;

  const modules = outline.data!.modules.filter((m) => !isFixture(m.id));
  const released = modules.filter((m) => !m.comingSoon);
  const coreTotal = modules.filter((m) => !m.is_bonus).length;
  const coreReleased = released.filter((m) => !m.is_bonus).length;
  const earlyAccess = modules.some((m) => m.comingSoon);
  const freeModule = released.find((m) => m.is_preview && m.lessons.length > 0);
  const firstLesson = freeModule ? lessonPath(freeModule, freeModule.lessons[0]) : "/java/learn";
  const levels = [...new Set(modules.map((m) => m.level))].sort((a, b) => a - b);
  const projectCards = modules.map((m) => ({
    key: m.id,
    title: m.project?.title ?? plannedProject(m.release_note),
    line: m.project?.one_liner ?? null,
    live: !m.comingSoon && !!m.project,
    label: moduleLabel(m),
  })).filter((p) => p.title);

  const included = [
    { icon: BookOpen, title: "Short lessons", text: "One idea at a time, with examples you can copy and run." },
    { icon: ClipboardCheck, title: "Interactive checks", text: "Every lesson makes you predict, fix and trace code." },
    { icon: BadgeCheck, title: "Auto-graded projects", text: "Tests run on your own GitHub repo every time you push." },
    { icon: Lightbulb, title: "Solution walkthroughs", text: "Unlocked once your project passes, so you can compare." },
    { icon: FileText, title: "Cheat sheets", text: "One printable page per module." },
    { icon: PenLine, title: "Extra practice", text: "Exercises from warm-up to tricky, with answers behind a button." },
    { icon: GraduationCap, title: "Exam tips", text: "Callouts on how each topic shows up in university tests." },
    { icon: Users, title: "WhatsApp community", text: "Ask questions, share your green ticks and get unstuck with other learners." },
  ];

  return (
    <div className="space-y-20 pb-8">
      {/* Hero */}
      <section className="pt-4 sm:pt-10">
        {earlyAccess && (
          <a
            href="#curriculum"
            className="mb-6 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-jc-cyan/40 bg-jc-cyan/10 px-4 py-2 text-sm sm:rounded-full sm:py-1.5"
          >
            <Rocket className="h-4 w-4 text-jc-cyan" aria-hidden />
            <span>
              <strong>Early access:</strong> new modules are released regularly. Here's the roadmap.
            </span>
            <span className="text-jc-muted">
              {coreReleased} of {coreTotal} modules out now
            </span>
          </a>
        )}
        <p className="font-mono text-sm text-jc-coral">&gt; java-from-zero</p>
        <h1 className="mt-3 max-w-4xl text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl">
          From “what’s a semicolon?” to passing your Java module.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-jc-muted">
          Java, explained the way you'd explain it to a friend: short lessons, checks that tell you <em>why</em> you're
          wrong, and real projects that end up on your GitHub with a green tick.
        </p>
        <div className="mt-8">
          <CtaButtons firstLesson={firstLesson} hasAccess={hasAccess} />
        </div>
        <p className="mt-4 text-sm text-jc-muted">
          No card needed for Module 1. Read on your phone; code on a computer.
        </p>
      </section>

      {/* Who it's for */}
      <section aria-labelledby="jc-who">
        <h2 id="jc-who" className="text-3xl font-bold">
          Who it's for
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {AUDIENCE.map((a) => (
            <div key={a.title} className="jc-glass rounded-2xl p-5">
              <h3 className="font-semibold">{a.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-jc-muted">{a.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section aria-labelledby="jc-how">
        <h2 id="jc-how" className="text-3xl font-bold">
          How it works
        </h2>
        <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((step, i) => (
            <li key={step.title} className="jc-glass relative rounded-2xl p-5">
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "grid h-10 w-10 place-items-center rounded-xl",
                    i === STEPS.length - 1 ? "bg-jc-ok/15 text-jc-ok" : "bg-jc-cyan/15 text-jc-cyan",
                  )}
                >
                  <step.icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="font-mono text-xs text-jc-muted">0{i + 1}</span>
              </div>
              <h3 className="mt-3 font-semibold">{step.title}</h3>
              <p className="mt-1 text-sm text-jc-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* What you'll build */}
      {projectCards.length > 0 && (
        <section aria-labelledby="jc-build">
          <h2 id="jc-build" className="text-3xl font-bold">
            What you'll build
          </h2>
          <p className="mt-2 max-w-2xl text-jc-muted">
            One project per module. Each one lives in your own GitHub repo and gets checked by real tests, so you finish with
            a portfolio, not only a certificate.
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {projectCards.map((p) => (
              <li
                key={p.key}
                className={cn("rounded-2xl border p-4", p.live ? "jc-glass" : "border-dashed border-jc-line opacity-80")}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-jc-muted">{p.label}</span>
                  {p.live ? (
                    <span className="font-semibold text-jc-ok">Available</span>
                  ) : (
                    <span className="text-jc-muted">Coming soon</span>
                  )}
                </div>
                <h3 className="mt-1 font-semibold">{p.title}</h3>
                {p.line && <p className="mt-1 text-sm text-jc-muted">{p.line}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Curriculum */}
      <section id="curriculum" aria-labelledby="jc-curriculum-title" className="scroll-mt-24">
        <h2 id="jc-curriculum-title" className="text-3xl font-bold">
          The curriculum
        </h2>
        <p className="mt-2 max-w-2xl text-jc-muted">
          Five levels, from your first <code className="font-mono text-jc-fg">println</code> to databases and a capstone
          app. {earlyAccess ? "Modules marked Coming soon are on the roadmap and not out yet." : ""}
        </p>
        <div className="mt-6 space-y-3">
          {levels.map((level, i) => {
            const ms = modules.filter((m) => m.level === level);
            const out = ms.filter((m) => !m.comingSoon).length;
            return (
              <details key={level} open={i === 0} className="jc-glass group rounded-2xl">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3">
                  <span>
                    <span className="font-mono text-sm text-jc-cyan">Level {level}</span>
                    <span className="ml-2 font-semibold">{LEVEL_NAMES[level] ?? ""}</span>
                  </span>
                  <span className="flex items-center gap-3 text-sm text-jc-muted">
                    {out} of {ms.length} out
                    <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden />
                  </span>
                </summary>
                <ul className="space-y-2 px-5 pb-5">
                  {ms.map((m) => (
                    <ModuleRow key={m.id} module={m} />
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
      </section>

      {/* What's included */}
      <section aria-labelledby="jc-included">
        <h2 id="jc-included" className="text-3xl font-bold">
          What's included
        </h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {included.map((item) => (
            <li key={item.title} className="jc-glass rounded-2xl p-5">
              <item.icon className="h-5 w-5 text-jc-cyan" aria-hidden />
              <h3 className="mt-3 font-semibold">{item.title}</h3>
              <p className="mt-1 text-sm text-jc-muted">{item.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Pricing */}
      <section aria-labelledby="jc-pricing" className="mx-auto max-w-xl">
        <div className="jc-glass rounded-3xl border-jc-cyan/40 p-8 text-center">
          <h2 id="jc-pricing" className="text-sm font-semibold uppercase tracking-wider text-jc-cyan">
            One price, everything
          </h2>
          <p className="mt-3 text-6xl font-extrabold">{COURSE_PRICE_LABEL}</p>
          <p className="mt-1 text-jc-muted">once-off</p>
          <ul className="mx-auto mt-6 max-w-sm space-y-2 text-left">
            {[
              "Lifetime access to the whole course",
              "Future modules included, at no extra cost",
              "Every project, hint and solution walkthrough",
              "An invite to the learners' WhatsApp community",
              "No subscription, nothing renews",
            ].map((line) => (
              <li key={line} className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-jc-ok" aria-hidden />
                {line}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex justify-center">
            <CtaButtons firstLesson={firstLesson} hasAccess={hasAccess} />
          </div>
          <p className="mt-4 text-xs text-jc-muted">
            Paid securely with Paystack. See the{" "}
            <Link to="/java/terms" className="underline underline-offset-4 hover:text-jc-fg">
              terms
            </Link>{" "}
            and{" "}
            <Link to="/java/refunds" className="underline underline-offset-4 hover:text-jc-fg">
              refund policy
            </Link>
            .
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section aria-labelledby="jc-faq" className="mx-auto max-w-3xl">
        <h2 id="jc-faq" className="text-3xl font-bold">
          Questions
        </h2>
        <div className="mt-6 space-y-2">
          {FAQ.map((item) => (
            <details key={item.q} className="jc-glass group rounded-2xl">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 font-semibold">
                {item.q}
                <ChevronDown className="h-4 w-4 shrink-0 text-jc-muted transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <p className="px-5 pb-5 text-jc-muted">{item.a}</p>
            </details>
          ))}
          <details className="jc-glass group rounded-2xl">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 font-semibold">
              Can I get a refund?
              <ChevronDown className="h-4 w-4 shrink-0 text-jc-muted transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <p className="px-5 pb-5 text-jc-muted">
              Read the{" "}
              <Link to="/java/refunds" className="text-jc-cyan underline underline-offset-4">
                refund policy
              </Link>{" "}
              for the details. And remember Module 1 is free, so you can try the course properly before you pay anything.
            </p>
          </details>
        </div>
      </section>

      {/* Final CTA */}
      <section className="jc-glass rounded-3xl p-8 text-center sm:p-12">
        <h2 className="text-3xl font-bold sm:text-4xl">Module 1 is free. Start there.</h2>
        <p className="mx-auto mt-3 max-w-xl text-jc-muted">
          Install Java, write your first program and push your first project for a green tick. If it clicks, unlock the
          rest.
        </p>
        <div className="mt-8 flex justify-center">
          <CtaButtons firstLesson={firstLesson} hasAccess={hasAccess} />
        </div>
      </section>
    </div>
  );
}
