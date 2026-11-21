// Java From Zero: course settings for the UI.
//
// The price comes from the Edge Functions' shared config, so the price shown
// here and the price charged at checkout are the same constant (§6.2).

export {
  COURSE_CURRENCY,
  COURSE_PRICE_CENTS,
  COURSE_PRICE_LABEL,
} from "../../supabase/functions/_shared/course/config.ts";

/** Working title; Jay may rename it (§1). */
export const COURSE_TITLE = "Java From Zero";

/** WhatsApp community or Discord link. Hidden while null (§6.6). Jay to supply. */
export const COMMUNITY_URL: string | null = null;

/** Shown when a payment can't be confirmed. Spec suggests jay@jaymthethwa.co.za;
 *  the site's confirmed address is used until Jay says otherwise. */
export const CONTACT_EMAIL = "realjaycoding@gmail.com";

export const LEVEL_NAMES: Record<number, string> = {
  1: "Foundations",
  2: "Object-Oriented Programming",
  3: "GUI (Swing)",
  4: "Working with Data",
  5: "Advanced",
};

export const COURSE_BASE = "/java";

/** AdSense publisher id, the same one index.html loads. */
export const ADSENSE_CLIENT = "ca-pub-6972154407460067";

/** A display ad unit for lesson pages (Phase 0 decision: ads on lessons).
 *  Jay creates the unit in AdSense and pastes its slot id here. While it is
 *  null no manual unit is placed, and lessons get AdSense Auto ads (if they're
 *  switched on for the site) like every other page. */
export const AD_SLOT_LESSON: string | null = null;
