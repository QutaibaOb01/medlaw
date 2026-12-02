import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/readex-pro/arabic-400.css';
import '@fontsource/readex-pro/arabic-500.css';
import '@fontsource/readex-pro/arabic-600.css';
import '@fontsource/readex-pro/arabic-700.css';
import '@fontsource/readex-pro/latin-400.css';
import '@fontsource/readex-pro/latin-600.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-700.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/site.css';
import './styles/portal.css';
import './styles/extra.css';
import App from './App';
import { initBackend } from './lib/backend';
import { applyDocumentLanguage } from './lib/i18n';

applyDocumentLanguage();

const root = createRoot(document.getElementById('root')!);

initBackend()
  .then(() => {
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  })
  .catch((e) => {
    console.error(e);
    root.render(
      <div style={{ padding: 32, fontFamily: 'system-ui', direction: 'rtl' }}>
        تعذّر تشغيل المنصة. يرجى تحديث الصفحة أو المحاولة لاحقاً.
      </div>,
    );
  });
