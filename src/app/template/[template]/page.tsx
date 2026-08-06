import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { SiteHeader } from "@/components/marketing/site-header";
import { TemplateCreator } from "@/features/generator/creator/template-creator";
import {
  CUSTOM_TEMPLATE_ID,
  getMarketplaceTemplate,
} from "@/features/generator/marketplace";
import {
  QR_CONTENT_TYPES,
  type QrContentType,
} from "@/features/generator/types";
import { APP_NAME } from "@/lib/constants";

interface PageProps {
  params: Promise<{ template: string }>;
  searchParams: Promise<{ type?: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { template: templateId } = await params;
  const template = getMarketplaceTemplate(templateId);
  const title = template ? `Create a ${template.name} QR` : "Create a QR code";
  return {
    title,
    description: template?.description ?? `Design and download a QR code with ${APP_NAME}.`,
  };
}

function resolveType(raw: string | undefined): QrContentType | undefined {
  if (raw && (QR_CONTENT_TYPES as readonly string[]).includes(raw)) {
    return raw as QrContentType;
  }
  return undefined;
}

export default async function TemplateCreatePage({
  params,
  searchParams,
}: PageProps) {
  const { template: templateId } = await params;
  const { type } = await searchParams;

  const isCustom = templateId === CUSTOM_TEMPLATE_ID;
  const template = isCustom ? null : getMarketplaceTemplate(templateId);
  if (!template && !isCustom) {
    notFound();
  }

  const requestedType = resolveType(type);
  const initialType: QrContentType =
    requestedType ?? template?.recommendedTypes[0] ?? "url";

  return (
    <div className="relative min-h-screen vyru-atmosphere">
      <div className="pointer-events-none absolute inset-0 vyru-grid" aria-hidden />
      <SiteHeader />

      <main className="relative mx-auto w-full max-w-6xl px-5 py-8 sm:px-6 sm:py-10">
        <div className="mb-6 max-w-2xl">
          <Link
            href="/#templates"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            All templates
          </Link>
          <p className="mt-3 text-xs font-semibold tracking-[0.16em] text-brand uppercase">
            {template ? `${template.name} template` : "QR generator"}
          </p>
          <h1 className="mt-1 font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
            Create your QR code
          </h1>
          <p className="mt-2 text-muted-foreground text-pretty">
            {template?.description ??
              "Enter your content, customize the style, review, and download — no account needed."}
          </p>
        </div>

        <TemplateCreator
          initialType={initialType}
          templateName={template?.name ?? null}
          tips={template?.tips}
        />
      </main>
    </div>
  );
}
