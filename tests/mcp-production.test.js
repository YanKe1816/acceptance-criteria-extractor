import assert from "node:assert/strict";
import Ajv from "ajv";
import { outputSchema } from "../dist/src/core.js";

const BASE_URL = process.env.PRODUCTION_BASE_URL || "https://acceptance-criteria-extractor.sidcraigau.workers.dev";
const MCP_URL = `${BASE_URL}/mcp`;
const EXPECTED_CHALLENGE = process.env.OPENAI_APPS_CHALLENGE_EXPECTED || "test";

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
assert.equal(await challenge.text(), EXPECTED_CHALLENGE);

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

const positive = await toolCall({
  source_text: "Acceptance Criteria: The system must return a confirmation message after the user successfully submits the registration form."
});
assert.equal(positive.status, "success");
assert.equal(positive.criteria_count, 1);
assert.deepEqual(positive.errors, []);

const errorResult = await toolCall({});
assert.equal(errorResult.status, "error");
assert.equal(errorResult.errors[0].code, "missing_required_input");
assert.equal(errorResult.errors[0].field, "source_text");
assert.deepEqual(errorResult.criteria, []);
assert.equal(errorResult.criteria_count, 0);

console.log("Production MCP regression tests passed.");
