"use client";

import { useState } from "react";
import { candidate, confirmationQueue } from "@/app/data/candidate";
import type { Job, KeywordAdvice } from "@/app/data/jobs";
import { getResumeContent, getRoleTermCoverage } from "@/app/lib/resume-content";
import { buildResumePdf, downloadResume, resumeFilename } from "@/app/lib/resume-pdf";
import { Arrow, Check, Download } from "./icons";

type Tab = "gaps" | "rewrites" | "company";

function AdviceList({ items, tone }: { items: KeywordAdvice[]; tone: "safe" | "confirm" | "gap" }) {
  return (
    <div className="advice-list">
      {items.map((item) => (
        <article className={`advice-item ${tone}`} key={item.term}>
          <div className="advice-icon">{tone === "safe" ? <Check /> : tone === "confirm" ? "?" : "!"}</div>
          <div><strong>{item.term}</strong><p>{item.guidance}</p></div>
        </article>
      ))}
    </div>
  );
}

export function ResumeStudio({ job, onTrack, onResumeStored }: {
  job: Job;
  onTrack: (job: Job) => void;
  onResumeStored: (jobId: string, filename: string) => void;
}) {
  const [tab, setTab] = useState<Tab>("gaps");
  const [saveStatus, setSaveStatus] = useState<{ jobId: string; state: "idle" | "saving" | "saved" | "error" }>({ jobId: job.id, state: "idle" });
  const resume = getResumeContent(job);
  const coverage = getRoleTermCoverage(job);
  const saveState = saveStatus.jobId === job.id ? saveStatus.state : "idle";
  const saveResume = async () => {
    const bytes = buildResumePdf(job);
    downloadResume(job);
    setSaveStatus({ jobId: job.id, state: "saving" });
    try {
      const response = await fetch(`/api/documents?jobId=${encodeURIComponent(job.id)}&filename=${encodeURIComponent(resumeFilename(job))}`, {
        method: "POST",
        headers: { "Content-Type": "application/pdf" },
        body: bytes,
      });
      if (!response.ok) throw new Error("The downloaded PDF could not be stored.");
      onResumeStored(job.id, resumeFilename(job));
      setSaveStatus({ jobId: job.id, state: "saved" });
    } catch {
      setSaveStatus({ jobId: job.id, state: "error" });
    }
  };

  return (
    <section className="studio-view" id="resume">
      <div className="studio-toolbar">
        <div className="studio-role">
          <span className="company-monogram">{job.company.slice(0, 3).toUpperCase()}</span>
          <div><p>Tailoring for</p><h2>{job.title}</h2><span>{job.company} · {job.location}</span></div>
        </div>
        <div className="studio-actions">
          <button className="outline-action" type="button" onClick={() => onTrack(job)}>Add to tracker</button>
          <a className="outline-action" href={job.url} target="_blank" rel="noreferrer">Open application <Arrow /></a>
          <button className="download-action" type="button" onClick={saveResume}><Download /> {saveState === "saving" ? "PDF downloaded · saving copy…" : saveState === "saved" ? "Downloaded · copy saved" : saveState === "error" ? "Downloaded · save failed" : "Download ATS PDF"}</button>
        </div>
      </div>

      <div className="studio-grid">
        <aside className="analysis-pane">
          <div className="score-hero">
            <div className="score-orbit"><strong>{job.score}</strong><span>%</span></div>
            <div><p>Resume match</p><strong>{job.score >= 88 ? "Excellent alignment" : job.score >= 80 ? "Strong alignment" : "Promising alignment"}</strong><span>Heuristic, not an ATS guarantee</span></div>
          </div>
          <div className="analysis-tabs" role="tablist" aria-label="Resume analysis">
            <button className={tab === "gaps" ? "active" : ""} onClick={() => setTab("gaps")} type="button">Keyword gaps</button>
            <button className={tab === "rewrites" ? "active" : ""} onClick={() => setTab("rewrites")} type="button">Rewrites</button>
            <button className={tab === "company" ? "active" : ""} onClick={() => setTab("company")} type="button">Company fit</button>
          </div>

          {tab === "gaps" && (
            <div className="analysis-content">
              <div className="analysis-block"><div className="block-title"><span className="safe-dot" /><strong>Safe natural additions</strong><small>{job.naturalAdds.length}</small></div><AdviceList items={job.naturalAdds} tone="safe" /></div>
              <div className="analysis-block"><div className="block-title"><span className="confirm-dot" /><strong>Verify before adding</strong><small>{job.confirmFirst.length}</small></div><AdviceList items={job.confirmFirst} tone="confirm" /></div>
              <div className="analysis-block"><div className="block-title"><span className="gap-dot" /><strong>Real skill gaps</strong><small>{job.realGaps.length}</small></div><AdviceList items={job.realGaps} tone="gap" /></div>
            </div>
          )}

          {tab === "rewrites" && (
            <div className="analysis-content rewrite-stack">
              <div className="rewrite-card before"><span>Before</span><p>Leveraged Spring Boot and Spring AI to connect large language model APIs within the application.</p></div>
              <div className="rewrite-arrow">↓</div>
              <div className="rewrite-card after"><span>Tailored achievement statement</span><p>{resume.experience.primary.bullets[1]}</p><small>Evidence: verified enterprise LLM integration</small></div>
              <div className="rewrite-card before"><span>Before</span><p>Helped prepare operational data and report analytical findings.</p></div>
              <div className="rewrite-arrow">↓</div>
              <div className="rewrite-card after"><span>Tailored achievement statement</span><p>{resume.experience.internship.bullets[0]}</p><small>Evidence: verified data preparation and analysis</small></div>
            </div>
          )}

          {tab === "company" && (
            <div className="analysis-content company-fit-panel">
              <span className="evidence-label">Inferred from the official posting</span>
              <h3>Write for how {job.company} hires</h3>
              <p>{job.companyStyle}</p>
              <div className="voice-rules">
                <div><span>Lead with</span><strong>{job.strengths.slice(0, 2).join(" + ")}</strong></div>
                <div><span>Mirror naturally</span><strong>{job.keywords.slice(0, 3).join(" · ")}</strong></div>
                <div><span>Avoid</span><strong>Unsupported tools, invented metrics, generic passion claims</strong></div>
              </div>
              <div className={`eligibility-callout ${job.eligibility}`}><strong>Eligibility check</strong><p>{job.eligibilityNote}</p></div>
            </div>
          )}
        </aside>

        <section className="resume-canvas-wrap" aria-label="Tailored one-page resume preview">
          <div className="paper-label"><span>One-page ATS resume</span><span>Searchable text · no tables · truth checked</span></div>
          <article className="resume-paper">
            <header className="resume-header">
              <div><h3>{candidate.name}</h3><p>{candidate.headline}</p></div>
              <p>{candidate.email}<br />{candidate.phone}<br />{candidate.linkedin}</p>
            </header>
            <p className="resume-summary">{resume.summary}</p>
            <section className="resume-section"><h4>Education</h4>{candidate.education.map((education, index) => <div className={`resume-entry ${index > 0 ? "compact" : ""}`} key={education.school}><strong>{education.school}</strong><span>{education.dates}</span><p>{education.degree}</p></div>)}</section>
            <section className="resume-section"><h4>Technical Skills</h4>{resume.skillGroups.map((group) => <p className="skill-line" key={group.label}><strong>{group.label}:</strong> {group.items.join(" · ")}</p>)}</section>
            <section className="resume-section"><h4>Experience</h4>{[resume.experience.primary, resume.experience.internship, resume.experience.independent].map((experience) => <div className="resume-entry" key={`${experience.company}-${experience.role}`}><strong>{experience.company}</strong><span>{experience.dates}</span><p>{experience.role} · {experience.location}</p><ul>{experience.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul></div>)}</section>
            <section className="resume-section"><h4>Selected AI Work</h4><div className="resume-entry"><strong>{resume.selectedProject.name}</strong><span>{resume.selectedProject.dates}</span><ul><li>{resume.selectedProject.description}</li></ul></div>{resume.additionalProjects.map((project) => <div className="resume-entry compact" key={project.name}><strong>{project.name}</strong><span>{project.dates}</span><ul><li>{project.description}</li></ul></div>)}</section>
            <section className="resume-section research-line"><h4>Research & Credentials</h4><p>{resume.research} · {resume.credentials}</p></section>
          </article>
        </section>

        <aside className="truth-pane">
          <div className="truth-head"><span><Check /></span><div><p>Truth guard</p><strong>Every claim traced</strong></div></div>
          <p className="truth-copy">The tailored version can reframe evidence, but it cannot add tools, metrics, titles, or outcomes that are absent from your verified candidate evidence.</p>
          <div className="fact-stack">
            {job.strengths.map((strength, index) => <div className="fact-row" key={strength}><span>{String(index + 1).padStart(2, "0")}</span><div><strong>{strength}</strong><p>Backed by verified evidence</p></div><Check /></div>)}
          </div>
          <div className="confirm-box"><strong>Before the next scan</strong>{confirmationQueue.slice(0, 3).map((item) => <label key={item}><input type="checkbox" /> <span>{item}</span></label>)}</div>
          <div className="coverage-box"><div><span>Verified role terms</span><strong>{coverage.verified.length} / {job.keywords.length}</strong></div><div className="coverage-track"><span style={{ width: `${coverage.percent}%` }} /></div><small>{coverage.notVerified.length ? `Not counted without direct evidence: ${coverage.notVerified.join(", ")}.` : "Every tracked role term is backed by resume evidence."}</small></div>
        </aside>
      </div>
    </section>
  );
}
