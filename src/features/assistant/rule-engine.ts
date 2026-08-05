import { RECOMMENDATION_CATALOG } from "./catalog";
import type {
  AssistantAnswers,
  QrRecommendation,
  RecommendationId,
} from "./types";

const MAX_RECOMMENDATIONS = 3;

type ScoreMap = Partial<Record<RecommendationId, number>>;
type WhyMap = Partial<Record<RecommendationId, string[]>>;

function add(
  scores: ScoreMap,
  whys: WhyMap,
  id: RecommendationId,
  points: number,
  reason: string,
) {
  scores[id] = (scores[id] ?? 0) + points;
  whys[id] = [...(whys[id] ?? []), reason];
}

/**
 * Pure rule engine — deterministic recommendations from answers.
 * Swap or augment via AssistantProvider without changing UI.
 */
export function runRuleEngine(answers: AssistantAnswers): QrRecommendation[] {
  const scores: ScoreMap = {};
  const whys: WhyMap = {};

  const { business, action, goal, location, reviews, whatsapp } = answers;

  // --- Business priors ---
  switch (business) {
    case "restaurant":
      add(scores, whys, "menu", 40, "Restaurants convert best when guests open the menu without waiting for staff.");
      add(scores, whys, "wifi", 18, "Dining rooms often share guest Wi‑Fi at the table.");
      add(scores, whys, "google_review", 16, "Post-meal reviews compound local discovery.");
      add(scores, whys, "whatsapp", 12, "Takeout and party bookings frequently start in chat.");
      break;
    case "cafe":
      add(scores, whys, "wifi", 36, "Cafes are a classic Wi‑Fi QR use case for table tents.");
      add(scores, whys, "menu", 28, "A menu or loyalty page reduces counter questions.");
      add(scores, whys, "social", 14, "Cafes grow through visual social profiles.");
      add(scores, whys, "google_review", 12, "Local reviews drive walk-ins.");
      break;
    case "retail":
      add(scores, whys, "store", 34, "Product or collection links extend the shelf onto the phone.");
      add(scores, whys, "wifi", 14, "In-store Wi‑Fi helps shoppers look up sizes and reviews.");
      add(scores, whys, "social", 12, "Retail brands lean on social proof and UGC.");
      add(scores, whys, "google_review", 10, "Store ratings influence local search.");
      break;
    case "online":
      add(scores, whys, "store", 40, "Packaging and ads should land on a product or checkout URL.");
      add(scores, whys, "website", 18, "A homepage QR works for brand campaigns.");
      add(scores, whys, "social", 12, "Social bios and packaging often share a profile link.");
      add(scores, whys, "email", 8, "Support email drafts help high-touch orders.");
      break;
    case "freelancer":
      add(scores, whys, "vcard", 34, "Networking moments need a full contact card, not a scribbled email.");
      add(scores, whys, "website", 24, "Portfolio or booking links close the loop after a meetup.");
      add(scores, whys, "email", 14, "Pre-filled inquiry emails reduce friction.");
      add(scores, whys, "whatsapp", 10, "Many freelancers close deals in chat.");
      break;
    case "gym":
      add(scores, whys, "booking", 30, "Class schedules and memberships live behind a booking URL.");
      add(scores, whys, "website", 18, "App download or schedule pages are common gym CTAs.");
      add(scores, whys, "wifi", 14, "Lobby Wi‑Fi is a practical courtesy QR.");
      add(scores, whys, "vcard", 10, "Trainer contact cards help referrals.");
      break;
    case "real_estate":
      add(scores, whys, "website", 32, "Yard signs should open the listing or tour page.");
      add(scores, whys, "vcard", 22, "Agents hand off contact details at open houses.");
      add(scores, whys, "phone", 16, "Call-from-the-curb is still a strong local CTA.");
      add(scores, whys, "whatsapp", 12, "Buyers often prefer chat for quick listing questions.");
      break;
    case "school":
      add(scores, whys, "website", 30, "Syllabus, LMS, or portal links stay up to date without reprinting.");
      add(scores, whys, "wifi", 22, "Campus and classroom guest networks are high-friction without QR.");
      add(scores, whys, "email", 12, "Office or teacher contact drafts help parents.");
      break;
    case "event":
      add(scores, whys, "website", 28, "Tickets, agendas, and livestreams change until showtime.");
      add(scores, whys, "wifi", 24, "Venue Wi‑Fi is one of the highest-utility event QRs.");
      add(scores, whys, "vcard", 12, "Speaker or organizer cards belong on badges.");
      add(scores, whys, "social", 10, "Events push attendees to a hashtag or profile.");
      break;
    default:
      add(scores, whys, "website", 24, "A clear destination URL is the safest general-purpose QR.");
      add(scores, whys, "vcard", 16, "Contact sharing works across most professions.");
      add(scores, whys, "phone", 10, "A call link is simple and universal.");
  }

  // --- Desired action ---
  switch (action) {
    case "visit_page":
      add(scores, whys, "website", 28, "You said you want people to visit a page.");
      add(scores, whys, "menu", 12, "Menus and landing pages are still URL QRs.");
      break;
    case "order_or_buy":
      add(scores, whys, "menu", 26, "Ordering flows usually start from a menu or catalog URL.");
      add(scores, whys, "store", 26, "Product and checkout links match “order or buy”.");
      add(scores, whys, "whatsapp", 10, "Some businesses take orders over WhatsApp.");
      break;
    case "book":
      add(scores, whys, "booking", 36, "You want people to book — a booking URL is the direct path.");
      add(scores, whys, "website", 10, "Sometimes booking lives on the main site.");
      break;
    case "contact_me":
      add(scores, whys, "phone", 28, "You asked for contact — a call QR removes dialing friction.");
      add(scores, whys, "email", 22, "Email drafts capture longer inquiries.");
      add(scores, whys, "vcard", 16, "A vCard saves every channel at once.");
      break;
    case "message_chat":
      add(scores, whys, "whatsapp", 34, "You want chat — WhatsApp is the most common business messenger QR.");
      add(scores, whys, "sms", 22, "SMS works when WhatsApp isn’t available.");
      break;
    case "join_wifi":
      add(scores, whys, "wifi", 40, "You explicitly want guests to join Wi‑Fi.");
      break;
    case "leave_review":
      add(scores, whys, "google_review", 40, "You want reviews — a Google Review link is purpose-built for that.");
      break;
    case "save_contact":
      add(scores, whys, "vcard", 40, "You want people to save your contact — that’s a vCard QR.");
      break;
  }

  // --- Goal ---
  switch (goal) {
    case "more_sales":
      add(scores, whys, "menu", 14, "Sales goals favor order/menu destinations.");
      add(scores, whys, "store", 14, "Sales goals favor product and checkout links.");
      add(scores, whys, "booking", 10, "Bookings often equal revenue.");
      break;
    case "foot_traffic":
      add(scores, whys, "google_review", 12, "Strong ratings pull more local visits.");
      add(scores, whys, "wifi", 10, "In-venue convenience encourages longer stays.");
      add(scores, whys, "social", 8, "Social proof brings people through the door.");
      break;
    case "more_reviews":
      add(scores, whys, "google_review", 30, "Your goal is more reviews.");
      break;
    case "more_leads":
      add(scores, whys, "whatsapp", 14, "Chat QRs capture warm leads quickly.");
      add(scores, whys, "vcard", 12, "Contact cards feed your pipeline.");
      add(scores, whys, "email", 10, "Email drafts create trackable inquiries.");
      add(scores, whys, "phone", 8, "Call links create high-intent leads.");
      break;
    case "convenience":
      add(scores, whys, "wifi", 16, "Wi‑Fi QRs remove the most common guest friction.");
      add(scores, whys, "menu", 10, "Self-serve menus reduce waiting.");
      break;
    case "brand_awareness":
      add(scores, whys, "social", 18, "Social profile QRs grow recognition.");
      add(scores, whys, "website", 12, "A homepage QR reinforces the brand destination.");
      break;
  }

  // --- Location / reviews / whatsapp flags ---
  if (location === "yes") {
    add(scores, whys, "wifi", 16, "You have a physical location — guest Wi‑Fi is high utility.");
    add(scores, whys, "google_review", 10, "Physical locations benefit most from map reviews.");
  } else if (location === "no") {
    add(scores, whys, "website", 10, "Without a storefront, a strong web destination matters more.");
    add(scores, whys, "store", 8, "Online destinations replace the aisle.");
    // Soften wifi if no location
    if (scores.wifi) scores.wifi -= 12;
  }

  if (reviews === "yes") {
    add(scores, whys, "google_review", 32, "You said you want reviews.");
  } else if (reviews === "no" && scores.google_review) {
    scores.google_review -= 20;
  }

  if (whatsapp === "yes") {
    add(scores, whys, "whatsapp", 34, "You want more WhatsApp messages.");
  } else if (whatsapp === "no" && scores.whatsapp) {
    scores.whatsapp -= 22;
  }

  const ranked = (Object.keys(scores) as RecommendationId[])
    .map((id) => ({ id, score: scores[id] ?? 0 }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RECOMMENDATIONS);

  // Guarantee at least one recommendation
  if (ranked.length === 0) {
    ranked.push({ id: "website", score: 1 });
    whys.website = [
      "A website QR is a safe default when answers don’t strongly favor another type.",
    ];
  }

  return ranked.map(({ id, score }) => {
    const base = RECOMMENDATION_CATALOG[id];
    const reasons = whys[id] ?? [];
    return {
      id,
      title: base.title,
      shortTitle: base.shortTitle,
      summary: base.summary,
      why: reasons.slice(0, 3).join(" "),
      contentType: base.contentType,
      templateId: base.templateId,
      tip: base.tip,
      score,
      tags: base.tags,
    };
  });
}

/** Summarize answers for assistant chat copy */
export function summarizeAnswers(answers: AssistantAnswers): string {
  const parts: string[] = [];
  if (answers.business) parts.push(`business=${answers.business}`);
  if (answers.action) parts.push(`action=${answers.action}`);
  if (answers.goal) parts.push(`goal=${answers.goal}`);
  if (answers.location) parts.push(`location=${answers.location}`);
  if (answers.reviews) parts.push(`reviews=${answers.reviews}`);
  if (answers.whatsapp) parts.push(`whatsapp=${answers.whatsapp}`);
  return parts.join(", ");
}
