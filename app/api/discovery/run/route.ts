import { desc, eq } from "drizzle-orm";
import { requireApiUser } from "@/app/lib/api-auth";
import { getDb } from "@/db";
import { discoveryRuns, jobs as jobsTable } from "@/db/schema";
import { discoverJobs } from "@/app/lib/discovery";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  try {
    const db = getDb();
    const [latest] = await db.select().from(discoveryRuns).orderBy(desc(discoveryRuns.startedAt)).limit(1);
    return Response.json({ run: latest ?? null });
  } catch (error) {
    return Response.json({ run: null, error: error instanceof Error ? error.message : "Discovery history unavailable" }, { status: 503 });
  }
}

export async function POST() {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const id = crypto.randomUUID();
  const startedAt = new Date().toISOString();
  let db: ReturnType<typeof getDb> | undefined;
  let runCreated = false;
  try {
    db = getDb();
    await db.insert(discoveryRuns).values({ id, startedAt, status: "running" });
    runCreated = true;
    const result = await discoverJobs();
    let added = 0;
    for (const job of result.jobs) {
      const [existing] = await db.select({ id: jobsTable.id }).from(jobsTable).where(eq(jobsTable.id, job.id)).limit(1);
      if (!existing) added += 1;
      const now = new Date().toISOString();
      await db
        .insert(jobsTable)
        .values({
          ...job,
          firstSeenAt: now,
          lastSeenAt: now,
          status: "open",
          payloadJson: JSON.stringify(job),
        })
        .onConflictDoUpdate({
          target: jobsTable.id,
          set: {
            company: job.company,
            title: job.title,
            location: job.location,
            workplace: job.workplace,
            description: job.description,
            applyUrl: job.applyUrl,
            descriptionHash: job.descriptionHash,
            matchScore: job.matchScore,
            eligibility: job.eligibility,
            eligibilityNote: job.eligibilityNote,
            publishedAt: job.publishedAt,
            lastSeenAt: now,
            status: "open",
            payloadJson: JSON.stringify(job),
          },
        });
    }

    const currentIds = new Set(result.jobs.map((job) => job.id));
    const openRows = await db.select({ id: jobsTable.id }).from(jobsTable).where(eq(jobsTable.status, "open"));
    const staleRows = openRows.filter((row) =>
      result.completedSourcePrefixes.some((prefix) => row.id.startsWith(prefix)) && !currentIds.has(row.id),
    );
    for (const row of staleRows) {
      await db.update(jobsTable).set({ status: "closed" }).where(eq(jobsTable.id, row.id));
    }

    const completedAt = new Date().toISOString();
    const allSourcesFailed = result.errors.length === result.sourcesChecked;
    await db
      .update(discoveryRuns)
      .set({
        completedAt,
        status: allSourcesFailed ? "failed" : result.errors.length ? "partial" : "succeeded",
        sourcesChecked: result.sourcesChecked,
        jobsSeen: result.jobs.length,
        jobsAdded: added,
        errorsJson: JSON.stringify(result.errors),
      })
      .where(eq(discoveryRuns.id, id));
    const payload = { runId: id, added, seen: result.jobs.length, closed: staleRows.length, errors: result.errors, completedAt };
    if (allSourcesFailed) return Response.json({ ...payload, error: "Every official source failed during this scan." }, { status: 502 });
    return Response.json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Discovery failed";
    if (db && runCreated) {
      try {
        await db
          .update(discoveryRuns)
          .set({ completedAt: new Date().toISOString(), status: "failed", errorsJson: JSON.stringify([message]) })
          .where(eq(discoveryRuns.id, id));
      } catch {
        // Preserve the original failure response even if recording it also fails.
      }
    }
    return Response.json({ error: message, runId: id }, { status: 500 });
  }
}
