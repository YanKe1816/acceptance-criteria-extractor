export const homeHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Acceptance Criteria Extractor</title>
    <style>
      :root { color-scheme: light; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #17202a; background: #f7f8fb; }
      body { margin: 0; line-height: 1.6; }
      header { background: #ffffff; border-bottom: 1px solid #d8dee8; }
      nav, main, footer { width: min(980px, calc(100% - 32px)); margin: 0 auto; }
      nav { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; padding: 18px 0; }
      nav strong { margin-right: auto; }
      nav a { color: #174ea6; text-decoration: none; font-weight: 600; }
      main { padding: 44px 0; }
      section { margin-top: 30px; }
      h1 { font-size: clamp(2rem, 5vw, 3.5rem); line-height: 1.08; margin: 0 0 16px; }
      h2 { font-size: 1.25rem; margin: 0 0 10px; }
      p.lede { font-size: 1.18rem; max-width: 760px; }
      ul { padding-left: 22px; }
      code { background: #eef2f7; padding: 2px 5px; border-radius: 4px; }
      footer { padding: 28px 0 40px; color: #526070; border-top: 1px solid #d8dee8; }
    </style>
  </head>
  <body>
    <header>
      <nav aria-label="Primary navigation">
        <strong>Acceptance Criteria Extractor</strong>
        <a href="/">Home</a>
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
        <a href="/support">Support</a>
      </nav>
    </header>
    <main>
      <h1>Acceptance Criteria Extractor</h1>
      <p class="lede">Extracts acceptance criteria that are explicitly written in user-provided requirements, specifications, user stories, or testing notes.</p>

      <section>
        <h2>What This App Does</h2>
        <ul>
          <li>Extracts acceptance criteria explicitly written in the source text.</li>
          <li>Recognizes clear labels such as <code>Acceptance Criteria</code>, <code>Expected Result</code>, and Given/When/Then statements.</li>
          <li>Returns structured extraction results for review and downstream organization.</li>
          <li>Can return a successful empty result when no explicit acceptance criteria are present.</li>
          <li>Does not convert background context, design wishes, or future ideas into acceptance criteria.</li>
        </ul>
      </section>

      <section>
        <h2>When ChatGPT Should Use It</h2>
        <ul>
          <li>When a user asks to extract explicit acceptance criteria from requirement text.</li>
          <li>When a user asks to identify Given/When/Then statements in a user story.</li>
          <li>When a user asks to organize explicit expected results from a specification.</li>
          <li>When the task is limited to reporting criteria already present in the source.</li>
        </ul>
      </section>

      <section>
        <h2>Input</h2>
        <p>The tool accepts text supplied by the user, such as requirement notes, user stories, feature specifications, testing notes, or task descriptions that may contain explicit acceptance criteria.</p>
      </section>

      <section>
        <h2>Output</h2>
        <p>The tool returns structured content with <code>status</code>, <code>criteria</code>, <code>criteria_count</code>, and <code>errors</code>. Each criterion includes its text, category, source fragment, and structured arrays for explicit details such as preconditions, trigger actions, expected results, boundary conditions, error states, and verification methods when present.</p>
      </section>

      <section>
        <h2>Available Tools</h2>
        <p><code>extract_acceptance_criteria</code></p>
      </section>

      <section>
        <h2>MCP Endpoint</h2>
        <p><code>POST /mcp</code></p>
        <p>Production MCP URL: <code>https://acceptance-criteria-extractor.sidcraigau.workers.dev/mcp</code></p>
      </section>

      <section>
        <h2>What This App Does Not Do</h2>
        <ul>
          <li>Does not generate missing acceptance criteria.</li>
          <li>Does not rewrite or improve source content.</li>
          <li>Does not evaluate acceptance criteria quality.</li>
          <li>Does not create test cases or run acceptance tests.</li>
          <li>Does not decide whether a project passes acceptance.</li>
          <li>Does not create or modify Jira, GitHub Issues, code, documents, or external systems.</li>
          <li>Does not send, publish, approve, delete, or submit content.</li>
        </ul>
      </section>

      <section>
        <h2>Data Handling</h2>
        <p>Input is used to produce the current extraction result. The app does not require login, does not use a database to store user input, and does not call external APIs.</p>
      </section>

      <section>
        <h2>Support</h2>
        <p>Contact <a href="mailto:sidcraigau@gmail.com">sidcraigau@gmail.com</a>.</p>
      </section>
    </main>
    <footer>Acceptance Criteria Extractor · Read-only extraction for explicit acceptance criteria.</footer>
  </body>
</html>`;
