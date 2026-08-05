import type {
  AssistantQuestion,
  BusinessTypeId,
  DesiredActionId,
  GoalId,
  RecommendationId,
} from "./types";
import type { QrContentType } from "@/features/generator/types";

export const BUSINESS_OPTIONS: {
  id: BusinessTypeId;
  label: string;
  description: string;
}[] = [
  { id: "restaurant", label: "Restaurant", description: "Dining, takeout, hospitality" },
  { id: "cafe", label: "Cafe / coffee shop", description: "Counter service & Wi‑Fi" },
  { id: "retail", label: "Retail / store", description: "Physical or pop-up shop" },
  { id: "online", label: "Online store", description: "Ecommerce & packaging" },
  { id: "freelancer", label: "Freelancer", description: "Solo services & portfolio" },
  { id: "gym", label: "Gym / studio", description: "Fitness & classes" },
  { id: "real_estate", label: "Real estate", description: "Listings & open houses" },
  { id: "school", label: "School / education", description: "Campus & classroom" },
  { id: "event", label: "Event / venue", description: "Tickets, agendas, Wi‑Fi" },
  { id: "other", label: "Something else", description: "We’ll keep recommendations general" },
];

export const ACTION_OPTIONS: {
  id: DesiredActionId;
  label: string;
  description: string;
}[] = [
  { id: "visit_page", label: "Visit a page", description: "Website, menu, or profile" },
  { id: "order_or_buy", label: "Order or buy", description: "Checkout, menu, or catalog" },
  { id: "book", label: "Book or reserve", description: "Appointments & tables" },
  { id: "contact_me", label: "Call or email me", description: "Direct contact" },
  { id: "message_chat", label: "Chat / message", description: "WhatsApp, SMS, DMs" },
  { id: "join_wifi", label: "Join Wi‑Fi", description: "Guest network" },
  { id: "leave_review", label: "Leave a review", description: "Google / maps rating" },
  { id: "save_contact", label: "Save my contact", description: "vCard on their phone" },
];

export const GOAL_OPTIONS: {
  id: GoalId;
  label: string;
  description: string;
}[] = [
  { id: "more_sales", label: "More sales", description: "Orders and conversions" },
  { id: "foot_traffic", label: "More foot traffic", description: "Visits in person" },
  { id: "more_reviews", label: "More reviews", description: "Social proof" },
  { id: "more_leads", label: "More leads", description: "Inquiries & follow-ups" },
  { id: "convenience", label: "Convenience", description: "Make scanning effortless" },
  { id: "brand_awareness", label: "Brand awareness", description: "Recognition & share" },
];

export const YES_NO_OPTIONS = [
  { id: "yes", label: "Yes", description: undefined as string | undefined },
  { id: "no", label: "No", description: undefined as string | undefined },
];

/** Catalog of recommendable QR “products”. Easy to extend; LLM can pick from same IDs. */
export const RECOMMENDATION_CATALOG: Record<
  RecommendationId,
  {
    title: string;
    shortTitle: string;
    summary: string;
    contentType: QrContentType;
    templateId?: string;
    tip: string;
    tags: string[];
  }
> = {
  menu: {
    title: "Menu QR",
    shortTitle: "Menu",
    summary: "Open your digital menu or ordering page in one scan.",
    contentType: "url",
    templateId: "restaurant",
    tip: "Paste your menu or ordering URL (Google Doc, PDF, or site).",
    tags: ["hospitality", "url", "sales"],
  },
  website: {
    title: "Website QR",
    shortTitle: "Website",
    summary: "Send people to your homepage, landing page, or campaign URL.",
    contentType: "url",
    tip: "Use your main site or a campaign landing page.",
    tags: ["url", "awareness"],
  },
  whatsapp: {
    title: "WhatsApp QR",
    shortTitle: "WhatsApp",
    summary: "Start a WhatsApp chat with a pre-filled greeting.",
    contentType: "url",
    tip: "Use https://wa.me/15551234567?text=Hi%20there (include country code).",
    tags: ["chat", "leads", "url"],
  },
  google_review: {
    title: "Google Review QR",
    shortTitle: "Reviews",
    summary: "Open your Google review form so happy guests can rate you fast.",
    contentType: "url",
    tip: "Paste your Google “Write a review” short link from Google Business Profile.",
    tags: ["reviews", "url", "local"],
  },
  wifi: {
    title: "Wi‑Fi QR",
    shortTitle: "Wi‑Fi",
    summary: "Guests join your network without typing the password.",
    contentType: "wifi",
    templateId: "cafe",
    tip: "Enter SSID, password, and encryption (usually WPA).",
    tags: ["location", "convenience", "wifi"],
  },
  vcard: {
    title: "Contact card QR",
    shortTitle: "Contact",
    summary: "Share a vCard with name, phone, email, and company.",
    contentType: "vcard",
    templateId: "business",
    tip: "Fill your name and at least one phone or email.",
    tags: ["leads", "vcard"],
  },
  phone: {
    title: "Call QR",
    shortTitle: "Call",
    summary: "One scan dials your business line.",
    contentType: "phone",
    tip: "Use a full number with country code when possible.",
    tags: ["contact", "phone"],
  },
  sms: {
    title: "SMS QR",
    shortTitle: "SMS",
    summary: "Open a text with a starter message ready to send.",
    contentType: "sms",
    tip: "Add your number and a short prompt like “I’d like to book…”.",
    tags: ["chat", "sms", "leads"],
  },
  email: {
    title: "Email QR",
    shortTitle: "Email",
    summary: "Open a draft email to your inbox with subject/body.",
    contentType: "email",
    tip: "Set a clear subject so inquiries stay organized.",
    tags: ["contact", "email", "leads"],
  },
  booking: {
    title: "Booking QR",
    shortTitle: "Booking",
    summary: "Link to Calendly, OpenTable, or your reservation page.",
    contentType: "url",
    tip: "Paste your booking or reservation URL.",
    tags: ["book", "url", "sales"],
  },
  social: {
    title: "Social profile QR",
    shortTitle: "Social",
    summary: "Point scanners to Instagram, TikTok, or a link-in-bio.",
    contentType: "url",
    templateId: "social-media",
    tip: "Use your profile URL or Linktree.",
    tags: ["awareness", "url"],
  },
  store: {
    title: "Store / product QR",
    shortTitle: "Shop",
    summary: "Send people to a product, collection, or checkout page.",
    contentType: "url",
    templateId: "online-store",
    tip: "Paste a product or collection URL.",
    tags: ["sales", "url", "retail"],
  },
};

export const QUESTIONS: Record<
  AssistantQuestion["id"],
  Omit<AssistantQuestion, "options"> & { options: { id: string; label: string; description?: string }[] }
> = {
  business: {
    id: "business",
    prompt: "What type of business do you own?",
    helper: "Pick the closest match — we’ll tailor QR ideas from there.",
    options: BUSINESS_OPTIONS,
  },
  action: {
    id: "action",
    prompt: "What do you want people to do after they scan?",
    helper: "Choose the primary action. You can still create other codes later.",
    options: ACTION_OPTIONS,
  },
  goal: {
    id: "goal",
    prompt: "What is your main goal?",
    helper: "This helps us prioritize which QR types matter most.",
    options: GOAL_OPTIONS,
  },
  location: {
    id: "location",
    prompt: "Do you have a physical location?",
    helper: "Stores, restaurants, studios, offices — anywhere people stand with a phone.",
    options: YES_NO_OPTIONS,
  },
  reviews: {
    id: "reviews",
    prompt: "Do you want more reviews?",
    helper: "We’ll include a Google Review QR when it fits.",
    options: YES_NO_OPTIONS,
  },
  whatsapp: {
    id: "whatsapp",
    prompt: "Do you want more WhatsApp messages?",
    helper: "Great for quick questions, orders, and booking follow-ups.",
    options: YES_NO_OPTIONS,
  },
};

export const QUESTION_ORDER: AssistantQuestion["id"][] = [
  "business",
  "action",
  "goal",
  "location",
  "reviews",
  "whatsapp",
];
