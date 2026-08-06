"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type {
  QrContentType,
  QrFieldMap,
  WifiEncryption,
} from "../types";

interface ContentFieldsProps {
  type: QrContentType;
  fields: QrFieldMap[QrContentType];
  onPatch: <T extends QrContentType>(patch: Partial<QrFieldMap[T]>) => void;
  invalid: boolean;
  errorId?: string;
}

export function ContentFields({
  type,
  fields,
  onPatch,
  invalid,
  errorId,
}: ContentFieldsProps) {
  switch (type) {
    case "url": {
      const f = fields as QrFieldMap["url"];
      return (
        <div className="space-y-2">
          <Label htmlFor="qr-url">Website URL</Label>
          <Input
            id="qr-url"
            type="url"
            inputMode="url"
            placeholder="https://example.com"
            value={f.url}
            aria-invalid={invalid}
            aria-describedby={errorId}
            onChange={(e) => onPatch({ url: e.target.value })}
            autoComplete="url"
          />
        </div>
      );
    }
    case "text": {
      const f = fields as QrFieldMap["text"];
      return (
        <div className="space-y-2">
          <Label htmlFor="qr-text">Text</Label>
          <Textarea
            id="qr-text"
            placeholder="Any plain text…"
            value={f.text}
            aria-invalid={invalid}
            aria-describedby={errorId}
            onChange={(e) => onPatch({ text: e.target.value })}
            rows={4}
          />
        </div>
      );
    }
    case "email": {
      const f = fields as QrFieldMap["email"];
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="qr-email-to">To</Label>
            <Input
              id="qr-email-to"
              type="email"
              placeholder="hello@company.com"
              value={f.to}
              aria-invalid={invalid}
              aria-describedby={errorId}
              onChange={(e) => onPatch({ to: e.target.value })}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="qr-email-subject">Subject</Label>
            <Input
              id="qr-email-subject"
              value={f.subject}
              onChange={(e) => onPatch({ subject: e.target.value })}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="qr-email-body">Body</Label>
            <Textarea
              id="qr-email-body"
              value={f.body}
              onChange={(e) => onPatch({ body: e.target.value })}
              rows={3}
            />
          </div>
        </div>
      );
    }
    case "phone": {
      const f = fields as QrFieldMap["phone"];
      return (
        <div className="space-y-2">
          <Label htmlFor="qr-phone">Phone number</Label>
          <Input
            id="qr-phone"
            type="tel"
            placeholder="+1 555 010 1234"
            value={f.phone}
            aria-invalid={invalid}
            aria-describedby={errorId}
            onChange={(e) => onPatch({ phone: e.target.value })}
          />
        </div>
      );
    }
    case "sms": {
      const f = fields as QrFieldMap["sms"];
      return (
        <div className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="qr-sms-phone">Phone number</Label>
            <Input
              id="qr-sms-phone"
              type="tel"
              placeholder="+1 555 010 1234"
              value={f.phone}
              aria-invalid={invalid}
              aria-describedby={errorId}
              onChange={(e) => onPatch({ phone: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="qr-sms-message">Message</Label>
            <Textarea
              id="qr-sms-message"
              value={f.message}
              onChange={(e) => onPatch({ message: e.target.value })}
              rows={3}
            />
          </div>
        </div>
      );
    }
    case "wifi": {
      const f = fields as QrFieldMap["wifi"];
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="qr-wifi-ssid">Network name (SSID)</Label>
            <Input
              id="qr-wifi-ssid"
              value={f.ssid}
              aria-invalid={invalid}
              aria-describedby={errorId}
              onChange={(e) => onPatch({ ssid: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Encryption</Label>
            <Select
              value={f.encryption}
              onValueChange={(v) =>
                onPatch({ encryption: (v ?? "WPA") as WifiEncryption })
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="WPA">WPA / WPA2</SelectItem>
                <SelectItem value="WEP">WEP</SelectItem>
                <SelectItem value="nopass">None</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="qr-wifi-pass">Password</Label>
            <Input
              id="qr-wifi-pass"
              type="password"
              value={f.password}
              disabled={f.encryption === "nopass"}
              aria-invalid={invalid}
              aria-describedby={errorId}
              onChange={(e) => onPatch({ password: e.target.value })}
            />
          </div>
          <div className="flex items-center gap-2 sm:col-span-2">
            <Switch
              checked={f.hidden}
              onCheckedChange={(checked) => onPatch({ hidden: checked })}
              id="qr-wifi-hidden"
            />
            <Label htmlFor="qr-wifi-hidden" className="font-normal">
              Hidden network
            </Label>
          </div>
        </div>
      );
    }
    case "vcard": {
      const f = fields as QrFieldMap["vcard"];
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            id="vc-first"
            label="First name"
            value={f.firstName}
            invalid={invalid}
            errorId={errorId}
            onChange={(v) => onPatch({ firstName: v })}
          />
          <Field
            id="vc-last"
            label="Last name"
            value={f.lastName}
            onChange={(v) => onPatch({ lastName: v })}
          />
          <Field
            id="vc-org"
            label="Organization"
            value={f.organization}
            onChange={(v) => onPatch({ organization: v })}
          />
          <Field
            id="vc-title"
            label="Title"
            value={f.title}
            onChange={(v) => onPatch({ title: v })}
          />
          <Field
            id="vc-phone"
            label="Phone"
            value={f.phone}
            onChange={(v) => onPatch({ phone: v })}
          />
          <Field
            id="vc-email"
            label="Email"
            value={f.email}
            onChange={(v) => onPatch({ email: v })}
          />
          <div className="space-y-2 sm:col-span-2">
            <Field
              id="vc-web"
              label="Website"
              value={f.website}
              onChange={(v) => onPatch({ website: v })}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Field
              id="vc-street"
              label="Street"
              value={f.street}
              onChange={(v) => onPatch({ street: v })}
            />
          </div>
          <Field
            id="vc-city"
            label="City"
            value={f.city}
            onChange={(v) => onPatch({ city: v })}
          />
          <Field
            id="vc-region"
            label="State / region"
            value={f.region}
            onChange={(v) => onPatch({ region: v })}
          />
          <Field
            id="vc-postal"
            label="Postal code"
            value={f.postalCode}
            onChange={(v) => onPatch({ postalCode: v })}
          />
          <Field
            id="vc-country"
            label="Country"
            value={f.country}
            onChange={(v) => onPatch({ country: v })}
          />
        </div>
      );
    }
    default:
      return null;
  }
}

function Field({
  id,
  label,
  value,
  onChange,
  invalid,
  errorId,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
  errorId?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        aria-invalid={invalid}
        aria-describedby={errorId}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
