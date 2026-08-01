import assert from "node:assert/strict";
import Ajv from "ajv";
import { outputSchema } from "../dist/src/core.js";

const BASE_URL = process.env.PRODUCTION_BASE_URL || "https://acceptance-criteria-extractor.sidcraigau.workers.dev";
const MCP_URL = `${BASE_URL}/mcp`;
const EXPECTED_CHALLENGE = process.env.OPENAI_APPS_CHALLENGE_EXPECTED;

const ajv = new Ajv({ allErrors: true, strict: false });
const validateStructuredContent = ajv.compile(outputSchema);

async function get(path) {
  return fetch(`${BASE_URL}${path}`);
}

async function rpc(method, params, id = "prod-test-id") {
  const response = await fetch(MCP_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params })
  });
  assert.equal(response.status, 200);
  return response.json();
}

function validateOutput(value) {
  const valid = validateStructuredContent(value);
  assert.equal(valid, true, JSON.stringify(validateStructuredContent.errors, null, 2));
  assert.equal(value.criteria_count, value.criteria.length);
}

const caseAInput = [
  "User Story US-101",
  "",
  "As a registered user, I want to reset my password so that I can regain access to my account.",
  "",
  "Acceptance Criteria:",
  "- A reset link is sent to the registered email address.",
  "- The reset link expires after 30 minutes.",
  "- A used reset link cannot be used again."
].join("\n");

const caseAExpected = [
  "A reset link is sent to the registered email address.",
  "The reset link expires after 30 minutes.",
  "A used reset link cannot be used again."
];

const caseBInput = [
  "Requirement REQ-202: Export monthly account reports.",
  "",
  "Acceptance criteria:",
  "1. The report includes all completed transactions for the selected month.",
  "2. The report is available in CSV format.",
  "3. The exported file includes the account identifier."
].join("\n");

const caseCInput = [
  "Feature: Account lockout",
  "",
  "Scenario: Lock an account after repeated failures",
  "Given a registered account",
  "When five invalid passwords are submitted within ten minutes",
  "Then the account is locked for fifteen minutes"
].join("\n");

const caseDInput = "The team plans to improve the account settings page in a future release.";

const inlineGivenWhenThenInput = [
  "Given a completed report, when I click Export CSV, then a CSV file downloads.",
  "Given there is no data, when I export, then the app shows an empty-state CSV with headers only."
].join("\n");

const inlineGivenWhenThenExpected = [
  "Given a completed report, when I click Export CSV, then a CSV file downloads.",
  "Given there is no data, when I export, then the app shows an empty-state CSV with headers only."
];

async function toolCall(args) {
  const body = await rpc("tools/call", {
    name: "extract_acceptance_criteria",
    arguments: args
  }, "prod-call");
  assert.equal(body.jsonrpc, "2.0");
  assert.equal(body.id, "prod-call");
  assert.ok(body.result.structuredContent);
  validateOutput(body.result.structuredContent);
  return body.result.structuredContent;
}

for (const path of ["/", "/privacy", "/terms", "/support"]) {
  const response = await get(path);
  assert.equal(response.status, 200, `${path} status`);
  assert.match(response.headers.get("content-type") || "", /text\/html/i);
  const html = await response.text();
  assert.match(html, /Acceptance Criteria Extractor/);
  assert.match(html, /href="\//);
  assert.doesNotMatch(html, /TODO|lorem ipsum|Multi-App Hub|trycloudflare|placeholder/i);
  assert.match(html, /sidcraigau@gmail\.com/);
}

const challenge = await get("/.well-known/openai-apps-challenge");
assert.equal(challenge.status, 200);
assert.match(challenge.headers.get("content-type") || "", /text\/plain/i);
const challengeText = await challenge.text();
if (EXPECTED_CHALLENGE) {
  assert.equal(challengeText, EXPECTED_CHALLENGE);
} else {
  assert.notEqual(challengeText, "");
  assert.notEqual(challengeText, "test");
  assert.doesNotMatch(challengeText, /[{}<>"]/);
}

const health = await get("/health");
assert.equal(health.status, 200);
assert.deepEqual(await health.json(), {
  status: "ok",
  app: "acceptance-criteria-extractor",
  version: "1.0.0"
});

const init = await rpc("initialize", undefined, "prod-init");
assert.equal(init.id, "prod-init");
assert.equal(init.result.serverInfo.name, "acceptance-criteria-extractor");
assert.equal(init.result.serverInfo.version, "1.0.0");

const list = await rpc("tools/list", undefined, "prod-list");
assert.equal(list.result.tools.length, 1);
const [tool] = list.result.tools;
assert.equal(tool.name, "extract_acceptance_criteria");
assert.deepEqual(tool.annotations, {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false
});

const inlineGivenWhenThenRuns = [];
for (let index = 0; index < 3; index += 1) {
  const startedAt = performance.now();
  const output = await toolCall({ source_text: inlineGivenWhenThenInput });
  const latencyMs = Math.round(performance.now() - startedAt);
  assert.equal(output.status, "success");
  assert.equal(output.criteria_count, 2);
  assert.deepEqual(output.criteria.map((criterion) => criterion.text), inlineGivenWhenThenExpected);
  assert.equal(output.criteria[0].category, "given_when_then");
  assert.deepEqual(output.criteria[0].preconditions, ["a completed report"]);
  assert.deepEqual(output.criteria[0].trigger_actions, ["I click Export CSV"]);
  assert.deepEqual(output.criteria[0].expected_results, ["a CSV file downloads."]);
  assert.deepEqual(output.errors, []);
  inlineGivenWhenThenRuns.push({ output, latencyMs });
}
assert.deepEqual(inlineGivenWhenThenRuns[0].output, inlineGivenWhenThenRuns[1].output);
assert.deepEqual(inlineGivenWhenThenRuns[1].output, inlineGivenWhenThenRuns[2].output);

const caseARuns = [];
for (let index = 0; index < 3; index += 1) {
  const startedAt = performance.now();
  const output = await toolCall({ source_text: caseAInput });
  const latencyMs = Math.round(performance.now() - startedAt);
  assert.equal(output.status, "success");
  assert.equal(output.criteria_count, 3);
  assert.deepEqual(output.criteria.map((criterion) => criterion.text), caseAExpected);
  assert.deepEqual(output.errors, []);
  caseARuns.push({ output, latencyMs });
}
assert.deepEqual(caseARuns[0].output, caseARuns[1].output);
assert.deepEqual(caseARuns[1].output, caseARuns[2].output);

const caseB = await toolCall({ source_text: caseBInput });
assert.equal(caseB.status, "success");
assert.equal(caseB.criteria_count, 3);
assert.deepEqual(caseB.criteria.map((criterion) => criterion.text), [
  "The report includes all completed transactions for the selected month.",
  "The report is available in CSV format.",
  "The exported file includes the account identifier."
]);
assert.deepEqual(caseB.errors, []);

const caseC = await toolCall({ source_text: caseCInput });
assert.equal(caseC.status, "success");
assert.equal(caseC.criteria_count, 1);
assert.equal(caseC.criteria[0].category, "given_when_then");
assert.deepEqual(caseC.errors, []);

const singleInlineGivenWhenThen = await toolCall({
  source_text: "Given a signed-in user, when the user clicks Log out, then the current session ends."
});
assert.equal(singleInlineGivenWhenThen.status, "success");
assert.equal(singleInlineGivenWhenThen.criteria_count, 1);
assert.equal(singleInlineGivenWhenThen.criteria[0].category, "given_when_then");
assert.deepEqual(singleInlineGivenWhenThen.errors, []);

const caseD = await toolCall({ source_text: caseDInput });
assert.equal(caseD.status, "success");
assert.equal(caseD.criteria_count, 0);
assert.deepEqual(caseD.criteria, []);
assert.deepEqual(caseD.errors, []);

const errorResult = await toolCall({});
assert.equal(errorResult.status, "error");
assert.equal(errorResult.errors[0].code, "missing_required_input");
assert.equal(errorResult.errors[0].field, "source_text");
assert.deepEqual(errorResult.criteria, []);
assert.equal(errorResult.criteria_count, 0);

console.log("Production MCP regression tests passed.");
