import { useState, Suspense, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  Package,
  Settings,
  Plus,
  Box,
  FileText,
  Activity,
  Search,
  Bell,
  HelpCircle,
  ShieldCheck,
  ChevronLeft,
  Menu,
  ScanLine
} from 'lucide-react';
import { ErrorBoundary } from 'react-error-boundary';
import { Toaster } from 'sonner';
import { useInventoryStore } from '@/store/useInventoryStore';

// Components
import InventoryDashboard from '@/components/InventoryDashboard';
import InventoryDataTable from '@/components/InventoryDataTable';
import InventoryEntryForm from '@/components/InventoryEntryForm';
import DataExports from '@/components/DataExports';
import ActivityLog from '@/components/ActivityLog';
import SettingsPanel from '@/components/SettingsPanel';
import TitleBar from '@/components/TitleBar';
import QuickScan from '@/components/QuickScan';
import CommandPalette from '@/components/CommandPalette';

function ErrorFallback({ error, resetErrorBoundary }: any) {
  return (
    <div className="flex flex-col items-center justify-center h-full space-y-4">
      <div className="p-6 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive">
        <h2 className="text-xl font-bold flex items-center mb-2"><Box className="w-5 h-5 mr-3" /> Error Occurred</h2>
        <pre className="text-sm font-mono bg-black/10 p-4 rounded max-w-lg overflow-auto">{error.message}</pre>
        <button
          onClick={resetErrorBoundary}
          className="mt-4 px-4 py-2 bg-destructive hover:bg-destructive/80 text-white rounded-lg transition-colors text-sm font-medium"
        >
          Try again
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'inventory' | 'entry' | 'reports' | 'activity' | 'settings'>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isScanning, setIsScanning] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const dataTableRef = useRef<any>(null);

  const loadItems = useInventoryStore((state) => state.loadItems);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsCommandPaletteOpen((open) => !open);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  return (
    <div className="flex flex-col h-screen bg-background text-foreground font-sans overflow-hidden transition-colors duration-300">
      <TitleBar />
      <div className="flex flex-1 overflow-hidden">
        <Toaster position="top-right" theme="dark" />
        <CommandPalette
          isOpen={isCommandPaletteOpen}
          onClose={() => setIsCommandPaletteOpen(false)}
          onNavigate={setActiveTab}
          onQuickView={(id) => dataTableRef.current?.openQuickView(id)}
        />
        {isScanning && (
          <QuickScan
            onClose={() => setIsScanning(false)}
            onFound={(id) => {
              setIsScanning(false);
              setActiveTab('inventory');
              setTimeout(() => dataTableRef.current?.openQuickView(id), 100);
            }}
          />
        )}

        {/* Expanded Collapsible Sidebar */}
        <aside className={`border-r border-border/60 bg-card/40 flex flex-col backdrop-blur-3xl z-30 transition-all duration-300 ${sidebarOpen ? 'w-[260px]' : 'w-[80px]'}`}>
          <div className="h-16 flex items-center justify-between px-4 border-b border-border">
            <div className={`flex items-center overflow-hidden transition-all ${sidebarOpen ? 'opacity-100 flex-1' : 'opacity-0 w-0'}`}>
              <Box className="min-w-6 min-h-6 w-6 h-6 text-primary mr-3" />
              <h1 className="text-lg font-bold tracking-tight whitespace-nowrap">Asha Trust</h1>
            </div>
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 rounded-lg hover:bg-accent text-muted-foreground transition-colors ml-auto flex-shrink-0">
              {sidebarOpen ? <ChevronLeft className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          <nav className="flex-1 px-3 py-6 space-y-1 overflow-x-hidden">
            <div className="text-xs font-semibold text-muted-foreground mb-4 px-3 uppercase tracking-wider">{sidebarOpen ? 'Main Menu' : 'Main'}</div>

            {[
              { id: 'dashboard', icon: LayoutDashboard, label: 'Analytics Hub' },
              { id: 'inventory', icon: Package, label: 'Inventory List' },
              { id: 'entry', icon: Plus, label: 'Record Intake' },
              { id: 'reports', icon: FileText, label: 'Exports & Reports' },
              { id: 'activity', icon: Activity, label: 'Activity Log' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as any)}
                title={!sidebarOpen ? item.label : undefined}
                className={`w-full flex items-center px-3 py-2.5 rounded-lg transition-all duration-200 ${activeTab === item.id
                  ? 'bg-primary text-primary-foreground font-medium shadow-md'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                  }`}
              >
                <item.icon className={`w-5 h-5 flex-shrink-0 ${activeTab === item.id ? '' : 'text-muted-foreground'} ${sidebarOpen ? 'mr-3' : 'mx-auto'}`} />
                <span className={`whitespace-nowrap transition-opacity duration-200 ${sidebarOpen ? 'opacity-100' : 'opacity-0 hidden'}`}>
                  {item.label}
                </span>
              </button>
            ))}
          </nav>

          <div className="p-4 border-t border-border/60 space-y-2">
            <button
              title={!sidebarOpen ? 'Scan Barcode' : undefined}
              onClick={() => setIsScanning(true)}
              className="w-full flex items-center justify-center px-3 py-2.5 rounded-lg transition-all duration-200 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white"
            >
              <ScanLine className={`w-5 h-5 flex-shrink-0 ${sidebarOpen ? 'mr-3' : 'mx-auto'}`} />
              <span className={`whitespace-nowrap font-semibold transition-opacity duration-200 ${sidebarOpen ? 'opacity-100' : 'opacity-0 hidden'}`}>
                Scan Barcode
              </span>
            </button>
            <button
              title={!sidebarOpen ? 'Settings' : undefined}
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center px-3 py-2.5 rounded-lg transition-all duration-200 ${activeTab === 'settings'
                ? 'bg-primary text-primary-foreground font-medium shadow-md'
                : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                }`}
            >
              <Settings className={`w-5 h-5 flex-shrink-0 ${sidebarOpen ? 'mr-3' : 'mx-auto'}`} />
              <span className={`whitespace-nowrap transition-opacity duration-200 ${sidebarOpen ? 'opacity-100' : 'opacity-0 hidden'}`}>
                Settings
              </span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col relative w-full h-full overflow-hidden bg-background">

          {/* Top Header Navbar */}
          <header className="h-20 flex items-center justify-between px-8 lg:px-10 border-b border-border/60 bg-background/60 backdrop-blur-2xl z-20 sticky top-0 transition-colors">
            <div className="flex-1 max-w-xl">
              {/* Global Search */}
              <div className="relative group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <input
                  type="text"
                  placeholder="Search inventory or type cmd+k..."
                  readOnly
                  onClick={() => setIsCommandPaletteOpen(true)}
                  className="w-full pl-10 pr-4 py-2 bg-accent/50 hover:bg-accent border border-transparent focus:border-border focus:bg-background rounded-full text-sm outline-none transition-all placeholder:text-muted-foreground cursor-pointer"
                />
                <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:flex items-center gap-1 rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground pointer-events-none select-none">
                  <span className="text-xs">⌘</span>K
                </kbd>
              </div>
            </div>

            <div className="flex items-center space-x-3 ml-4">
              {/* Notification Bell */}
              <button className="relative p-2 rounded-full hover:bg-accent text-muted-foreground transition-colors">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-destructive border-2 border-card"></span>
              </button>

              {/* User Profile */}
              <div className="h-8 border-l border-border mx-2"></div>
              <div className="flex items-center gap-2 cursor-pointer hover:bg-accent p-1.5 pr-3 rounded-full transition-colors border border-transparent hover:border-border group">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary to-primary/60 flex items-center justify-center text-primary-foreground font-bold text-xs shadow-sm group-hover:shadow-md transition-shadow">
                  AD
                </div>
                <div className="hidden md:block text-left">
                  <p className="text-sm font-medium leading-none mb-1">Admin User</p>
                  <p className="text-[10px] text-muted-foreground leading-none flex items-center"><ShieldCheck className="w-3 h-3 mr-1 text-emerald-500" /> Verified</p>
                </div>
              </div>
            </div>
          </header>

          {/* Scrollable Workspace */}
          <div className="flex-1 overflow-x-hidden overflow-y-auto p-6 md:p-10 z-10 custom-scrollbar relative bg-background/20">
            {/* Ambient subtle backdrops for modern feel */}
            <div className="absolute top-0 left-0 right-0 h-[500px] bg-gradient-to-b from-primary/10 via-background/50 to-transparent pointer-events-none -z-10" />

            <div className="mx-auto max-w-7xl animate-in fade-in slide-in-from-bottom-4 duration-500">
              <ErrorBoundary FallbackComponent={ErrorFallback} onReset={() => window.location.reload()}>
                <Suspense fallback={<div className="h-[200px] flex items-center justify-center text-muted-foreground animate-pulse">Loading Workspace...</div>}>
                  {activeTab === 'dashboard' && <InventoryDashboard onNavigate={setActiveTab} />}
                  {activeTab === 'inventory' && <InventoryDataTable ref={dataTableRef} onNavigate={setActiveTab} />}
                  {activeTab === 'entry' && <InventoryEntryForm onSuccess={() => setActiveTab('inventory')} />}
                  {activeTab === 'reports' && <DataExports />}
                  {activeTab === 'activity' && <ActivityLog />}
                  {activeTab === 'settings' && <SettingsPanel />}
                </Suspense>
              </ErrorBoundary>
            </div>
          </div>

          {/* Global Footer */}
          <footer className="h-12 border-t border-border bg-card/50 flex flex-col md:flex-row items-center justify-between px-6 text-xs text-muted-foreground z-20 shadow-[0_-2px_10px_rgba(0,0,0,0.02)]">
            <p>© 2026 Asha Trust Mumbai. All rights reserved.</p>
            <div className="flex items-center gap-4 mt-2 md:mt-0">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                System Status: Online | v1.0.0 (Official Release)
              </div>
              <a href="#" className="hover:text-foreground transition-colors flex items-center"><HelpCircle className="w-3 h-3 mr-1" /> Support</a>
              <a href="#" className="hover:text-foreground transition-colors">Privacy</a>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
