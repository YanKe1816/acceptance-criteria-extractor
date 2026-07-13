export const privacyHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Privacy - Acceptance Criteria Extractor</title>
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
      <h1>Privacy</h1>
      <section><h2>Data Collected</h2><p>The tool processes text and call parameters actively provided by the user for the current request.</p></section>
      <section><h2>How Input Is Used</h2><p>Input is used only to generate the extraction result for the current request.</p></section>
      <section><h2>How Output Is Generated</h2><p>The app applies deterministic extraction logic to identify acceptance criteria that are explicitly present in the submitted source text.</p></section>
      <section><h2>Retention</h2><p>The app does not use a database to store user input. The underlying hosting platform may process request logs according to its infrastructure operations.</p></section>
      <section><h2>External Sharing</h2><p>The app does not send user input to third parties.</p></section>
      <section><h2>External API Policy</h2><p>The app does not call external APIs.</p></section>
      <section><h2>Account and Login Policy</h2><p>The app itself does not require an account or login.</p></section>
      <section><h2>User Controls</h2><p>Users control the data they provide by avoiding submission of sensitive information that is not needed for extraction.</p></section>
      <section><h2>Read-only Boundary</h2><p>The app does not perform external write actions and does not create, modify, or delete external resources.</p></section>
      <section><h2>Contact</h2><p>Contact <a href="mailto:sidcraigau@gmail.com">sidcraigau@gmail.com</a>.</p></section>
      <section><h2>Last Updated</h2><p>July 13, 2026</p></section>
    </main>
    <footer>Acceptance Criteria Extractor · Privacy information.</footer>
  </body>
</html>`;
