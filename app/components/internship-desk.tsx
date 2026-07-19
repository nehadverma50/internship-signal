"use client";

import { FormEvent, useEffect, useState } from "react";
import { candidate } from "@/app/data/candidate";
import { jobs, type Job } from "@/app/data/jobs";
import { adaptLiveJob, mergeJobs, type LiveJobRow } from "@/app/lib/live-job-adapter";
import { JobInbox } from "./job-inbox";
import { ResumeStudio } from "./resume-studio";
import { TrackerBoard, type ApplicationRecord, type ApplicationStatus } from "./tracker-board";
import { Spark } from "./icons";

type View = "jobs" | "resume" | "tracker";

async function fetchDashboardJobs() {
  const response = await fetch("/api/jobs", { cache: "no-store" });
  const result = (await response.json()) as { jobs?: LiveJobRow[]; error?: string };
  if (!response.ok) throw new Error(result.error ?? "Live jobs unavailable");
  return result.jobs ?? [];
}

export function InternshipDesk() {
  const [view, setView] = useState<View>("jobs");
  const [availableJobs, setAvailableJobs] = useState<Job[]>(() => mergeJobs(jobs, []));
  const [selected, setSelected] = useState<Job>(jobs[0]);
  const [scanning, setScanning] = useState(false);
  const [scanNote, setScanNote] = useState("Official feeds ready");
  const [importOpen, setImportOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [storedResumeNames, setStoredResumeNames] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/applications")
      .then(async (response) => response.ok ? response.json() : Promise.reject(new Error("Tracker unavailable")))
      .then((result: { applications?: Array<Partial<ApplicationRecord>> }) => {
        if (!result.applications?.length) return;
        const loaded = result.applications.map((item) => ({
          id: item.id ?? `application-${item.jobId}`,
          jobId: item.jobId ?? "",
          company: item.company ?? "",
          title: item.title ?? "",
          applyUrl: item.applyUrl ?? "",
          status: (item.status ?? "preparing") as ApplicationStatus,
          nextAction: item.nextAction ?? "",
          notes: item.notes ?? "",
          resumeFilename: item.resumeFilename ?? "",
          updatedAt: item.updatedAt ?? new Date().toISOString(),
        }));
        setApplications(loaded);
        setStoredResumeNames(Object.fromEntries(loaded.filter((item) => item.resumeFilename).map((item) => [item.jobId, item.resumeFilename])));
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let active = true;
    fetchDashboardJobs()
      .then((rows) => {
        if (!active) return;
        const merged = mergeJobs(jobs, rows);
        setAvailableJobs(merged);
        setSelected((current) => merged.find((job) => job.id === current.id) ?? merged[0] ?? current);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  };

  const refreshJobList = async () => {
    const rows = await fetchDashboardJobs();
    const merged = mergeJobs(jobs, rows);
    setAvailableJobs(merged);
    setSelected((current) => merged.find((job) => job.id === current.id) ?? merged[0] ?? current);
    return merged;
  };

  const runScan = async () => {
    setScanning(true);
    setScanNote("Checking official company boards...");
    try {
      const response = await fetch("/api/discovery/run", { method: "POST" });
      const result = (await response.json()) as { added?: number; seen?: number; closed?: number; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Scan unavailable");
      setScanNote(`${result.added ?? 0} new - ${result.seen ?? 0} live roles checked${result.closed ? ` - ${result.closed} closed` : ""}`);
      try {
        await refreshJobList();
        showToast("Fresh scan completed and the inbox is updated");
      } catch {
        showToast("Scan completed; reload once to refresh the inbox.");
      }
    } catch {
      setScanNote("Scheduled feed will retry automatically");
      showToast("Live database is available after deployment; curated roles remain ready.");
    } finally {
      setScanning(false);
    }
  };

  const importRole = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = {
      company: String(form.get("company") ?? ""),
      title: String(form.get("title") ?? ""),
      location: String(form.get("location") ?? ""),
      applyUrl: String(form.get("applyUrl") ?? ""),
      description: String(form.get("description") ?? ""),
    };
    try {
      const response = await fetch("/api/jobs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = (await response.json()) as { id?: string; error?: string };
      if (!response.ok || !result.id) throw new Error(result.error ?? "Import failed");
      setImportOpen(false);
      formElement.reset();

      let refreshed: Job[];
      try {
        refreshed = await refreshJobList();
      } catch {
        const now = new Date().toISOString();
        const fallback = adaptLiveJob({
          id: result.id,
          provider: "Manual",
          company: payload.company,
          title: payload.title,
          location: payload.location,
          workplace: /remote/i.test(payload.location) ? "Remote" : "",
          description: payload.description,
          applyUrl: payload.applyUrl,
          eligibility: "check",
          eligibilityNote: "Manually added role - confirm dates, study commitments, and UK work authorisation.",
          lastSeenAt: now,
        });
        refreshed = mergeJobs(availableJobs, [{
          id: result.id,
          provider: "Manual",
          company: payload.company,
          title: payload.title,
          location: payload.location,
          workplace: fallback.mode,
          description: payload.description,
          applyUrl: payload.applyUrl,
          eligibility: fallback.eligibility,
          eligibilityNote: fallback.eligibilityNote,
          lastSeenAt: now,
        }]);
        setAvailableJobs(refreshed);
      }
      setSelected(refreshed.find((job) => job.id === result.id) ?? selected);
      showToast("Role imported and analysed from the description");
    } catch {
      showToast("The role could not be saved. Check the fields and try again.");
    }
  };

  const tailor = (job: Job) => {
    setSelected(job);
    setView("resume");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const recordStoredResume = async (jobId: string, filename: string) => {
    setStoredResumeNames((current) => ({ ...current, [jobId]: filename }));
    const existing = applications.find((item) => item.jobId === jobId);
    if (!existing) {
      showToast("Private resume copy saved; add the role to the tracker when you are ready.");
      return;
    }

    setApplications((items) => items.map((item) => item.id === existing.id ? { ...item, resumeFilename: filename } : item));
    try {
      const response = await fetch("/api/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: existing.id, resumeFilename: filename }),
      });
      if (!response.ok) throw new Error("Tracker link update failed");
      showToast("Private resume copy saved and linked to the tracker.");
    } catch {
      showToast("The resume is saved; the tracker link will need a refresh later.");
    }
  };

  const trackJob = async (job: Job) => {
    setSelected(job);
    const existing = applications.find((item) => item.jobId === job.id);
    if (!existing) {
      const record: ApplicationRecord = {
        id: `application-${job.id}`,
        jobId: job.id,
        company: job.company,
        title: job.title,
        applyUrl: job.url,
        status: "preparing",
        nextAction: "Download the tailored resume and review the employer form",
        notes: "",
        resumeFilename: storedResumeNames[job.id] ?? "",
        updatedAt: new Date().toISOString(),
      };
      setApplications((items) => [...items, record]);
      let applicationPersisted = false;
      try {
        const response = await fetch("/api/applications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jobId: job.id, company: job.company, title: job.title, applyUrl: job.url, status: record.status, resumeFilename: record.resumeFilename }),
        });
        const result = (await response.json()) as { application?: Partial<ApplicationRecord>; error?: string };
        if (!response.ok) throw new Error(result.error ?? "Tracker write failed");
        applicationPersisted = true;

        let nextActionResponse: Response | null = null;
        try {
          nextActionResponse = await fetch("/api/applications", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: record.id, nextAction: record.nextAction }),
          });
        } catch {
          // The application itself is already durable; only the convenience note missed its sync.
        }
        showToast(nextActionResponse?.ok ? `${job.company} added to your tracker` : `${job.company} was added; re-enter the next action if it is missing after reload.`);
      } catch {
        if (!applicationPersisted) {
          setApplications((items) => items.filter((item) => item.id !== record.id));
          showToast(`${job.company} could not be added. Please try again.`);
        }
      }
    }
    setView("tracker");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const moveApplication = async (application: ApplicationRecord, status: ApplicationStatus) => {
    if (application.status === status) return;
    const updatedAt = new Date().toISOString();
    setApplications((items) => items.map((item) => item.id === application.id ? { ...item, status, updatedAt } : item));
    try {
      const response = await fetch("/api/applications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: application.id, status }) });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Status update failed");
      showToast(`${application.company} moved to ${status}`);
    } catch {
      setApplications((items) => items.map((item) => item.id === application.id ? { ...item, status: application.status, updatedAt: application.updatedAt } : item));
      showToast(`Could not move ${application.company}; the previous stage was restored.`);
    }
  };

  const updateNextAction = async (application: ApplicationRecord, nextAction: string) => {
    if (application.nextAction === nextAction) return;
    const updatedAt = new Date().toISOString();
    setApplications((items) => items.map((item) => item.id === application.id ? { ...item, nextAction, updatedAt } : item));
    try {
      const response = await fetch("/api/applications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: application.id, nextAction }) });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Next action update failed");
    } catch {
      setApplications((items) => items.map((item) => item.id === application.id ? { ...item, nextAction: application.nextAction, updatedAt: application.updatedAt } : item));
      showToast(`Could not update the next action for ${application.company}.`);
    }
  };

  const openTrackedResume = (jobId: string) => {
    tailor(availableJobs.find((item) => item.id === jobId) ?? selected);
  };

  const eyebrow = view === "jobs" ? "AI opportunity signal - UK + remote" : view === "resume" ? "Evidence-first resume studio" : "Persistent application tracker";
  const title = view === "jobs" ? <>Your next AI role, <span>made visible.</span></> : view === "resume" ? <>Turn evidence into <span>relevance.</span></> : <>Keep every application <span>moving.</span></>;

  return (
    <main className="shell">
      <aside className="rail">
        <button className="brand-mark" type="button" onClick={() => setView("jobs")} aria-label="Open job inbox"><Spark size={20} /></button>
        <nav className="rail-nav" aria-label="Primary navigation">
          <button className={`rail-link ${view === "jobs" ? "active" : ""}`} onClick={() => setView("jobs")} type="button" aria-label="Opportunities"><svg viewBox="0 0 24 24"><path d="M4 7.5h16v11H4zM8 7.5V5h8v2.5M9 12h6" /></svg></button>
          <button className={`rail-link ${view === "resume" ? "active" : ""}`} onClick={() => setView("resume")} type="button" aria-label="Resume studio"><svg viewBox="0 0 24 24"><path d="M6 3.5h9l3 3V21H6zM9 11h6M9 15h6M9 7h3" /></svg></button>
          <button className={`rail-link ${view === "tracker" ? "active" : ""}`} onClick={() => setView("tracker")} type="button" aria-label="Application tracker"><svg viewBox="0 0 24 24"><path d="M5 6h14M5 12h14M5 18h14M8 4v4M15 10v4M11 16v4" /></svg></button>
        </nav>
        <div className="avatar" title={candidate.name}>{candidate.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2)}</div>
      </aside>

      <section className={`workspace ${view !== "jobs" ? "studio-workspace" : ""}`}>
        <header className="topbar">
          <div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1></div>
          <div className="sync-note"><span className={scanning ? "sync-dot scanning" : "sync-dot"} /><div><strong>{scanNote}</strong><p>Verification dates shown per role - four scheduled checks daily</p></div></div>
        </header>

        {view === "jobs" && (
          <section className="pulse-grid" aria-label="Search overview">
            <article className="pulse-card primary-pulse"><div><p>Strong matches</p><strong>{availableJobs.filter((job) => job.score >= 80).length.toString().padStart(2, "0")}</strong></div><div className="mini-bars" aria-hidden="true"><i /><i /><i /><i /><i /></div><span>Ranked against verified candidate evidence</span></article>
            <article className="pulse-card"><p>Likely eligible</p><strong>{availableJobs.filter((job) => job.eligibility === "likely").length.toString().padStart(2, "0")}</strong><span>Hard conflicts shown, never hidden</span></article>
            <article className="pulse-card"><p>Tailorable roles</p><strong>{availableJobs.length.toString().padStart(2, "0")}</strong><span>Evidence-checked resume builder ready</span></article>
            <article className="profile-card"><div className="profile-ring"><span>86</span><small>%</small></div><div><p>Profile strength</p><strong>Applied AI + software delivery</strong><span>Best signal: production LLM integration</span></div></article>
          </section>
        )}

        {view === "jobs" && <JobInbox jobs={availableJobs} selected={selected} onSelect={setSelected} onTailor={tailor} onTrack={trackJob} onScan={runScan} onImport={() => setImportOpen(true)} scanning={scanning} />}
        {view === "resume" && <ResumeStudio job={selected} onTrack={trackJob} onResumeStored={recordStoredResume} />}
        {view === "tracker" && <TrackerBoard applications={applications} onMove={moveApplication} onUpdate={updateNextAction} onOpenResume={openTrackedResume} selectedJob={selected} />}

        <footer className="status-strip"><div><span className="live-dot" /> Discovery engine active</div><p>Internships and part-time AI/ML roles - four scheduled checks daily</p><button type="button" onClick={() => setView("jobs")}>Return to job inbox -&gt;</button></footer>
      </section>

      {importOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setImportOpen(false)}>
          <section className="import-modal" role="dialog" aria-modal="true" aria-labelledby="import-title" onMouseDown={(event) => event.stopPropagation()}>
            <button className="modal-close" type="button" onClick={() => setImportOpen(false)} aria-label="Close">x</button>
            <p className="eyebrow">Manual role import</p><h2 id="import-title">Add a role the feeds missed.</h2><p>Paste the official description so eligibility and resume analysis use the employer&apos;s own language.</p>
            <form onSubmit={importRole}><div className="form-grid"><label>Company<input required name="company" /></label><label>Role title<input required name="title" /></label></div><div className="form-grid"><label>Location<input name="location" placeholder="London / Remote UK" /></label><label>Application URL<input required name="applyUrl" type="url" /></label></div><label>Job description<textarea required name="description" rows={9} /></label><button className="download-action" type="submit"><Spark size={15} /> Save and analyse role</button></form>
          </section>
        </div>
      )}
      {toast && <div className="toast" role="status"><Checkmark />{toast}</div>}
    </main>
  );
}

function Checkmark() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m5 12 4 4L19 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
