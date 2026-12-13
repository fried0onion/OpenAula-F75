import React from 'react';

const AI_DISCLAIMER =
  'Note: This project was 100% vibecoded. Nobody is forcing you to clone, run, or use it. If you have philosophical objections to vibecoded software, feel free to close this tab.';

export const SiteFooter: React.FC = () => (
  <>
    <aside className="ai-banner" role="note" aria-label="AI disclaimer">
      <span className="eyebrow">AI disclaimer</span>
      <p>{AI_DISCLAIMER}</p>
    </aside>

    <footer className="site-footer">
      <p>
        OpenAula is an unofficial community project — not affiliated with or endorsed by AULA.
      </p>
      <p>AULA and F75 are trademarks of their respective owners. MIT licensed.</p>
    </footer>
  </>
);
