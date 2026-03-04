import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, LayoutDashboard, Package, Plus, FileText, Activity, Settings, Box, ChevronRight } from 'lucide-react';
import { useInventoryStore } from '@/store/useInventoryStore';

interface CommandPaletteProps {
    isOpen: boolean;
    onClose: () => void;
    onNavigate: (tab: any) => void;
    onQuickView?: (id: string) => void;
}

export default function CommandPalette({ isOpen, onClose, onNavigate, onQuickView }: CommandPaletteProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);

    const items = useInventoryStore((state) => state.items);

    useEffect(() => {
        if (isOpen) {
            setSearchQuery('');
            setSelectedIndex(0);
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [isOpen]);

    // Static actions
    const actions = [
        { id: 'nav-dashboard', label: 'Go to Analytics Hub', icon: LayoutDashboard, action: () => onNavigate('dashboard') },
        { id: 'nav-inventory', label: 'Go to Inventory List', icon: Package, action: () => onNavigate('inventory') },
        { id: 'nav-entry', label: 'Record New Intake', icon: Plus, action: () => onNavigate('entry') },
        { id: 'nav-reports', label: 'Go to Exports & Reports', icon: FileText, action: () => onNavigate('reports') },
        { id: 'nav-activity', label: 'Go to Activity Log', icon: Activity, action: () => onNavigate('activity') },
        { id: 'nav-settings', label: 'Go to Settings', icon: Settings, action: () => onNavigate('settings') },
    ];

    // Filter items based on search query
    const filteredActions = actions.filter((a) => a.label.toLowerCase().includes(searchQuery.toLowerCase()));

    const filteredInventory = items
        .filter((item) =>
            item.itemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.itemId?.toLowerCase().includes(searchQuery.toLowerCase())
        )
        .slice(0, 5) // Limit to top 5 results
        .map((item) => ({
            id: `item-${item.id}`,
            label: `View: ${item.itemName}`,
            subLabel: `ID: ${item.itemId || 'N/A'} • Qty: ${item.quantityAvailable}`,
            icon: Box,
            action: () => {
                onNavigate('inventory');
                if (onQuickView) {
                    setTimeout(() => onQuickView(item.id), 100);
                }
            }
        }));

    const allResults = [
        ...(searchQuery ? [] : filteredActions),
        ...(searchQuery ? filteredInventory : []),
        ...(searchQuery ? filteredActions : [])
    ];

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isOpen) return;

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex((prev) => (prev < allResults.length - 1 ? prev + 1 : prev));
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex((prev) => (prev > 0 ? prev - 1 : prev));
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (allResults[selectedIndex]) {
                    allResults[selectedIndex].action();
                    onClose();
                }
            } else if (e.key === 'Escape') {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, allResults, selectedIndex, onClose]);

    // Reset selected index when results change
    useEffect(() => {
        setSelectedIndex(0);
    }, [searchQuery]);

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-sm"
                    />
                    <div className="fixed inset-0 z-[101] flex items-start justify-center pt-[20vh] pointer-events-none">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: -20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: -20 }}
                            transition={{ duration: 0.2, ease: "easeOut" }}
                            className="w-full max-w-xl bg-card border border-border shadow-2xl rounded-xl overflow-hidden pointer-events-auto"
                        >
                            <div className="flex items-center px-4 border-b border-border">
                                <Search className="w-5 h-5 text-muted-foreground mr-3" />
                                <input
                                    ref={inputRef}
                                    type="text"
                                    placeholder="Search inventory, jump to pages, or type cmd+k..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="flex-1 h-14 bg-transparent outline-none text-foreground placeholder:text-muted-foreground"
                                />
                                <button onClick={onClose} className="text-[10px] uppercase font-bold text-muted-foreground hover:text-foreground transition-colors border border-border px-2 py-1 rounded">
                                    ESC
                                </button>
                            </div>

                            <div className="max-h-[60vh] overflow-y-auto p-2 min-h-[50px]">
                                {allResults.length === 0 ? (
                                    <div className="py-14 text-center text-sm text-muted-foreground">
                                        No results found for "<span className="text-foreground">{searchQuery}</span>"
                                    </div>
                                ) : (
                                    <div className="space-y-1">
                                        {allResults.map((item: any, index: number) => {
                                            const isSelected = index === selectedIndex;
                                            return (
                                                <div
                                                    key={item.id}
                                                    className={`flex items-center justify-between px-3 py-3 rounded-lg cursor-pointer transition-colors ${isSelected ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                                                        }`}
                                                    onMouseEnter={() => setSelectedIndex(index)}
                                                    onClick={() => {
                                                        item.action();
                                                        onClose();
                                                    }}
                                                >
                                                    <div className="flex items-center">
                                                        <item.icon className={`w-5 h-5 mr-3 ${isSelected ? 'text-primary-foreground text-opacity-80' : 'text-muted-foreground'}`} />
                                                        <div>
                                                            <div className="text-sm font-medium">{item.label}</div>
                                                            {item.subLabel && (
                                                                <div className={`text-xs ${isSelected ? 'text-primary-foreground text-opacity-70' : 'text-muted-foreground opacity-70'}`}>
                                                                    {item.subLabel}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    {isSelected && <ChevronRight className="w-4 h-4 opacity-70" />}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            <div className="px-4 py-3 border-t border-border bg-muted/30 text-xs text-muted-foreground flex justify-between items-center">
                                <div className="flex items-center gap-4">
                                    <span className="flex items-center gap-1">
                                        <kbd className="rounded border px-1 border-border/50 bg-background flex flex-col items-center leading-none text-[8px] justify-center mt-1">↑<br />↓</kbd>
                                        <span>to navigate</span>
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <kbd className="rounded border px-1 border-border/50 bg-background text-[10px]">↵</kbd>
                                        <span>to select</span>
                                    </span>
                                </div>
                                <span>Asha Trust Inventory CMD</span>
                            </div>
                        </motion.div>
                    </div>
                </>
            )}
        </AnimatePresence>
    );
}
