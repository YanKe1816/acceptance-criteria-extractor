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

function assertCriteriaTexts(output, expectedTexts) {
  assert.equal(output.status, "success");
  assert.deepEqual(output.errors, []);
  assert.equal(output.criteria_count, expectedTexts.length);
  assert.deepEqual(output.criteria.map((criterion) => criterion.text), expectedTexts);
  for (const [index, text] of expectedTexts.entries()) {
    assert.ok(output.criteria[index].source_fragment.includes(text));
  }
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

const caseBExpected = [
  "The report includes all completed transactions for the selected month.",
  "The report is available in CSV format.",
  "The exported file includes the account identifier."
];

const inlineGivenWhenThenInput = [
  "Given a completed report, when I click Export CSV, then a CSV file downloads.",
  "Given there is no data, when I export, then the app shows an empty-state CSV with headers only."
].join("\n");

const inlineGivenWhenThenExpected = [
  "Given a completed report, when I click Export CSV, then a CSV file downloads.",
  "Given there is no data, when I export, then the app shows an empty-state CSV with headers only."
];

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

const caseA = await toolCall({ source_text: caseAInput });
assertCriteriaTexts(caseA, caseAExpected);

const inlineGivenWhenThen = await toolCall({ source_text: inlineGivenWhenThenInput });
assertCriteriaTexts(inlineGivenWhenThen, inlineGivenWhenThenExpected);
assert.equal(inlineGivenWhenThen.criteria[0].category, "given_when_then");
assert.deepEqual(inlineGivenWhenThen.criteria[0].preconditions, ["a completed report"]);
assert.deepEqual(inlineGivenWhenThen.criteria[0].trigger_actions, ["I click Export CSV"]);
assert.deepEqual(inlineGivenWhenThen.criteria[0].expected_results, ["a CSV file downloads."]);
assert.deepEqual(inlineGivenWhenThen.criteria[1].preconditions, ["there is no data"]);
assert.deepEqual(inlineGivenWhenThen.criteria[1].trigger_actions, ["I export"]);
assert.deepEqual(inlineGivenWhenThen.criteria[1].expected_results, ["the app shows an empty-state CSV with headers only."]);

const inlineGivenWhenThenRepeated = [];
for (let index = 0; index < 3; index += 1) {
  inlineGivenWhenThenRepeated.push(await toolCall({ source_text: inlineGivenWhenThenInput }));
}
assert.equal(inlineGivenWhenThenRepeated.length, 3);
for (const output of inlineGivenWhenThenRepeated) {
  assertCriteriaTexts(output, inlineGivenWhenThenExpected);
}
assert.deepEqual(inlineGivenWhenThenRepeated[0], inlineGivenWhenThenRepeated[1]);
assert.deepEqual(inlineGivenWhenThenRepeated[1], inlineGivenWhenThenRepeated[2]);

const singleInlineGivenWhenThen = await toolCall({
  source_text: "Given a signed-in user, when the user clicks Log out, then the current session ends."
});
assertCriteriaTexts(singleInlineGivenWhenThen, [
  "Given a signed-in user, when the user clicks Log out, then the current session ends."
]);

const caseARepeated = [];
for (let index = 0; index < 3; index += 1) {
  caseARepeated.push(await toolCall({ source_text: caseAInput }));
}
assert.equal(caseARepeated.length, 3);
for (const output of caseARepeated) {
  assertCriteriaTexts(output, caseAExpected);
}
assert.deepEqual(caseARepeated[0], caseARepeated[1]);
assert.deepEqual(caseARepeated[1], caseARepeated[2]);

const caseB = await toolCall({ source_text: caseBInput });
assertCriteriaTexts(caseB, caseBExpected);

const lowerCaseHeading = await toolCall({
  source_text: [
    "Acceptance criteria:",
    "* The dashboard shows active accounts.",
    "* The dashboard hides closed accounts."
  ].join("\n")
});
assertCriteriaTexts(lowerCaseHeading, [
  "The dashboard shows active accounts.",
  "The dashboard hides closed accounts."
]);

const headingWithBlankLine = await toolCall({
  source_text: [
    "Acceptance Criteria",
    "",
    "- The export button is visible to account owners.",
    "- The export action returns a CSV file."
  ].join("\n")
});
assertCriteriaTexts(headingWithBlankLine, [
  "The export button is visible to account owners.",
  "The export action returns a CSV file."
]);

const multipleRequirements = await toolCall({
  source_text: [
    "Requirement REQ-1",
    "Acceptance Criteria:",
    "- The profile page displays the saved email address.",
    "",
    "Requirement REQ-2",
    "Acceptance Criteria:",
    "- The billing page displays the current plan."
  ].join("\n")
});
assertCriteriaTexts(multipleRequirements, [
  "The profile page displays the saved email address.",
  "The billing page displays the current plan."
]);

const vagueOnly = await toolCall({
  source_text: [
    "Acceptance Criteria:",
    "- should be better"
  ].join("\n")
});
assert.equal(vagueOnly.status, "success");
assert.equal(vagueOnly.criteria_count, 0);
assert.deepEqual(vagueOnly.criteria, []);
assert.deepEqual(vagueOnly.errors, []);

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
