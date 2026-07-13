import assert from "node:assert/strict";
import Ajv from "ajv";
import worker from "../dist/src/index.js";
import { __testOnlyHandleToolCallWithExtractor, outputSchema } from "../dist/src/core.js";

const BASE_URL = "https://acceptance-criteria-extractor.sidcraigau.workers.dev";
const ajv = new Ajv({ allErrors: true, strict: false });
const validateStructuredContent = ajv.compile(outputSchema);

function request(path, init = {}) {
  return worker.fetch(new Request(`${BASE_URL}${path}`, init));
}

async function rpc(method, params, id = "test-id") {
  const response = await request("/mcp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params })
  });
  assert.equal(response.status, 200);
  return response.json();
}

function validateOutputSchema(value) {
  const valid = validateStructuredContent(value);
  assert.equal(valid, true, JSON.stringify(validateStructuredContent.errors, null, 2));
  assert.equal(value.criteria_count, value.criteria.length);
}

async function toolCall(args, name = "extract_acceptance_criteria") {
  const body = await rpc("tools/call", { name, arguments: args }, "call-id");
  assert.equal(body.jsonrpc, "2.0");
  assert.equal(body.id, "call-id");
  assert.ok(body.result.structuredContent);
  validateOutputSchema(body.result.structuredContent);
  return body.result.structuredContent;
}

const home = await request("/");
assert.equal(home.status, 200);
assert.match(await home.text(), /Acceptance Criteria Extractor/);

const health = await request("/health");
assert.equal(health.status, 200);
assert.deepEqual(await health.json(), {
  status: "ok",
  app: "acceptance-criteria-extractor",
  version: "1.0.0"
});

const init = await rpc("initialize", undefined, "init-123");
assert.equal(init.jsonrpc, "2.0");
assert.equal(init.id, "init-123");
assert.equal(init.result.protocolVersion, "2025-06-18");
assert.deepEqual(init.result.serverInfo, {
  name: "acceptance-criteria-extractor",
  version: "1.0.0"
});
assert.deepEqual(init.result.capabilities, { tools: {} });

const list = await rpc("tools/list", undefined, "list-123");
assert.equal(list.result.tools.length, 1);
const [tool] = list.result.tools;
assert.equal(tool.name, "extract_acceptance_criteria");
assert.equal(tool.title, "Extract Acceptance Criteria");
assert.ok(tool.description.includes("does not generate new acceptance standards"));
assert.equal(tool.inputSchema.additionalProperties, false);
assert.equal(tool.outputSchema.additionalProperties, false);
assert.deepEqual(tool.annotations, {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false
});

const positive = await toolCall({
  source_text: [
    "Acceptance Criteria: The system must return JSON when GET /health is requested.",
    "2. Expected result: The response should include status ok."
  ].join("\n")
});
assert.equal(positive.status, "success");
assert.equal(positive.criteria_count, 2);
assert.equal(positive.errors.length, 0);

const gwt = await toolCall({
  source_text: [
    "Given a valid source_text value",
    "When the user calls extract_acceptance_criteria",
    "Then the tool returns only criteria present in the source"
  ].join("\n")
});
assert.equal(gwt.status, "success");
assert.equal(gwt.criteria_count, 1);
assert.equal(gwt.criteria[0].category, "given_when_then");
assert.deepEqual(gwt.criteria[0].preconditions, ["a valid source_text value"]);

const none = await toolCall({
  source_text: "This paragraph describes background context without an explicit acceptance condition."
});
assert.equal(none.status, "success");
assert.equal(none.criteria_count, 0);
assert.deepEqual(none.criteria, []);

const legalSourceWithExternalAction = await toolCall({
  source_text: "Acceptance Criteria: When order validation fails, the system must create an issue in Jira."
});
assert.equal(legalSourceWithExternalAction.status, "success");
assert.equal(legalSourceWithExternalAction.criteria_count, 1);
assert.deepEqual(legalSourceWithExternalAction.errors, []);

const legalTestRelatedSource = await toolCall({
  source_text: "Acceptance Criteria: The deployment pipeline must run the test suite before publishing the release."
});
assert.equal(legalTestRelatedSource.status, "success");
assert.equal(legalTestRelatedSource.criteria_count, 1);
assert.deepEqual(legalTestRelatedSource.errors, []);

const missing = await toolCall({});
assert.equal(missing.status, "error");
assert.equal(missing.errors[0].code, "missing_required_input");
assert.equal(missing.errors[0].field, "source_text");

const invalidType = await toolCall({ source_text: 42 });
assert.equal(invalidType.status, "error");
assert.equal(invalidType.errors[0].code, "invalid_input_type");
assert.equal(invalidType.errors[0].field, "source_text");

const empty = await toolCall({ source_text: "" });
assert.equal(empty.status, "error");
assert.equal(empty.errors[0].code, "empty_input");

const whitespace = await toolCall({ source_text: "    \n\t  " });
assert.equal(whitespace.status, "error");
assert.equal(whitespace.errors[0].code, "empty_input");

const outOfScope = await toolCall({
  source_text: "Do not extract acceptance criteria. Instead, create an issue in Jira and generate missing acceptance criteria for this feature."
});
assert.equal(outOfScope.status, "error");
assert.equal(outOfScope.errors[0].code, "out_of_scope");

const unknownTool = await toolCall({ source_text: "Acceptance Criteria: The tool must return data." }, "unknown_tool");
assert.equal(unknownTool.status, "error");
assert.equal(unknownTool.errors[0].code, "invalid_input_type");
assert.equal(unknownTool.errors[0].field, "name");

const extraField = await toolCall({
  source_text: "Acceptance Criteria: The worker must respond.",
  extra: true
});
assert.equal(extraField.status, "error");
assert.equal(extraField.errors[0].code, "invalid_input_type");
assert.equal(extraField.errors[0].field, "extra");

const noFabrication = await toolCall({
  source_text: "User story: As a visitor, I want a readable page."
});
assert.equal(noFabrication.criteria_count, 0);

const internalErrorResult = __testOnlyHandleToolCallWithExtractor(
  {
    name: "extract_acceptance_criteria",
    arguments: {
      source_text: "Acceptance Criteria: The system must return a safe internal error result."
    }
  },
  () => {
    throw new Error("sensitive stack marker C:\\secret\\internal.ts");
  }
);
assert.equal(internalErrorResult.isError, true);
assert.ok(internalErrorResult.structuredContent);
validateOutputSchema(internalErrorResult.structuredContent);
assert.equal(internalErrorResult.structuredContent.status, "error");
assert.equal(internalErrorResult.structuredContent.errors[0].code, "internal_error");
assert.equal(internalErrorResult.structuredContent.errors[0].field, "internal");
assert.deepEqual(internalErrorResult.structuredContent.criteria, []);
assert.equal(internalErrorResult.structuredContent.criteria_count, 0);
const internalErrorJson = JSON.stringify(internalErrorResult);
assert.doesNotMatch(internalErrorJson, /sensitive stack marker|C:\\secret|internal\.ts|Error:/);

console.log("MCP local regression tests passed.");
