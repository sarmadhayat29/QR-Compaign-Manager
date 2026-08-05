import type { QrErrorCorrectionLevel } from "@/lib/qr";

export const QR_CONTENT_TYPES = [
  "url",
  "text",
  "email",
  "phone",
  "sms",
  "wifi",
  "vcard",
] as const;

export type QrContentType = (typeof QR_CONTENT_TYPES)[number];

export const QR_CONTENT_TYPE_LABELS: Record<QrContentType, string> = {
  url: "URL",
  text: "Text",
  email: "Email",
  phone: "Phone",
  sms: "SMS",
  wifi: "WiFi",
  vcard: "vCard",
};

export type WifiEncryption = "WPA" | "WEP" | "nopass";

export interface UrlFields {
  url: string;
}

export interface TextFields {
  text: string;
}

export interface EmailFields {
  to: string;
  subject: string;
  body: string;
}

export interface PhoneFields {
  phone: string;
}

export interface SmsFields {
  phone: string;
  message: string;
}

export interface WifiFields {
  ssid: string;
  password: string;
  encryption: WifiEncryption;
  hidden: boolean;
}

export interface VCardFields {
  firstName: string;
  lastName: string;
  organization: string;
  title: string;
  phone: string;
  email: string;
  website: string;
  street: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
}

export type QrFieldMap = {
  url: UrlFields;
  text: TextFields;
  email: EmailFields;
  phone: PhoneFields;
  sms: SmsFields;
  wifi: WifiFields;
  vcard: VCardFields;
};

export type QrBodyStyle = "square" | "rounded" | "dots" | "diamond";
export type QrEyeStyle = "square" | "rounded" | "circle" | "leaf";
export type QrFrameStyle = "none" | "simple" | "badge" | "ticket";
export type QrGradientDirection =
  | "none"
  | "diagonal"
  | "horizontal"
  | "vertical"
  | "radial";
export type QrBackgroundStyle = "solid" | "gradient" | "transparent";

export interface QrStyleOptions {
  fgColor: string;
  bgColor: string;
  size: number;
  margin: number;
  errorCorrectionLevel: QrErrorCorrectionLevel;
  /** Second stop for module gradients */
  gradientColor: string;
  gradientDirection: QrGradientDirection;
  bodyStyle: QrBodyStyle;
  eyeStyle: QrEyeStyle;
  frameStyle: QrFrameStyle;
  frameColor: string;
  cornerRadius: number;
  backgroundStyle: QrBackgroundStyle;
  backgroundColor: string;
  backgroundGradientTo: string;
}

export const QR_COLOR_PRESETS = [
  { id: "ink", label: "Ink", fgColor: "#121816", bgColor: "#ffffff" },
  { id: "inverted", label: "Inverted", fgColor: "#ffffff", bgColor: "#121816" },
  { id: "soft", label: "Soft", fgColor: "#3f5c52", bgColor: "#f6f8f7" },
  { id: "fern", label: "Fern", fgColor: "#1b7a4e", bgColor: "#ffffff" },
  { id: "ocean", label: "Ocean", fgColor: "#0e7490", bgColor: "#ecfeff" },
  { id: "sunset", label: "Sunset", fgColor: "#c2410c", bgColor: "#fff7ed" },
] as const;

export const QR_GRADIENT_PRESETS = [
  {
    id: "fern-mist",
    label: "Fern mist",
    from: "#1b7a4e",
    to: "#0f766e",
    direction: "diagonal" as const,
  },
  {
    id: "midnight",
    label: "Midnight",
    from: "#0f172a",
    to: "#334155",
    direction: "vertical" as const,
  },
  {
    id: "coral",
    label: "Coral",
    from: "#ea580c",
    to: "#db2777",
    direction: "diagonal" as const,
  },
  {
    id: "violet",
    label: "Violet",
    from: "#6d28d9",
    to: "#2563eb",
    direction: "horizontal" as const,
  },
] as const;

export const DEFAULT_QR_STYLE: QrStyleOptions = {
  fgColor: "#121816",
  bgColor: "#ffffff",
  size: 512,
  margin: 2,
  errorCorrectionLevel: "M",
  gradientColor: "#1b7a4e",
  gradientDirection: "none",
  bodyStyle: "square",
  eyeStyle: "square",
  frameStyle: "none",
  frameColor: "#121816",
  cornerRadius: 0,
  backgroundStyle: "solid",
  backgroundColor: "#ffffff",
  backgroundGradientTo: "#e8f5ef",
};

export const QR_SIZE_PRESETS = [256, 512, 1024, 2048] as const;

export const QR_MARGIN_PRESETS = [
  { value: 1, label: "Tight" },
  { value: 2, label: "Standard" },
  { value: 4, label: "Wide" },
] as const;

export const QR_BODY_STYLES: { id: QrBodyStyle; label: string }[] = [
  { id: "square", label: "Square" },
  { id: "rounded", label: "Rounded" },
  { id: "dots", label: "Dots" },
  { id: "diamond", label: "Diamond" },
];

export const QR_EYE_STYLES: { id: QrEyeStyle; label: string }[] = [
  { id: "square", label: "Square" },
  { id: "rounded", label: "Rounded" },
  { id: "circle", label: "Circle" },
  { id: "leaf", label: "Leaf" },
];

export const QR_FRAME_STYLES: { id: QrFrameStyle; label: string }[] = [
  { id: "none", label: "None" },
  { id: "simple", label: "Simple" },
  { id: "badge", label: "Badge" },
  { id: "ticket", label: "Ticket" },
];

/** Merge partial / legacy history styles into a full designer style. */
export function normalizeQrStyle(
  partial?: Partial<QrStyleOptions> | null,
): QrStyleOptions {
  return { ...DEFAULT_QR_STYLE, ...partial };
}

export function emptyFieldsFor(type: QrContentType): QrFieldMap[QrContentType] {
  switch (type) {
    case "url":
      return { url: "" };
    case "text":
      return { text: "" };
    case "email":
      return { to: "", subject: "", body: "" };
    case "phone":
      return { phone: "" };
    case "sms":
      return { phone: "", message: "" };
    case "wifi":
      return { ssid: "", password: "", encryption: "WPA", hidden: false };
    case "vcard":
      return {
        firstName: "",
        lastName: "",
        organization: "",
        title: "",
        phone: "",
        email: "",
        website: "",
        street: "",
        city: "",
        region: "",
        postalCode: "",
        country: "",
      };
  }
}
