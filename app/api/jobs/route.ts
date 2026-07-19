import { desc, eq } from "drizzle-orm";
import { requireApiUser } from "@/app/lib/api-auth";
import { getDb } from "@/db";
import { jobs } from "@/db/schema";

export const dynamic = "force-dynamic";

function hashText(input: string) {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

function isSafeHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export async function GET() {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  try {
    const db = getDb();
    const openRows = await db.select().from(jobs).where(eq(jobs.status, "open")).orderBy(desc(jobs.matchScore), desc(jobs.lastSeenAt)).limit(100);
    const closedRows = await db.select().from(jobs).where(eq(jobs.status, "closed")).orderBy(desc(jobs.lastSeenAt)).limit(100);
    const rows = [...openRows, ...closedRows];
    return Response.json({ jobs: rows });
  } catch (error) {
    return Response.json({ jobs: [], error: error instanceof Error ? error.message : "Live jobs unavailable" }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  try {
    const body = (await request.json()) as { company?: string; title?: string; location?: string; description?: string; applyUrl?: string };
    if (
      !body.company?.trim() ||
      body.company.length > 160 ||
      !body.title?.trim() ||
      body.title.length > 240 ||
      (body.location?.length ?? 0) > 240 ||
      !body.description?.trim() ||
      body.description.length > 120_000 ||
      !body.applyUrl?.trim() ||
      body.applyUrl.length > 2_000 ||
      !isSafeHttpUrl(body.applyUrl)
    ) {
      return Response.json({ error: "Company, title, job description, and application URL are required." }, { status: 400 });
    }
    const db = getDb();
    const now = new Date().toISOString();
    const id = `manual-${hashText(`${body.company}|${body.title}|${body.applyUrl}`)}`;
    const descriptionHash = hashText(body.description);
    await db
      .insert(jobs)
      .values({
        id,
        provider: "Manual",
        externalId: id,
        company: body.company.trim(),
        title: body.title.trim(),
        location: body.location?.trim() ?? "",
        workplace: "",
        description: body.description.trim(),
        applyUrl: body.applyUrl.trim(),
        descriptionHash,
        matchScore: 60,
        eligibility: "check",
        eligibilityNote: "Manually added role - review dates, work authorisation, and student eligibility.",
        firstSeenAt: now,
        lastSeenAt: now,
        status: "open",
        payloadJson: JSON.stringify(body),
      })
      .onConflictDoUpdate({ target: jobs.id, set: { description: body.description.trim(), descriptionHash, lastSeenAt: now } });
    return Response.json({ id }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not save role" }, { status: 500 });
  }
}
