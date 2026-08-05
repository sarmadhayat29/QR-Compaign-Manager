import type {
  EmailFields,
  PhoneFields,
  QrContentType,
  QrFieldMap,
  SmsFields,
  TextFields,
  UrlFields,
  VCardFields,
  WifiFields,
} from "./types";

export interface PayloadResult {
  content: string;
  error: string | null;
}

function escapeWifiValue(value: string): string {
  return value.replace(/([\\;,:"])/g, "\\$1");
}

function escapeVCard(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function buildUrl(fields: UrlFields): PayloadResult {
  const raw = fields.url.trim();
  if (!raw) {
    return { content: "", error: null };
  }
  if (raw === "https://" || raw === "http://") {
    return { content: "", error: "Enter a destination URL." };
  }
  try {
    const withProtocol = /^[a-z][a-z0-9+.-]*:/i.test(raw)
      ? raw
      : `https://${raw}`;
    const url = new URL(withProtocol);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return { content: "", error: "Only http and https URLs are supported." };
    }
    return { content: url.toString(), error: null };
  } catch {
    return { content: "", error: "Enter a valid URL." };
  }
}

function buildText(fields: TextFields): PayloadResult {
  const text = fields.text.trim();
  if (!text) return { content: "", error: null };
  if (text.length > 2000) {
    return { content: "", error: "Text must be 2000 characters or fewer." };
  }
  return { content: text, error: null };
}

function buildEmail(fields: EmailFields): PayloadResult {
  const to = fields.to.trim();
  if (!to) return { content: "", error: null };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return { content: "", error: "Enter a valid email address." };
  }
  const params = new URLSearchParams();
  if (fields.subject.trim()) params.set("subject", fields.subject.trim());
  if (fields.body.trim()) params.set("body", fields.body.trim());
  const qs = params.toString();
  return {
    content: qs ? `mailto:${to}?${qs}` : `mailto:${to}`,
    error: null,
  };
}

function buildPhone(fields: PhoneFields): PayloadResult {
  const phone = fields.phone.trim();
  if (!phone) return { content: "", error: null };
  if (!/^[+\d][\d\s().-]{2,}$/.test(phone)) {
    return { content: "", error: "Enter a valid phone number." };
  }
  const digits = phone.replace(/[^\d+]/g, "");
  return { content: `tel:${digits}`, error: null };
}

function buildSms(fields: SmsFields): PayloadResult {
  const phone = fields.phone.trim();
  if (!phone) return { content: "", error: null };
  if (!/^[+\d][\d\s().-]{2,}$/.test(phone)) {
    return { content: "", error: "Enter a valid phone number." };
  }
  const digits = phone.replace(/[^\d+]/g, "");
  const message = fields.message.trim();
  if (message) {
    return {
      content: `sms:${digits}?body=${encodeURIComponent(message)}`,
      error: null,
    };
  }
  return { content: `sms:${digits}`, error: null };
}

function buildWifi(fields: WifiFields): PayloadResult {
  const ssid = fields.ssid.trim();
  if (!ssid) return { content: "", error: null };
  if (fields.encryption !== "nopass" && !fields.password) {
    return { content: "", error: "Enter the WiFi password." };
  }
  const enc = fields.encryption === "nopass" ? "nopass" : fields.encryption;
  const pass =
    fields.encryption === "nopass"
      ? ""
      : `P:${escapeWifiValue(fields.password)};`;
  const hidden = fields.hidden ? "H:true;" : "";
  return {
    content: `WIFI:T:${enc};S:${escapeWifiValue(ssid)};${pass}${hidden};`,
    error: null,
  };
}

function buildVCard(fields: VCardFields): PayloadResult {
  const first = fields.firstName.trim();
  const last = fields.lastName.trim();
  if (!first && !last) {
    return { content: "", error: null };
  }
  const fullName = [first, last].filter(Boolean).join(" ");
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${escapeVCard(last)};${escapeVCard(first)};;;`,
    `FN:${escapeVCard(fullName)}`,
  ];
  if (fields.organization.trim()) {
    lines.push(`ORG:${escapeVCard(fields.organization.trim())}`);
  }
  if (fields.title.trim()) {
    lines.push(`TITLE:${escapeVCard(fields.title.trim())}`);
  }
  if (fields.phone.trim()) {
    lines.push(`TEL;TYPE=CELL:${escapeVCard(fields.phone.trim())}`);
  }
  if (fields.email.trim()) {
    lines.push(`EMAIL:${escapeVCard(fields.email.trim())}`);
  }
  if (fields.website.trim()) {
    lines.push(`URL:${escapeVCard(fields.website.trim())}`);
  }
  const adrParts = [
    "",
    "",
    fields.street.trim(),
    fields.city.trim(),
    fields.region.trim(),
    fields.postalCode.trim(),
    fields.country.trim(),
  ];
  if (adrParts.slice(2).some(Boolean)) {
    lines.push(`ADR:${adrParts.map(escapeVCard).join(";")}`);
  }
  lines.push("END:VCARD");
  return { content: lines.join("\n"), error: null };
}

export function buildQrPayload<T extends QrContentType>(
  type: T,
  fields: QrFieldMap[T],
): PayloadResult {
  switch (type) {
    case "url":
      return buildUrl(fields as UrlFields);
    case "text":
      return buildText(fields as TextFields);
    case "email":
      return buildEmail(fields as EmailFields);
    case "phone":
      return buildPhone(fields as PhoneFields);
    case "sms":
      return buildSms(fields as SmsFields);
    case "wifi":
      return buildWifi(fields as WifiFields);
    case "vcard":
      return buildVCard(fields as VCardFields);
    default: {
      const _exhaustive: never = type;
      return { content: "", error: `Unsupported type: ${_exhaustive}` };
    }
  }
}
