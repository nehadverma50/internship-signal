"use client";

import type { Job } from "@/app/data/jobs";
import { Arrow, Clock, Download, Spark } from "./icons";

export type ApplicationStatus = "saved" | "preparing" | "applied" | "interview" | "offer" | "closed";

export type ApplicationRecord = {
  id: string;
  jobId: string;
  company: string;
  title: string;
  applyUrl: string;
  status: ApplicationStatus;
  nextAction: string;
  notes: string;
  resumeFilename: string;
  updatedAt: string;
};

const columns: Array<{ status: ApplicationStatus; label: string; hint: string }> = [
  { status: "saved", label: "Saved", hint: "Worth exploring" },
  { status: "preparing", label: "Preparing", hint: "Resume in progress" },
  { status: "applied", label: "Applied", hint: "Waiting for response" },
  { status: "interview", label: "Interview", hint: "Active conversations" },
  { status: "offer", label: "Offer", hint: "Decision time" },
];

export function TrackerBoard({ applications, onMove, onUpdate, onOpenResume, selectedJob }: {
  applications: ApplicationRecord[];
  onMove: (application: ApplicationRecord, status: ApplicationStatus) => void;
  onUpdate: (application: ApplicationRecord, nextAction: string) => void;
  onOpenResume: (jobId: string) => void;
  selectedJob: Job;
}) {
  const active = applications.filter((item) => item.status !== "closed");
  const applied = applications.filter((item) => ["applied", "interview", "offer"].includes(item.status)).length;
  const interviews = applications.filter((item) => ["interview", "offer"].includes(item.status)).length;
  const responseRate = applied ? Math.round((interviews / applied) * 100) : 0;

  return (
    <section className="tracker-view" id="tracker">
      <div className="tracker-summary">
        <article><span>Active applications</span><strong>{active.length.toString().padStart(2, "0")}</strong><p>Your real records only</p></article>
        <article><span>Submitted</span><strong>{applied.toString().padStart(2, "0")}</strong><p>Across official employer portals</p></article>
        <article><span>Interview response</span><strong>{responseRate}%</strong><p>Updates as stages change</p></article>
        <div className="focus-card"><Spark size={20} /><div><span>Suggested next action</span><strong>{applications.length ? "Finish the highest-match draft" : `Prepare ${selectedJob.company}'s ${selectedJob.title} application`}</strong></div></div>
      </div>

      <div className="board-heading"><div><p className="eyebrow">Application pipeline</p><h2>Every application, one clear next move.</h2></div><div className="board-legend"><span><i className="fresh" /> Updated this week</span><span><i className="waiting" /> Follow-up due</span></div></div>

      <div className="kanban-board">
        {columns.map((column) => {
          const items = applications.filter((item) => item.status === column.status);
          return (
            <section className="kanban-column" key={column.status}>
              <header><div><strong>{column.label}</strong><span>{column.hint}</span></div><b>{items.length}</b></header>
              <div className="kanban-cards">
                {items.map((item) => (
                  <article className="application-card" key={item.id}>
                    <div className="application-top"><span className="job-company-mark">{item.company.slice(0, 2).toUpperCase()}</span><div><h3>{item.title}</h3><p>{item.company}</p></div></div>
                    <label className="status-select"><span>Stage</span><select value={item.status} onChange={(event) => onMove(item, event.target.value as ApplicationStatus)}>{columns.map((option) => <option value={option.status} key={option.status}>{option.label}</option>)}<option value="closed">Closed</option></select></label>
                    <label className="next-action"><span><Clock /> Next action</span><input key={`${item.id}-${item.updatedAt}`} defaultValue={item.nextAction} placeholder="Add a date or follow-up" onBlur={(event) => onUpdate(item, event.target.value)} /></label>
                    {item.resumeFilename
                      ? <a className="resume-file" href={`/api/documents?jobId=${encodeURIComponent(item.jobId)}`}><Download /><span>{item.resumeFilename}</span></a>
                      : <button className="resume-file" type="button" onClick={() => onOpenResume(item.jobId)}><Download /><span>Build tailored resume</span></button>}
                    <a href={item.applyUrl} target="_blank" rel="noreferrer">Open employer portal <Arrow /></a>
                    <small>Updated {new Date(item.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</small>
                  </article>
                ))}
                {!items.length && <div className="column-empty"><span>+</span><p>{column.status === "saved" ? "Save a promising role" : `Move an application here when it reaches ${column.label.toLowerCase()}`}</p></div>}
              </div>
            </section>
          );
        })}
      </div>
      {!applications.length && <div className="tracker-zero"><Spark size={25} /><div><strong>Your tracker is ready, not pre-filled.</strong><p>Add a role from the inbox to create your first truthful application record.</p></div></div>}
    </section>
  );
}
