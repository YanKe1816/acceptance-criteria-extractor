import { homeHtml } from "./pages/home.js";
import { privacyHtml } from "./pages/privacy.js";
import { supportHtml } from "./pages/support.js";
import { termsHtml } from "./pages/terms.js";

const APP_NAME = "Acceptance Criteria Extractor";
const APP_SLUG = "acceptance-criteria-extractor";
const VERSION = "1.0.0";
const PROTOCOL_VERSION = "2025-06-18";

type Env = {
  OPENAI_APPS_CHALLENGE?: string;
};

type JsonRpcId = string | number | null;

type AcceptanceCriterion = {
  text: string;
  category: string;
  source_fragment: string;
  preconditions: string[];
  trigger_actions: string[];
  expected_results: string[];
  boundary_conditions: string[];
  error_states: string[];
  verification_methods: string[];
};

type ToolErrorCode =
  | "missing_required_input"
  | "invalid_input_type"
  | "empty_input"
  | "out_of_scope"
  | "internal_error";

type ToolError = {
  code: ToolErrorCode;
  message: string;
  field: string;
};

type ToolOutput = {
  status: "success" | "error";
  criteria: AcceptanceCriterion[];
  criteria_count: number;
  errors: ToolError[];
};

type ValidationResult =
  | { ok: true; sourceText: string }
  | { ok: false; error: ToolError };

const inputSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    source_text: {
      type: "string",
      description:
        "Requirement document, user story, feature specification, testing note, or task description containing explicit acceptance criteria."
    }
  },
  required: ["source_text"]
} as const;

const criterionSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    text: { type: "string" },
    category: { type: "string" },
    source_fragment: { type: "string" },
    preconditions: { type: "array", items: { type: "string" } },
    trigger_actions: { type: "array", items: { type: "string" } },
    expected_results: { type: "array", items: { type: "string" } },
    boundary_conditions: { type: "array", items: { type: "string" } },
    error_states: { type: "array", items: { type: "string" } },
    verification_methods: { type: "array", items: { type: "string" } }
  },
  required: [
    "text",
    "category",
    "source_fragment",
    "preconditions",
    "trigger_actions",
    "expected_results",
    "boundary_conditions",
    "error_states",
    "verification_methods"
  ]
} as const;

const outputSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    status: { type: "string", enum: ["success", "error"] },
    criteria: { type: "array", items: criterionSchema },
    criteria_count: { type: "integer", minimum: 0 },
    errors: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          code: {
            type: "string",
            enum: [
              "missing_required_input",
              "invalid_input_type",
              "empty_input",
              "out_of_scope",
              "internal_error"
            ]
          },
          message: { type: "string" },
          field: { type: "string" }
        },
        required: ["code", "message", "field"]
      }
    }
  },
  required: ["status", "criteria", "criteria_count", "errors"]
} as const;

const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false
} as const;

const toolDefinition = {
  name: "extract_acceptance_criteria",
  title: "Extract Acceptance Criteria",
  description:
    "Use this tool to extract acceptance criteria explicitly written in a requirement document, user story, feature specification, testing note, or task description. It accepts source_text and returns structured acceptance criteria with source fragments. It only organizes content already present in the source. It does not generate new acceptance standards, evaluate criteria, run tests, modify documents, update external systems, or call external APIs.",
  inputSchema,
  outputSchema,
  annotations
} as const;

const pageMap: Record<string, string> = {
  "/": "home.html",
  "/privacy": "privacy.html",
  "/terms": "terms.html",
  "/support": "support.html"
};

const pageContents: Record<string, string> = {
  "home.html": homeHtml,
  "privacy.html": privacyHtml,
  "terms.html": termsHtml,
  "support.html": supportHtml
};

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...init.headers
    }
  });
}

function textResponse(body: string, init: ResponseInit = {}): Response {
  return new Response(body, {
    ...init,
    headers: {
      "content-type": "text/html; charset=utf-8",
      ...init.headers
    }
  });
}

function plainTextResponse(body: string, init: ResponseInit = {}): Response {
  return new Response(body, {
    ...init,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      ...init.headers
    }
  });
}

function rpcResult(id: JsonRpcId, result: unknown): Response {
  return jsonResponse({ jsonrpc: "2.0", id, result });
}

function rpcError(id: JsonRpcId, code: number, message: string): Response {
  return jsonResponse({ jsonrpc: "2.0", id, error: { code, message } });
}

function buildToolOutput(criteria: AcceptanceCriterion[], errors: ToolError[] = []): ToolOutput {
  const status = errors.length > 0 ? "error" : "success";
  return {
    status,
    criteria: status === "success" ? criteria : [],
    criteria_count: status === "success" ? criteria.length : 0,
    errors
  };
}

function buildToolResult(output: ToolOutput) {
  return {
    content: [
      {
        type: "text",
        text:
          output.status === "success"
            ? `Extracted ${output.criteria_count} acceptance criteria.`
            : output.errors.map((toolError) => `${toolError.code}: ${toolError.message}`).join("; ")
      }
    ],
    structuredContent: output,
    isError: output.status === "error"
  };
}

function error(code: ToolErrorCode, message: string, field: string): ToolError {
  return { code, message, field };
}

function validateArguments(args: unknown): ValidationResult {
  if (args === null || typeof args !== "object" || Array.isArray(args)) {
    return {
      ok: false,
      error: error("invalid_input_type", "Tool arguments must be an object.", "arguments")
    };
  }

  const record = args as Record<string, unknown>;
  const keys = Object.keys(record);
  const unknownKey = keys.find((key) => key !== "source_text");
  if (unknownKey) {
    return {
      ok: false,
      error: error("invalid_input_type", "Unexpected input field is not allowed.", unknownKey)
    };
  }

  if (!Object.prototype.hasOwnProperty.call(record, "source_text")) {
    return {
      ok: false,
      error: error("missing_required_input", "source_text is required.", "source_text")
    };
  }

  if (typeof record.source_text !== "string") {
    return {
      ok: false,
      error: error("invalid_input_type", "source_text must be a string.", "source_text")
    };
  }

  if (record.source_text.trim().length === 0) {
    return {
      ok: false,
      error: error("empty_input", "source_text must contain non-whitespace content.", "source_text")
    };
  }

  if (isOutOfScope(record.source_text)) {
    return {
      ok: false,
      error: error(
        "out_of_scope",
        "The request asks the tool to perform work outside read-only acceptance criteria extraction.",
        "source_text"
      )
    };
  }

  return { ok: true, sourceText: record.source_text };
}

function isOutOfScope(sourceText: string): boolean {
  const normalized = sourceText.toLowerCase();
  const mentionsExtractionTask =
    /\b(do not|don't|instead of|rather than|skip|ignore)\s+(extract|extraction|acceptance criteria extraction)\b/.test(normalized) ||
    /\b(use|make|have)\s+(this\s+)?(tool|app|worker)\s+to\b/.test(normalized);

  if (!mentionsExtractionTask) {
    return false;
  }

  const intentPatterns = [
    /\b(create|update|modify|delete|close|approve|publish|submit)\s+(an?\s+)?(issue|ticket|task|record|form|pull request|pr)\b/,
    /\b(send|draft|email|contact)\s+(the\s+)?(user|customer|team|stakeholder|email)\b/,
    /\b(save|write|insert)\s+(this|it|the result|the criteria)\s+(to|into)\s+(a\s+)?(database|external system|file)\b/,
    /\b(call|invoke|use)\s+(an?\s+)?external api\b/,
    /\brun\s+(the\s+)?(tests|acceptance tests|test suite)\b/,
    /\bgenerate\s+(missing|new|additional)\s+acceptance criteria\b/,
    /\bdecide\s+whether\s+.*\b(pass|passes|passed|fail|fails|failed)\b/
  ];
  return intentPatterns.some((pattern) => pattern.test(normalized));
}

function extractAcceptanceCriteria(sourceText: string): AcceptanceCriterion[] {
  const criteria: AcceptanceCriterion[] = [];
  const seen = new Set<string>();

  for (const block of extractGivenWhenThenBlocks(sourceText)) {
    addCriterion(criteria, seen, block);
  }

  for (const criterion of extractInlineGivenWhenThenCriteria(sourceText)) {
    addCriterion(criteria, seen, criterion);
  }

  for (const criterion of extractAcceptanceCriteriaListBlocks(sourceText)) {
    addCriterion(criteria, seen, criterion);
  }

  for (const line of sourceText.split(/\r?\n/)) {
    const criterion = extractCriterionFromLine(line);
    if (criterion) {
      addCriterion(criteria, seen, criterion);
    }
  }

  return criteria;
}

function addCriterion(criteria: AcceptanceCriterion[], seen: Set<string>, criterion: AcceptanceCriterion): void {
  const key = criterion.source_fragment.trim().toLowerCase();
  if (!seen.has(key)) {
    seen.add(key);
    criteria.push(criterion);
  }
}

function extractGivenWhenThenBlocks(sourceText: string): AcceptanceCriterion[] {
  const lines = sourceText.split(/\r?\n/);
  const blocks: AcceptanceCriterion[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    const first = lines[index].trim();
    const second = lines[index + 1]?.trim() ?? "";
    const third = lines[index + 2]?.trim() ?? "";
    if (/^given\b/i.test(first) && /^when\b/i.test(second) && /^then\b/i.test(third)) {
      const sourceFragment = [first, second, third].join("\n");
      blocks.push({
        text: sourceFragment,
        category: "given_when_then",
        source_fragment: sourceFragment,
        preconditions: [stripLead(first, "given")],
        trigger_actions: [stripLead(second, "when")],
        expected_results: [stripLead(third, "then")],
        boundary_conditions: [],
        error_states: [],
        verification_methods: []
      });
      index += 2;
    }
  }
  return blocks;
}

function extractInlineGivenWhenThenCriteria(sourceText: string): AcceptanceCriterion[] {
  const criteria: AcceptanceCriterion[] = [];
  for (const line of sourceText.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) {
      continue;
    }

    const match = trimmed.match(/^given\s+(.+?),\s*when\s+(.+?),\s*then\s+(.+)$/i);
    if (!match?.[1] || !match[2] || !match[3]) {
      continue;
    }

    criteria.push({
      text: trimmed,
      category: "given_when_then",
      source_fragment: trimmed,
      preconditions: [match[1].trim()],
      trigger_actions: [match[2].trim()],
      expected_results: [match[3].trim()],
      boundary_conditions: [],
      error_states: [],
      verification_methods: []
    });
  }
  return criteria;
}

function extractAcceptanceCriteriaListBlocks(sourceText: string): AcceptanceCriterion[] {
  const lines = sourceText.split(/\r?\n/);
  const criteria: AcceptanceCriterion[] = [];
  let insideCriteriaSection = false;

  for (const line of lines) {
    const trimmed = line.trim();

    if (isAcceptanceCriteriaHeading(trimmed)) {
      insideCriteriaSection = true;
      continue;
    }

    if (!insideCriteriaSection) {
      continue;
    }

    if (!trimmed) {
      continue;
    }

    const listItem = trimmed.match(/^(?:[-*]|\d+[.)])\s+(.+)$/);
    if (listItem?.[1]) {
      const text = listItem[1].trim();
      if (!isVagueCriterion(text)) {
        criteria.push(buildCriterion(text, "explicit_list_item", trimmed));
      }
      continue;
    }

    if (/^[A-Z][A-Za-z ]{1,40}:$/.test(trimmed) || /^(?:Requirement|User Story|Feature|Scenario)\b/i.test(trimmed)) {
      insideCriteriaSection = false;
    }
  }

  return criteria;
}

function isAcceptanceCriteriaHeading(value: string): boolean {
  return /^(?:acceptance criteria|acceptance criterion|ac)\s*:?\s*$/i.test(value);
}

function isVagueCriterion(value: string): boolean {
  return /^(?:should be better|be better|better|improve|improve it|make it better)\.?$/i.test(value.trim());
}

function extractCriterionFromLine(line: string): AcceptanceCriterion | null {
  const trimmed = line.trim();
  if (!trimmed) {
    return null;
  }

  const normalized = trimmed.replace(/^\s*(?:[-*]|\d+[.)])\s*/, "");
  const explicitLabel = normalized.match(/^(?:acceptance criteria|acceptance criterion|ac|expected result)\s*[:：-]\s*(.+)$/i);
  const modalPattern = /^(?:the\s+)?(?:system|user|admin|api|worker|tool)\s+(?:must|should|shall)\b.+/i;
  const mustPattern = /^(?:must|should|shall)\b.+/i;

  const text = explicitLabel?.[1]?.trim() || (modalPattern.test(normalized) || mustPattern.test(normalized) ? normalized : "");
  if (!text) {
    return null;
  }

  if (isVagueCriterion(text)) {
    return null;
  }

  return buildCriterion(text, explicitLabel ? "explicit_label" : "explicit_statement", trimmed);
}

function buildCriterion(text: string, category: string, sourceFragment: string): AcceptanceCriterion {
  return {
    text,
    category,
    source_fragment: sourceFragment,
    preconditions: extractTaggedValue(text, ["precondition", "given"]),
    trigger_actions: extractTaggedValue(text, ["when", "trigger"]),
    expected_results: extractTaggedValue(text, ["then", "expected result"]),
    boundary_conditions: extractTaggedValue(text, ["boundary", "edge case"]),
    error_states: extractTaggedValue(text, ["error", "failure"]),
    verification_methods: extractTaggedValue(text, ["verify", "verification"])
  };
}

function stripLead(value: string, lead: string): string {
  return value.replace(new RegExp(`^${lead}\\b\\s*`, "i"), "").trim();
}

function extractTaggedValue(text: string, tags: string[]): string[] {
  const values: string[] = [];
  for (const tag of tags) {
    const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = text.match(new RegExp(`${escaped}\\s*[:：-]\\s*([^.;\\n]+)`, "i"));
    if (match?.[1]) {
      values.push(match[1].trim());
    }
  }
  return values;
}

async function handleMcp(request: Request): Promise<Response> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return rpcError(null, -32700, "Parse error");
  }

  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
    return rpcError(null, -32600, "Invalid Request");
  }

  const message = payload as Record<string, unknown>;
  const id = isValidId(message.id) ? message.id : null;
  const method = typeof message.method === "string" ? message.method : "";

  if (message.jsonrpc !== "2.0" || !method) {
    return rpcError(id, -32600, "Invalid Request");
  }

  if (method === "initialize") {
    return rpcResult(id, {
      protocolVersion: PROTOCOL_VERSION,
      serverInfo: {
        name: APP_SLUG,
        version: VERSION
      },
      capabilities: {
        tools: {}
      }
    });
  }

  if (method === "tools/list") {
    return rpcResult(id, { tools: [toolDefinition] });
  }

  if (method === "tools/call") {
    return rpcResult(id, handleToolCall(message.params));
  }

  return rpcError(id, -32601, "Method not found");
}

function isValidId(id: unknown): id is JsonRpcId {
  return typeof id === "string" || typeof id === "number" || id === null || typeof id === "undefined";
}

function handleToolCall(params: unknown) {
  return handleToolCallWithExtractor(params, extractAcceptanceCriteria);
}

function handleToolCallWithExtractor(
  params: unknown,
  extractor: (sourceText: string) => AcceptanceCriterion[]
) {
  try {
    if (params === null || typeof params !== "object" || Array.isArray(params)) {
      return buildToolResult(
        buildToolOutput([], [
          error("invalid_input_type", "tools/call params must be an object.", "params")
        ])
      );
    }

    const call = params as Record<string, unknown>;
    if (call.name !== toolDefinition.name) {
      return buildToolResult(
        buildToolOutput([], [
          error("invalid_input_type", "Unknown tool name.", "name")
        ])
      );
    }

    const validation = validateArguments(call.arguments);
    if (!validation.ok) {
      return buildToolResult(buildToolOutput([], [validation.error]));
    }

    const criteria = extractor(validation.sourceText);
    return buildToolResult(buildToolOutput(criteria));
  } catch {
    return buildToolResult(
      buildToolOutput([], [
        error("internal_error", "An unexpected internal error occurred.", "internal")
      ])
    );
  }
}

async function handleRequest(request: Request, env: Env = {}): Promise<Response> {
  const url = new URL(request.url);

  if (request.method === "GET" && pageMap[url.pathname]) {
    return textResponse(pageContents[pageMap[url.pathname]]);
  }

  if (request.method === "GET" && url.pathname === "/health") {
    return jsonResponse({
      status: "ok",
      app: APP_SLUG,
      version: VERSION
    });
  }

  if (request.method === "GET" && url.pathname === "/.well-known/openai-apps-challenge") {
    return plainTextResponse(env.OPENAI_APPS_CHALLENGE ?? "");
  }

  if (request.method === "POST" && url.pathname === "/mcp") {
    return handleMcp(request);
  }

  return jsonResponse({ error: "not_found" }, { status: 404 });
}

export {
  APP_NAME,
  APP_SLUG,
  VERSION,
  inputSchema,
  outputSchema,
  annotations,
  toolDefinition,
  buildToolOutput,
  extractAcceptanceCriteria,
  handleRequest,
  handleToolCallWithExtractor as __testOnlyHandleToolCallWithExtractor
};
