import assert from "node:assert/strict";
import test from "node:test";

import {
  assessEligibility,
  hasPartTimePattern,
  isRelevant,
} from "../app/lib/discovery.ts";

test("keeps relevant internship roles", () => {
  assert.equal(
    isRelevant("Machine Learning Intern", "Build Python classification models."),
    true,
  );
});

test("accepts explicit part-time AI and research roles", () => {
  assert.equal(
    isRelevant("Part-time Machine Learning Engineer", "Develop and evaluate production models."),
    true,
  );
  assert.equal(
    isRelevant("Computer Vision Research Assistant", "Work 15 hours per week on image classification."),
    true,
  );
});

test("accepts part-time software roles only with technical AI responsibilities", () => {
  assert.equal(
    isRelevant("Part-time Software Developer", "Build and integrate LLM features into a customer workflow."),
    true,
  );
  assert.equal(
    isRelevant("Part-time Software Developer", "Maintain the company website. The company also uses AI."),
    false,
  );
});

test("rejects unrelated, senior, and full-time-only roles", () => {
  assert.equal(isRelevant("Part-time Office Assistant", "Support an AI startup's finance team."), false);
  assert.equal(isRelevant("Senior Part-time ML Engineer", "Build machine-learning models."), false);
  assert.equal(isRelevant("Machine Learning Engineer", "This is a full-time permanent role."), false);
});

test("recognises reduced weekly hours", () => {
  assert.equal(hasPartTimePattern("The role is 18 hours per week."), true);
  assert.equal(hasPartTimePattern("This is a full-time role."), false);
});

test("flags substantial term-time hours while keeping lighter part-time work likely", () => {
  const lighter = assessEligibility(
    "Part-time AI Engineer",
    "Work 15 hours per week on LLM evaluation.",
    "London",
    "Hybrid",
  );
  const substantial = assessEligibility(
    "Part-time AI Engineer",
    "Work 30 hours per week on LLM evaluation.",
    "London",
    "Hybrid",
  );

  assert.equal(lighter.eligibility, "likely");
  assert.match(lighter.note, /part-time pattern/i);
  assert.equal(substantial.eligibility, "check");
  assert.match(substantial.note, /substantial during term/i);
});
