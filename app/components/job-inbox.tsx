"use client";

import { useMemo, useState } from "react";
import type { Eligibility, Job } from "@/app/data/jobs";
import { Arrow, Check, Clock, Pin, Search, Spark } from "./icons";

const filterLabels: Array<{ label: string; value: "all" | Eligibility }> = [
  { label: "Best match", value: "all" },
  { label: "Eligible", value: "likely" },
  { label: "Check details", value: "check" },
  { label: "Timetable conflict", value: "conflict" },
  { label: "Ineligible", value: "ineligible" },
];

export function JobInbox({
  jobs,
  selected,
  onSelect,
  onTailor,
  onTrack,
  onScan,
  onImport,
  scanning,
}: {
  jobs: Job[];
  selected: Job;
  onSelect: (job: Job) => void;
  onTailor: (job: Job) => void;
  onTrack: (job: Job) => void;
  onScan: () => void;
  onImport: () => void;
  scanning: boolean;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | Eligibility>("all");
  const visible = useMemo(() => jobs.filter((job) => {
    const text = `${job.title} ${job.company} ${job.location} ${job.keywords.join(" ")}`.toLowerCase();
    return (!query || text.includes(query.toLowerCase())) && (filter === "all" || job.eligibility === filter);
  }), [jobs, query, filter]);
  const selectedAvailable = jobs.some((job) => job.id === selected.id);

  return (
    <section className="inbox-view" id="opportunities">
      <div className="inbox-tools">
        <label className="search-box"><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search roles, skills, companies" /><kbd>⌘ K</kbd></label>
        <div className="filter-row">
          {filterLabels.map((item) => <button className={`filter ${filter === item.value ? "active" : ""}`} onClick={() => setFilter(item.value)} key={item.value} type="button">{item.label}{item.value === "all" && <span>{jobs.length}</span>}</button>)}
        </div>
        <button className="text-action import-button" type="button" onClick={onImport}>+ Import a role</button>
        <button className="scan-button compact-scan" type="button" onClick={onScan} disabled={scanning}><Spark size={15} /> {scanning ? "Scanning..." : "Run fresh scan"}</button>
      </div>

      <div className="inbox-layout">
        <div className="job-stack" aria-label="Matched internship and part-time listings">
          <div className="stack-heading"><span>{visible.length} roles</span><span>Latest source checks</span></div>
          {visible.map((job, index) => (
            <button className={`job-row ${selected.id === job.id ? "selected" : ""}`} onClick={() => onSelect(job)} key={job.id} type="button">
              <div className="job-row-rank">{String(index + 1).padStart(2, "0")}</div>
              <div className="job-row-body">
                <div className="job-row-top"><span className="job-company-mark">{job.company.slice(0, 2).toUpperCase()}</span><div><h3>{job.title}</h3><p>{job.company}</p></div><strong>{job.score}<small>%</small></strong></div>
                <div className="job-row-meta"><span><Pin />{job.location}</span><span><Clock />{job.timing}</span></div>
                <div className="job-row-foot"><span className={`eligibility-pill ${job.eligibility}`}>{job.eligibility === "likely" ? "Likely eligible" : job.eligibility === "conflict" ? "Schedule conflict" : job.eligibility === "ineligible" ? "Hard eligibility mismatch" : "Check eligibility"}</span><span>{job.source} · checked {job.verifiedAt}</span></div>
              </div>
            </button>
          ))}
          {!visible.length && <div className="empty-state"><Spark size={26} /><strong>No roles match this view</strong><p>Change the filter or run a fresh scan.</p></div>}
        </div>

        <article className="job-detail">
          {selectedAvailable ? <>
          <div className="detail-head">
            <div className="company-monogram large">{selected.company.slice(0, 3).toUpperCase()}</div>
            <div><p className="source-line"><span className="live-dot" /> Verified on official {selected.source} listing</p><h2>{selected.title}</h2><p>{selected.company}</p></div>
            <div className="detail-score"><strong>{selected.score}</strong><span>% match</span></div>
          </div>
          <div className="detail-meta"><span><Pin />{selected.location} · {selected.mode}</span><span><Clock />{selected.duration} · {selected.timing}</span><span className="visa">{selected.sponsorship}</span></div>
          <p className="detail-summary">{selected.summary}</p>
          <div className={`eligibility-callout ${selected.eligibility}`}><strong>{selected.eligibility === "likely" ? "Good eligibility signal" : selected.eligibility === "conflict" ? "Timetable risk" : selected.eligibility === "ineligible" ? "Hard mismatch - do not apply unless the listing changes" : "Check before applying"}</strong><p>{selected.eligibilityNote}</p></div>

          <div className="detail-grid">
            <section><h3>Why you match</h3><ul className="match-list">{selected.strengths.map((strength) => <li key={strength}><Check />{strength}</li>)}</ul></section>
            <section><h3>Role language</h3><div className="keyword-row">{selected.keywords.map((keyword) => <span key={keyword}>{keyword}</span>)}</div></section>
          </div>

          <section className="gap-preview"><div><span>Resume signal</span><strong>{selected.naturalAdds.length} natural additions</strong><p>{selected.naturalAdds[0]?.guidance}</p></div><div><span>Truth guard</span><strong>{selected.realGaps.length} genuine gaps</strong><p>{selected.realGaps.map((item) => item.term).slice(0, 3).join(" · ")}</p></div></section>
          <div className="detail-actions"><button className="download-action" type="button" onClick={() => onTailor(selected)}>Build tailored resume <Arrow /></button><a className="outline-action" href={selected.url} target="_blank" rel="noreferrer">Open application</a><button className="text-action" type="button" onClick={() => onTrack(selected)}>Add to tracker</button></div>
          <p className="source-note">Source checked {selected.verifiedAt}. Revalidate dates and work rights on the employer page before applying.</p>
          </> : <div className="empty-state"><Spark size={26} /><strong>No current role selected</strong><p>Run a fresh scan or import an official job description.</p></div>}
        </article>
      </div>
    </section>
  );
}
