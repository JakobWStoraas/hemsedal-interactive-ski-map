import { AlertTriangle, Loader2 } from 'lucide-react';
import { HeaderBar } from './components/HeaderBar.js';
import { SidebarPanel } from './components/SidebarPanel.js';
import { MapViewport } from './components/map/MapViewport.js';
import { I18nProvider, useI18n } from './i18n/I18nContext.js';
import { ResortProvider, useResort } from './state/ResortContext.js';

function AppShell() {
  const { t } = useI18n();
  const { loading, error, data, refresh } = useResort();

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-100">
      <HeaderBar />

      {loading && !data ? (
        <main className="flex flex-1 flex-col items-center justify-center gap-3 text-slate-600">
          <Loader2 className="h-8 w-8 animate-spin text-sky-600" />
          <p className="text-sm font-medium">{t.loading}</p>
        </main>
      ) : error && !data ? (
        <main className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
          <AlertTriangle className="h-9 w-9 text-amber-500" />
          <h2 className="text-base font-bold text-slate-900">{t.errorTitle}</h2>
          <p className="max-w-md text-xs text-slate-500">{error}</p>
          <button
            type="button"
            onClick={() => void refresh(true)}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            {t.retry}
          </button>
        </main>
      ) : (
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
          <MapViewport />
          <SidebarPanel />
        </main>
      )}
    </div>
  );
}

export function App() {
  return (
    <I18nProvider>
      <ResortProvider>
        <AppShell />
      </ResortProvider>
    </I18nProvider>
  );
}

export default App;
