import { asc, eq } from "drizzle-orm";
import { requireApiUser } from "@/app/lib/api-auth";
import { getDb } from "@/db";
import { applicationEvents, applications } from "@/db/schema";

export const dynamic = "force-dynamic";

const allowedStatuses = new Set(["saved", "preparing", "applied", "interview", "offer", "closed"]);

function isSafeHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function isValidId(value: string) {
  return /^[a-zA-Z0-9_-]{1,180}$/.test(value);
}

export async function GET() {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  try {
    const db = getDb();
    const rows = await db.select().from(applications).orderBy(asc(applications.createdAt));
    return Response.json({ applications: rows });
  } catch (error) {
    return Response.json({ applications: [], error: error instanceof Error ? error.message : "Tracker unavailable" }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  try {
    const body = (await request.json()) as { jobId?: string; company?: string; title?: string; applyUrl?: string; status?: string; resumeFilename?: string };
    if (
      !body.jobId ||
      !isValidId(body.jobId) ||
      !body.company?.trim() ||
      body.company.length > 160 ||
      !body.title?.trim() ||
      body.title.length > 240 ||
      !body.applyUrl ||
      !isSafeHttpUrl(body.applyUrl) ||
      (body.resumeFilename?.length ?? 0) > 140
    ) {
      return Response.json({ error: "Job details are required." }, { status: 400 });
    }
    const status = allowedStatuses.has(body.status ?? "") ? body.status! : "preparing";
    const id = `application-${body.jobId}`;
    const now = new Date().toISOString();
    const db = getDb();
    await db
      .insert(applications)
      .values({ id, jobId: body.jobId, company: body.company, title: body.title, applyUrl: body.applyUrl, status, resumeFilename: body.resumeFilename ?? "", createdAt: now, updatedAt: now })
      .onConflictDoUpdate({ target: applications.jobId, set: { status, updatedAt: now, resumeFilename: body.resumeFilename ?? "" } });
    await db.insert(applicationEvents).values({ id: crypto.randomUUID(), applicationId: id, fromStatus: null, toStatus: status, note: "Added to tracker", createdAt: now });
    return Response.json({ application: { id, jobId: body.jobId, company: body.company, title: body.title, applyUrl: body.applyUrl, status, resumeFilename: body.resumeFilename ?? "", createdAt: now, updatedAt: now } }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not add application" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  try {
    const body = (await request.json()) as { id?: string; status?: string; nextAction?: string; notes?: string; resumeFilename?: string };
    if (
      !body.id ||
      !isValidId(body.id) ||
      (body.nextAction?.length ?? 0) > 500 ||
      (body.notes?.length ?? 0) > 4_000 ||
      (body.resumeFilename?.length ?? 0) > 140
    ) {
      return Response.json({ error: "Valid application details are required." }, { status: 400 });
    }
    if (body.status && !allowedStatuses.has(body.status)) return Response.json({ error: "Invalid application status." }, { status: 400 });
    const db = getDb();
    const [current] = await db.select().from(applications).where(eq(applications.id, body.id)).limit(1);
    if (!current) return Response.json({ error: "Application not found." }, { status: 404 });
    const now = new Date().toISOString();
    const values = {
      status: body.status ?? current.status,
      nextAction: body.nextAction ?? current.nextAction,
      notes: body.notes ?? current.notes,
      resumeFilename: body.resumeFilename ?? current.resumeFilename,
      appliedAt: body.status === "applied" && !current.appliedAt ? now : current.appliedAt,
      updatedAt: now,
    };
    await db.update(applications).set(values).where(eq(applications.id, body.id));
    if (body.status && body.status !== current.status) {
      await db.insert(applicationEvents).values({ id: crypto.randomUUID(), applicationId: body.id, fromStatus: current.status, toStatus: body.status, note: body.notes ?? "", createdAt: now });
    }
    return Response.json({ application: { ...current, ...values } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not update application" }, { status: 500 });
  }
}
