import { candidate } from "@/app/data/candidate";
import type { Job } from "@/app/data/jobs";
import { getResumeContent } from "@/app/lib/resume-content";

function ascii(value: string) {
  return value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapePdf(value: string) {
  return ascii(value).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function wrap(value: string, width: number, size: number) {
  const maxChars = Math.max(25, Math.floor(width / (size * 0.51)));
  const words = ascii(value).split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > maxChars && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function pdfObjects(content: string) {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let output = "%PDF-1.4\n%ATSResume\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(output.length);
    output += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = output.length;
  output += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let index = 1; index <= objects.length; index += 1) {
    output += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  output += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new TextEncoder().encode(output);
}

export function buildResumePdf(job: Job) {
  const resume = getResumeContent(job);
  const commands: string[] = [];
  const left = 43;
  const right = 552;
  const width = right - left;
  let y = 804;

  const text = (value: string, x: number, yy: number, size = 8, bold = false) => {
    commands.push(`BT /${bold ? "F2" : "F1"} ${size} Tf 0 g 1 0 0 1 ${x} ${yy} Tm (${escapePdf(value)}) Tj ET`);
  };
  const line = (yy: number, weight = 0.55) => {
    commands.push(`${weight} w 0.12 0.18 0.23 RG ${left} ${yy} m ${right} ${yy} l S`);
  };
  const paragraph = (value: string, size = 9, leading = 11.4, indent = 0, prefix = "") => {
    const lines = wrap(`${prefix}${value}`, width - indent, size);
    for (const item of lines) {
      text(item, left + indent, y, size);
      y -= leading;
    }
  };
  const section = (label: string) => {
    y -= 6;
    text(label.toUpperCase(), left, y, 9.5, true);
    y -= 5;
    line(y);
    y -= 14;
  };

  text(candidate.name, left, y, 21, true);
  text(`${candidate.email}  |  ${candidate.phone}`, 344, y + 3, 7.5);
  text(candidate.linkedin, 365, y - 8, 7.5);
  y -= 23;
  line(y, 0.8);
  y -= 16;
  paragraph(resume.summary, 9.2, 11.7);

  section("Education");
  candidate.education.forEach((education, index) => {
    text(education.school, left, y, 9.2, true);
    text(education.dates, 452, y, 8.5);
    y -= 12;
    text(education.degree, left, y, 9);
    y -= index === candidate.education.length - 1 ? 9 : 15;
  });

  section("Technical Skills");
  resume.skillGroups.forEach((group) => {
    paragraph(`${group.label}: ${group.items.join(" | ")}`, 8.7, 10.8);
    y -= 1;
  });

  section("Experience");
  text(resume.experience.primary.company, left, y, 9.4, true);
  text(`${resume.experience.primary.role} | ${resume.experience.primary.dates} | ${resume.experience.primary.location}`, 280, y, 8.1);
  y -= 13;
  resume.experience.primary.bullets.forEach((bullet) => {
    paragraph(bullet, 9, 11.2, 9, "- ");
    y -= 2;
  });
  y -= 3;
  text(resume.experience.internship.company, left, y, 9.4, true);
  text(`${resume.experience.internship.role} | ${resume.experience.internship.dates} | ${resume.experience.internship.location}`, 300, y, 8.1);
  y -= 13;
  resume.experience.internship.bullets.forEach((bullet) => {
    paragraph(bullet, 9, 11.2, 9, "- ");
    y -= 2;
  });
  y -= 3;
  text(resume.experience.independent.company, left, y, 9.4, true);
  text(resume.experience.independent.dates, 470, y, 8.1);
  y -= 12;
  text(
    `${resume.experience.independent.role} | ${resume.experience.independent.location}`,
    left,
    y,
    8.8,
  );
  y -= 13;
  resume.experience.independent.bullets.forEach((bullet) => {
    paragraph(bullet, 8.8, 11, 9, "- ");
    y -= 2;
  });

  section("Selected AI Work");
  text(resume.selectedProject.name, left, y, 9.1, true);
  text(resume.selectedProject.dates, 478, y, 8.1);
  y -= 13;
  paragraph(resume.selectedProject.description, 9, 11.2, 9, "- ");
  resume.additionalProjects.forEach((project) => {
    y -= 3;
    text(project.name, left, y, 8.9, true);
    text(project.dates, 478, y, 8.1);
    y -= 12;
    paragraph(project.description, 8.7, 10.9, 9, "- ");
  });

  section("Research & Credentials");
  paragraph(`${resume.research} Most recent: ${candidate.publications[0].title}.`, 8.8, 11, 9, "- ");
  y -= 1;
  paragraph(resume.credentials, 8.8, 11, 9, "- ");

  if (y < 42) {
    throw new Error(`${job.company} resume exceeded the one-page safe area`);
  }

  return pdfObjects(commands.join("\n"));
}

export function resumeFilename(job: Job) {
  const candidateName = candidate.name.replace(/[^a-z0-9]+/gi, "_");
  return `${candidateName}_${job.company.replace(/[^a-z0-9]+/gi, "_")}_${job.title.replace(/[^a-z0-9]+/gi, "_")}.pdf`;
}

export function downloadResume(job: Job) {
  const bytes = buildResumePdf(job);
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = resumeFilename(job);
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
