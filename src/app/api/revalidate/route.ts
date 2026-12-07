import crypto from "crypto";
import { parseBody } from "next-sanity/webhook";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

// Two callers share this endpoint:
// - Sanity webhook (header `sanity-webhook-signature`, secret SANITY_REVALIDATE_SECRET):
//   publishing a project revalidates /design, /index and /index/[slug].
// - GitHub webhook (header `x-hub-signature-256`, secret GITHUB_WEBHOOK_SECRET):
//   revalidates the backlog.

type SanityWebhookBody = { _type?: string; slug?: string | { current?: string } };

async function handleSanity(req: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Not configured" }, { status: 500 });
  }

  const { isValidSignature, body } = await parseBody<SanityWebhookBody>(req, secret, true);
  if (!isValidSignature) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }
  if (body?._type !== "project") {
    return NextResponse.json({ revalidated: false, reason: "Not a project" });
  }

  // Every project page, so prev/next links and renamed slugs stay correct.
  revalidatePath("/design");
  revalidatePath("/project-index"); // served at /index (see next.config.mjs)
  revalidatePath("/project-index/[slug]", "page"); // served at /index/<slug>

  const slug = typeof body.slug === "string" ? body.slug : body.slug?.current;
  return NextResponse.json({ revalidated: true, slug: slug ?? null });
}

async function handleGithub(req: NextRequest) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Not configured" }, { status: 500 });
  }

  const signature = req.headers.get("x-hub-signature-256") ?? "";
  const body = await req.text();

  const expected = `sha256=${crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("hex")}`;

  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  revalidateTag("backlog");
  return NextResponse.json({ revalidated: true });
}

export async function POST(req: NextRequest) {
  if (req.headers.has("sanity-webhook-signature")) {
    return handleSanity(req);
  }
  return handleGithub(req);
}
