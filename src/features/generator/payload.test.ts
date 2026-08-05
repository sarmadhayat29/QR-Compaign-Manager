import { describe, expect, it } from "vitest";
import { buildQrPayload } from "./payload";

describe("buildQrPayload", () => {
  it("builds https URLs and adds protocol when missing", () => {
    expect(buildQrPayload("url", { url: "https://example.com/x" }).content).toBe(
      "https://example.com/x",
    );
    expect(buildQrPayload("url", { url: "example.com" }).content).toBe(
      "https://example.com/",
    );
  });

  it("rejects empty URL stubs but treats blank as waiting", () => {
    expect(buildQrPayload("url", { url: "" }).error).toBeNull();
    expect(buildQrPayload("url", { url: "https://" }).error).toMatch(/url/i);
  });

  it("builds mailto with subject and body", () => {
    const { content, error } = buildQrPayload("email", {
      to: "hi@example.com",
      subject: "Hello",
      body: "World",
    });
    expect(error).toBeNull();
    expect(content).toContain("mailto:hi@example.com?");
    expect(content).toContain("subject=Hello");
    expect(content).toContain("body=World");
  });

  it("builds tel and sms payloads", () => {
    expect(buildQrPayload("phone", { phone: "+1 (555) 010-1234" }).content).toBe(
      "tel:+15550101234",
    );
    expect(
      buildQrPayload("sms", { phone: "+15550101234", message: "Hi there" }).content,
    ).toBe("sms:+15550101234?body=Hi%20there");
  });

  it("builds WIFI strings and escapes special chars", () => {
    const { content, error } = buildQrPayload("wifi", {
      ssid: "Cafe;Net",
      password: "p@ss;1",
      encryption: "WPA",
      hidden: false,
    });
    expect(error).toBeNull();
    expect(content).toBe("WIFI:T:WPA;S:Cafe\\;Net;P:p@ss\\;1;;");
  });

  it("requires password unless nopass", () => {
    expect(
      buildQrPayload("wifi", {
        ssid: "Open",
        password: "",
        encryption: "WPA",
        hidden: false,
      }).error,
    ).toMatch(/password/i);
    expect(
      buildQrPayload("wifi", {
        ssid: "Open",
        password: "",
        encryption: "nopass",
        hidden: true,
      }).content,
    ).toBe("WIFI:T:nopass;S:Open;H:true;;");
  });

  it("builds vCard 3.0", () => {
    const { content, error } = buildQrPayload("vcard", {
      firstName: "Ada",
      lastName: "Lovelace",
      organization: "Analytical Engines",
      title: "Mathematician",
      phone: "+15550101",
      email: "ada@example.com",
      website: "https://example.com",
      street: "1 Computation Way",
      city: "London",
      region: "",
      postalCode: "",
      country: "UK",
    });
    expect(error).toBeNull();
    expect(content).toContain("BEGIN:VCARD");
    expect(content).toContain("FN:Ada Lovelace");
    expect(content).toContain("ORG:Analytical Engines");
    expect(content).toContain("END:VCARD");
  });

  it("treats blank text as waiting", () => {
    expect(buildQrPayload("text", { text: "  " }).error).toBeNull();
    expect(buildQrPayload("text", { text: "  " }).content).toBe("");
  });
});
