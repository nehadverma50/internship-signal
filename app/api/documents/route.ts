import { desc, eq } from "drizzle-orm";
// @ts-ignore -- vinext injects this Cloudflare runtime virtual module at build time.
import { env } from "cloudflare:workers";
import { requireApiUser } from "@/app/lib/api-auth";
import { jobs as curatedJobs } from "@/app/data/jobs";
import { getDb } from "@/db";
import { documents, jobs as storedJobs } from "@/db/schema";

export const dynamic = "force-dynamic";

type FilesBucket = {
  put(key: string, value: ArrayBuffer, options: { httpMetadata: { contentType: string; contentDisposition: string } }): Promise<unknown>;
  get(key: string): Promise<{ body: ReadableStream } | null>;
  delete(key: string): Promise<void>;
};

type RuntimeEnv = { FILES: FilesBucket };

function getFiles() {
  const bucket = (env as unknown as RuntimeEnv).FILES;
  if (!bucket) throw new Error("R2 binding FILES is unavailable.");
  return bucket;
}

function toHex(bytes: ArrayBuffer) {
  return Array.from(new Uint8Array(bytes)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function isValidId(value: string) {
  return /^[a-zA-Z0-9_-]{1,120}$/.test(value);
}

function safeFilename(value: string) {
  return value.replace(/[^a-zA-Z0-9_.-]/g, "_").slice(0, 140);
}

function hasPdfSignature(bytes: ArrayBuffer) {
  const prefix = new TextDecoder("ascii").decode(bytes.slice(0, 5));
  return prefix === "%PDF-";
}

async function jobExists(jobId: string) {
  if (curatedJobs.some((job) => job.id === jobId)) return true;
  const db = getDb();
  const [job] = await db.select({ id: storedJobs.id }).from(storedJobs).where(eq(storedJobs.id, jobId)).limit(1);
  return Boolean(job);
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  try {
    const url = new URL(request.url);
    const jobId = url.searchParams.get("jobId")?.trim();
    const filename = url.searchParams.get("filename")?.trim();
    if (!jobId || !isValidId(jobId) || !filename || filename.length > 140 || !filename.toLowerCase().endsWith(".pdf")) {
      return Response.json({ error: "A job id and PDF filename are required." }, { status: 400 });
    }
    if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/pdf") {
      return Response.json({ error: "Only application/pdf uploads are accepted." }, { status: 415 });
    }
    if (!(await jobExists(jobId))) return Response.json({ error: "Unknown job id." }, { status: 404 });

    const bytes = await request.arrayBuffer();
    if (!bytes.byteLength || bytes.byteLength > 2_500_000) return Response.json({ error: "PDF must be between 1 byte and 2.5 MB." }, { status: 400 });
    if (!hasPdfSignature(bytes)) return Response.json({ error: "The uploaded file is not a valid PDF." }, { status: 400 });

    const digest = toHex(await crypto.subtle.digest("SHA-256", bytes));
    const storedFilename = safeFilename(filename);
    const key = `resumes/${jobId}/${digest.slice(0, 16)}-${storedFilename}`;
    const files = getFiles();
    await files.put(key, bytes, { httpMetadata: { contentType: "application/pdf", contentDisposition: `attachment; filename="${storedFilename}"` } });
    const db = getDb();
    const id = crypto.randomUUID();
    try {
      await db.insert(documents).values({ id, tailoringId: jobId, r2Key: key, filename: storedFilename, contentHash: digest, createdAt: new Date().toISOString() });
    } catch (error) {
      await files.delete(key);
      throw error;
    }
    return Response.json({ document: { id, filename: storedFilename, contentHash: digest } }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not store document" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  try {
    const jobId = new URL(request.url).searchParams.get("jobId")?.trim();
    if (!jobId || !isValidId(jobId)) return Response.json({ error: "A valid jobId is required." }, { status: 400 });
    const db = getDb();
    const [document] = await db.select().from(documents).where(eq(documents.tailoringId, jobId)).orderBy(desc(documents.createdAt)).limit(1);
    if (!document) return Response.json({ error: "No saved resume for this role." }, { status: 404 });
    const object = await getFiles().get(document.r2Key);
    if (!object) return Response.json({ error: "Saved resume file is unavailable." }, { status: 404 });
    return new Response(object.body, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${document.filename.replace(/"/g, "")}"`, "Cache-Control": "private, no-store" } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not retrieve document" }, { status: 500 });
  }
}
