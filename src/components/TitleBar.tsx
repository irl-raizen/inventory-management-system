import { Minus, X } from 'lucide-react';

export default function TitleBar() {
    const handleMinimize = () => {
        if ((window as any).ipcRenderer) {
            (window as any).ipcRenderer.send('window-minimize');
        }
    };

    const handleClose = () => {
        if ((window as any).ipcRenderer) {
            (window as any).ipcRenderer.send('window-close');
        }
    };

    return (
        <div style={{ WebkitAppRegion: 'drag' } as any} className="flex items-center justify-between h-8 bg-card/80 backdrop-blur-md border-b border-border select-none z-50 px-2 group">
            <div className="flex items-center gap-2 pl-2">
                <span className="text-xs font-semibold text-muted-foreground group-hover:text-primary transition-colors">Asha Trust System</span>
            </div>

            <div style={{ WebkitAppRegion: 'no-drag' } as any} className="flex items-center space-x-1">
                <button
                    onClick={handleMinimize}
                    className="p-1.5 rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                    title="Minimize"
                >
                    <Minus className="w-4 h-4" />
                </button>
                <button
                    onClick={handleClose}
                    className="p-1.5 rounded hover:bg-destructive hover:text-white text-muted-foreground transition-colors"
                    title="Close"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
}
