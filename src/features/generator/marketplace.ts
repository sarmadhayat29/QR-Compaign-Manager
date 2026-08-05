import type { LucideIcon } from "lucide-react";
import {
  Briefcase,
  Calendar,
  Coffee,
  Dumbbell,
  GraduationCap,
  Home,
  Laptop,
  ShoppingBag,
  Share2,
  UtensilsCrossed,
} from "lucide-react";
import {
  QR_CONTENT_TYPE_LABELS,
  type QrContentType,
} from "./types";

export interface MarketplaceTemplate {
  id: string;
  name: string;
  description: string;
  icon: LucideIcon;
  /** Accent used for the card icon wash — CSS color token or mix-friendly hex */
  accent: string;
  recommendedTypes: readonly QrContentType[];
  /** Short guidance shown in the wizard after a type is chosen */
  tips: Partial<Record<QrContentType, string>>;
}

export const MARKETPLACE_TEMPLATES: readonly MarketplaceTemplate[] = [
  {
    id: "restaurant",
    name: "Restaurant",
    description:
      "Menus, reservations, and guest Wi‑Fi — codes guests actually scan at the table.",
    icon: UtensilsCrossed,
    accent: "#c45c26",
    recommendedTypes: ["url", "wifi", "phone", "vcard"],
    tips: {
      url: "Link to your digital menu, booking page, or Google listing.",
      wifi: "Encode the dining-room network so guests join without asking staff.",
      phone: "One scan to call reservations or takeout.",
      vcard: "Share the restaurant contact card for events and catering.",
    },
  },
  {
    id: "cafe",
    name: "Cafe",
    description:
      "Wi‑Fi, loyalty pages, and social links for counter and table tents.",
    icon: Coffee,
    accent: "#6b4f3a",
    recommendedTypes: ["wifi", "url", "phone", "sms"],
    tips: {
      wifi: "Guest network SSID and password — perfect for a table tent.",
      url: "Point to your menu, Instagram, or rewards signup.",
      phone: "Let regulars call ahead for pickup.",
      sms: "Pre-fill a text to place a mobile order.",
    },
  },
  {
    id: "business",
    name: "Business",
    description:
      "Professional contact cards, website, and email drafts for print and email signatures.",
    icon: Briefcase,
    accent: "#1b7a4e",
    recommendedTypes: ["vcard", "url", "email", "phone"],
    tips: {
      vcard: "Name, title, company, phone, and email in one scannable card.",
      url: "Link to your site, pitch deck, or calendar booking page.",
      email: "Pre-fill subject and body for sales or support inquiries.",
      phone: "Direct dial for reception or your mobile line.",
    },
  },
  {
    id: "freelancer",
    name: "Freelancer",
    description:
      "Portfolio, booking, and contact details for business cards and proposals.",
    icon: Laptop,
    accent: "#3f5c52",
    recommendedTypes: ["url", "vcard", "email", "phone"],
    tips: {
      url: "Portfolio, Linktree, or Calendly — one code for every touchpoint.",
      vcard: "Hand off your full contact details after a meetup.",
      email: "Start a project inquiry with a ready subject line.",
      phone: "Make it easy to call when email is too slow.",
    },
  },
  {
    id: "school",
    name: "School",
    description:
      "Classroom resources, parent links, and campus Wi‑Fi without reprinting flyers.",
    icon: GraduationCap,
    accent: "#2f6fed",
    recommendedTypes: ["url", "wifi", "text", "email"],
    tips: {
      url: "Syllabus, LMS, or parent portal — update the page, keep the print.",
      wifi: "Guest or classroom network for devices on day one.",
      text: "Room codes, homework shortlinks, or instructions.",
      email: "Pre-addressed messages to teachers or the office.",
    },
  },
  {
    id: "event",
    name: "Event",
    description:
      "Tickets, agendas, check-in Wi‑Fi, and organizer contacts for venues and badges.",
    icon: Calendar,
    accent: "#b45309",
    recommendedTypes: ["url", "wifi", "text", "vcard"],
    tips: {
      url: "Ticket page, livestream, or agenda that can change until showtime.",
      wifi: "Venue guest Wi‑Fi for attendees and vendors.",
      text: "Session codes, room numbers, or short announcements.",
      vcard: "Organizer or speaker contact on badges and posters.",
    },
  },
  {
    id: "gym",
    name: "Gym",
    description:
      "Class schedules, membership signup, and front-desk contact for the floor.",
    icon: Dumbbell,
    accent: "#dc2626",
    recommendedTypes: ["url", "phone", "wifi", "vcard"],
    tips: {
      url: "Class schedule, app download, or membership signup.",
      phone: "Front desk or trainer direct line.",
      wifi: "Member Wi‑Fi in the lobby or locker area.",
      vcard: "Trainer or studio contact for referrals.",
    },
  },
  {
    id: "real-estate",
    name: "Real Estate",
    description:
      "Listing pages, agent cards, and quick-call codes for yard signs and flyers.",
    icon: Home,
    accent: "#0f766e",
    recommendedTypes: ["url", "phone", "vcard", "sms"],
    tips: {
      url: "Listing detail, virtual tour, or open-house RSVP.",
      phone: "Call the listing agent from the curb.",
      vcard: "Full agent card for open houses and networking.",
      sms: "Pre-fill “Interested in [address]” for faster follow-up.",
    },
  },
  {
    id: "online-store",
    name: "Online Store",
    description:
      "Product pages, support email, and store contact for packaging and ads.",
    icon: ShoppingBag,
    accent: "#7c3aed",
    recommendedTypes: ["url", "email", "phone", "sms"],
    tips: {
      url: "Product, collection, or checkout — ideal for packaging inserts.",
      email: "Support inbox with a pre-filled order-help subject.",
      phone: "Customer service line for high-touch orders.",
      sms: "Text-to-order or status updates for local shops.",
    },
  },
  {
    id: "social-media",
    name: "Social Media",
    description:
      "Profile links and bio shortcuts for posters, packaging, and stage screens.",
    icon: Share2,
    accent: "#db2777",
    recommendedTypes: ["url", "text", "vcard", "email"],
    tips: {
      url: "Profile, Link-in-bio, or latest campaign landing page.",
      text: "Handle, hashtag, or short promo code.",
      vcard: "Creator or brand contact for collabs.",
      email: "Press or partnership inquiries, ready to send.",
    },
  },
] as const;

export function getMarketplaceTemplate(
  id: string,
): MarketplaceTemplate | undefined {
  return MARKETPLACE_TEMPLATES.find((t) => t.id === id);
}

export function labelForTypes(types: readonly QrContentType[]): string {
  return types.map((t) => QR_CONTENT_TYPE_LABELS[t]).join(", ");
}

export const SELECT_QR_TYPE_EVENT = "vyru:select-qr-type";

export type SelectQrTypeDetail =
  | QrContentType
  | {
      type: QrContentType;
      templateId?: string;
    };

export function openGeneratorWithType(
  type: QrContentType,
  templateId?: string,
) {
  window.dispatchEvent(
    new CustomEvent(SELECT_QR_TYPE_EVENT, {
      detail: templateId ? { type, templateId } : type,
    }),
  );
  const el = document.getElementById("generator");
  el?.scrollIntoView({ behavior: "smooth", block: "start" });
}
