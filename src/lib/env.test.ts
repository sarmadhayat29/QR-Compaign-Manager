import { afterEach, describe, expect, it } from "vitest";
import { getPublicAppUrl } from "@/lib/env";

describe("getPublicAppUrl", () => {
  const original = {
    app: process.env.NEXT_PUBLIC_APP_URL,
    production: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    deployment: process.env.VERCEL_URL,
  };

  afterEach(() => {
    process.env.NEXT_PUBLIC_APP_URL = original.app;
    process.env.VERCEL_PROJECT_PRODUCTION_URL = original.production;
    process.env.VERCEL_URL = original.deployment;
  });

  it("prefers NEXT_PUBLIC_APP_URL", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://vyru.example/";
    process.env.VERCEL_URL = "ignored.vercel.app";
    expect(getPublicAppUrl()).toBe("https://vyru.example");
  });

  it("uses the Vercel production domain when the public URL is unset", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "qr-compaign-manager.vercel.app";
    expect(getPublicAppUrl()).toBe("https://qr-compaign-manager.vercel.app");
  });
});
