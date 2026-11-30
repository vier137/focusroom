import './app.css';
import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider } from '@/components/ThemeProvider';
import { AppProvider } from '@/context/AppProvider';
import { AppShell } from '@/components/AppShell';
import { DataGate } from '@/components/ui';

createInertiaApp({
  resolve: (name) => {
    const pages = import.meta.glob('./pages/**/*.{jsx,tsx}', { eager: true });
    const page = pages[`./pages/${name}.jsx`] || pages[`./pages/${name}.tsx`];
    if (page?.default && !page.default.layout && !name.startsWith('Products/')) {
      page.default.layout = (content) => (
        <ThemeProvider>
          <AppProvider>
            <AppShell>
              <DataGate>{content}</DataGate>
            </AppShell>
          </AppProvider>
        </ThemeProvider>
      );
    }
    return page;
  },
  setup({ el, App, props }) {
    createRoot(el).render(<App {...props} />);
  },
});
