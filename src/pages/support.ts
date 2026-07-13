export const supportHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Support - Acceptance Criteria Extractor</title>
    <style>
      :root { font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #17202a; background: #f7f8fb; }
      body { margin: 0; line-height: 1.6; }
      header { background: #ffffff; border-bottom: 1px solid #d8dee8; }
      nav, main, footer { width: min(980px, calc(100% - 32px)); margin: 0 auto; }
      nav { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; padding: 18px 0; }
      nav strong { margin-right: auto; }
      nav a { color: #174ea6; text-decoration: none; font-weight: 600; }
      main { padding: 44px 0; }
      section { margin-top: 26px; }
      h1 { font-size: clamp(2rem, 5vw, 3rem); line-height: 1.1; margin: 0 0 12px; }
      h2 { font-size: 1.18rem; margin: 0 0 8px; }
      ul { padding-left: 22px; }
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
      <h1>Support</h1>
      <section><h2>Support Email</h2><p><a href="mailto:sidcraigau@gmail.com">sidcraigau@gmail.com</a></p></section>
      <section><h2>What to Include</h2><ul><li>A short issue summary.</li><li>The type of input used.</li><li>Expected result.</li><li>Actual result.</li><li>Error information that is safe to share.</li><li>Approximate time the issue occurred.</li></ul></section>
      <section><h2>Support Scope</h2><ul><li>Page access issues.</li><li>MCP connection issues.</li><li>Tool return errors.</li><li>Structured result issues.</li><li>Privacy and Terms questions.</li></ul></section>
      <section><h2>Non-support Scope</h2><ul><li>Writing new acceptance criteria.</li><li>Judging whether a project passes acceptance.</li><li>Running real tests.</li><li>Modifying project management systems.</li><li>Changing code or external resources.</li><li>Providing advice unrelated to this app.</li></ul></section>
      <section><h2>Data and Privacy Questions</h2><p>For privacy questions, include only information that is safe to share. Do not send sensitive source text unless it is necessary and appropriate.</p></section>
      <section><h2>App Boundary Reminder</h2><p>Acceptance Criteria Extractor is a read-only tool for extracting explicit acceptance criteria from user-provided text. It does not create, modify, send, approve, publish, delete, or execute external actions.</p></section>
    </main>
    <footer>Acceptance Criteria Extractor · Support.</footer>
  </body>
</html>`;
