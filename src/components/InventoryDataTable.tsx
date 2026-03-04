import React, { useState, useMemo } from 'react';
import { useInventoryStore, PrimaryCategory } from '@/store/useInventoryStore';
import { Search, Filter, AlertTriangle, Download, MoreHorizontal, Check, Edit2, Trash2, X, FileText, CheckCircle2, Package } from 'lucide-react';
import { Input } from './ui/input';
import { toast } from 'sonner';

const InventoryDataTable = React.forwardRef(({ onNavigate }: { onNavigate?: (tab: any) => void }, ref) => {
    const { items, removeItem } = useInventoryStore();
    const [searchQuery, setSearchQuery] = useState('');
    const [filterCategory, setFilterCategory] = useState<PrimaryCategory | 'All'>('All');
    const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
    const [quickViewId, setQuickViewId] = useState<string | null>(null);

    React.useImperativeHandle(ref, () => ({
        openQuickView: (id: string) => setQuickViewId(id)
    }));

    const filteredItems = useMemo(() => {
        return items.filter(item => {
            const matchesSearch = item.itemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                item.itemId.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesCategory = filterCategory === 'All' || item.primaryCategory === filterCategory;
            return matchesSearch && matchesCategory;
        });
    }, [items, searchQuery, filterCategory]);

    const handleSelectRow = (id: string) => {
        const newSet = new Set(selectedRows);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        setSelectedRows(newSet);
    };

    const handleSelectAll = () => {
        if (selectedRows.size === filteredItems.length && filteredItems.length > 0) {
            setSelectedRows(new Set());
        } else {
            setSelectedRows(new Set(filteredItems.map(i => i.id)));
        }
    };

    const handleExportCSV = () => {
        const headers = ['Item ID,Name,Category,Quantity,Unit,Min Threshold'];
        const csvData = filteredItems.map(item =>
            `${item.itemId},"${item.itemName}",${item.primaryCategory},${item.quantityAvailable},${item.unit},${item.minThreshold}`
        );
        const csvString = headers.concat(csvData).join('\n');

        if ((window as any).ipcRenderer) {
            (window as any).ipcRenderer.send('window-export-csv', csvString);
            toast.info("Select location to save CSV...");
            (window as any).ipcRenderer.on('export-csv-success', () => {
                toast.success("CSV Exported successfully!");
            });
        } else {
            const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.setAttribute('href', url);
            link.setAttribute('download', 'inventory_export.csv');
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            toast.success("CSV Exported successfully!");
        }
    };

    const handleDeleteSelected = () => {
        selectedRows.forEach(id => removeItem(id));
        toast.success(`Deleted ${selectedRows.size} items from inventory.`);
        setSelectedRows(new Set());
    };

    const handleDeleteSingle = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        removeItem(id);
        toast.success('Item deleted successfully.');
    };

    const quickViewItem = items.find(i => i.id === quickViewId);

    return (
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500 relative">

            {/* Table Toolbar */}
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center bg-card p-4 rounded-xl border border-border shadow-sm">
                <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="relative w-full sm:w-80 transition-all focus-within:w-96">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="text"
                            placeholder="Filter by Name, ID..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9 bg-background focus:ring-2 focus:ring-primary h-10 transition-shadow"
                        />
                    </div>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                    {selectedRows.size > 0 && (
                        <div className="flex items-center gap-2 mr-4 border-r border-border pr-4 animate-in fade-in zoom-in duration-200">
                            <span className="text-sm text-muted-foreground">{selectedRows.size} selected</span>
                            <button onClick={handleDeleteSelected} className="p-2 bg-destructive/10 text-destructive rounded-lg hover:bg-destructive hover:text-white transition-colors">
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    )}

                    <div className="relative">
                        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                        <select
                            value={filterCategory}
                            onChange={(e) => setFilterCategory(e.target.value as any)}
                            className="h-10 pl-9 rounded-lg border border-border bg-background px-4 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary appearance-none cursor-pointer hover:bg-accent transition-colors"
                        >
                            <option value="All">All Categories</option>
                            <option value="Stationery">Stationery</option>
                            <option value="Utensils">Utensils</option>
                            <option value="Groceries">Groceries</option>
                            <option value="Miscellaneous">Miscellaneous</option>
                        </select>
                    </div>

                    <button onClick={handleExportCSV} className="flex items-center gap-2 h-10 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm">
                        <Download className="w-4 h-4" />
                        Export CSV
                    </button>
                </div>
            </div>

            {/* Main Data Table */}
            <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-accent/50 border-b border-border text-muted-foreground font-medium text-xs uppercase tracking-wider">
                            <tr>
                                <th className="px-5 py-4 w-[50px]">
                                    <button
                                        onClick={handleSelectAll}
                                        className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${selectedRows.size > 0 && selectedRows.size === filteredItems.length ? 'bg-primary border-primary text-primary-foreground' : 'border-muted-foreground/30 hover:border-primary'}`}
                                    >
                                        {selectedRows.size === filteredItems.length && <Check className="w-3 h-3" />}
                                    </button>
                                </th>
                                <th className="px-5 py-4">Item ID</th>
                                <th className="px-5 py-4">Name</th>
                                <th className="px-5 py-4">Category</th>
                                <th className="px-5 py-4 text-right">Qty</th>
                                <th className="px-5 py-4">Status</th>
                                <th className="px-5 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                            {filteredItems.map(item => {
                                const isSelected = selectedRows.has(item.id);
                                const isOut = item.quantityAvailable === 0;
                                const isLow = item.quantityAvailable < item.minThreshold;

                                return (
                                    <tr key={item.id} className={`hover:bg-accent/50 transition-colors group cursor-pointer ${isSelected ? 'bg-indigo-500/5 dark:bg-indigo-500/10' : ''}`} onClick={() => setQuickViewId(item.id)}>
                                        <td className="px-5 py-4" onClick={(e) => e.stopPropagation()}>
                                            <button
                                                onClick={() => handleSelectRow(item.id)}
                                                className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${isSelected ? 'bg-primary border-primary text-primary-foreground' : 'border-muted-foreground/30 hover:border-primary bg-background'}`}
                                            >
                                                {isSelected && <Check className="w-3 h-3" />}
                                            </button>
                                        </td>
                                        <td className="px-5 py-4 font-mono text-xs text-muted-foreground group-hover:text-primary transition-colors">{item.itemId}</td>
                                        <td className="px-5 py-4 font-medium text-foreground">{item.itemName}</td>
                                        <td className="px-5 py-4">
                                            <span className="inline-flex items-center rounded-md bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground border border-border/50">
                                                {item.primaryCategory}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4 text-right font-medium">
                                            <span className={`inline-flex items-center justify-end gap-1.5 ${isLow ? 'text-destructive font-bold' : 'text-foreground'}`}>
                                                {isLow && <AlertTriangle className="h-3 w-3" />}
                                                {item.quantityAvailable} <span className="text-[10px] font-normal text-muted-foreground uppercase ml-1">{item.unit}</span>
                                            </span>
                                        </td>
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-2">
                                                {isOut ? (
                                                    <span className="flex h-2 w-2 rounded-full bg-destructive flex-shrink-0 animate-pulse" />
                                                ) : isLow ? (
                                                    <span className="flex h-2 w-2 rounded-full bg-amber-500 flex-shrink-0" />
                                                ) : (
                                                    <span className="flex h-2 w-2 rounded-full bg-emerald-500 flex-shrink-0" />
                                                )}
                                                <span className="text-xs text-muted-foreground font-medium">
                                                    {isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'Optimal'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-5 py-4 text-right opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"
                                                    onClick={() => { toast.info('Edit mode enabled for ' + item.itemId) }}
                                                    title="Edit Inline"
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors"
                                                    onClick={(e) => handleDeleteSingle(item.id, e)}
                                                    title="Delete"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"
                                                    onClick={() => setQuickViewId(item.id)}
                                                    title="View Details"
                                                >
                                                    <MoreHorizontal className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                )
                            })}

                            {filteredItems.length === 0 && (
                                <tr>
                                    <td colSpan={7} className="px-6 py-16 text-center text-muted-foreground">
                                        <div className="flex flex-col items-center justify-center">
                                            <FileText className="h-8 w-8 text-border mb-4" />
                                            <p className="font-medium text-foreground">No items found</p>
                                            <p className="text-sm mt-1">Try adjusting your search or filters.</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Quick View Slide-out Overlay */}
            {quickViewId && quickViewItem && (
                <>
                    <div
                        className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 transition-opacity animate-in fade-in"
                        onClick={() => setQuickViewId(null)}
                    />
                    <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[400px] bg-card border-l border-border shadow-2xl p-6 overflow-y-auto animate-in slide-in-from-right duration-300">
                        <div className="flex items-center justify-between mb-8">
                            <h2 className="text-lg font-bold">Item Details</h2>
                            <button onClick={() => setQuickViewId(null)} className="p-2 bg-accent rounded-full hover:bg-accent/80 transition-colors">
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="space-y-6">
                            <div className="bg-accent/30 rounded-xl p-4 border border-border flex items-center gap-4">
                                <div className="w-12 h-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center">
                                    <Package className="w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-lg leading-tight">{quickViewItem.itemName}</h3>
                                    <p className="text-xs font-mono text-muted-foreground mt-1">{quickViewItem.itemId}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-background rounded-lg p-3 border border-border">
                                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Status</p>
                                    <div className="flex items-center gap-2">
                                        {quickViewItem.quantityAvailable < quickViewItem.minThreshold ? <AlertTriangle className="w-4 h-4 text-destructive" /> : <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                                        <span className="font-medium text-sm">
                                            {quickViewItem.quantityAvailable} {quickViewItem.unit}
                                        </span>
                                    </div>
                                </div>
                                <div className="bg-background rounded-lg p-3 border border-border">
                                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Category</p>
                                    <span className="font-medium text-sm">{quickViewItem.primaryCategory}</span>
                                </div>
                            </div>

                            {quickViewItem.expiryDate && (
                                <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 mt-4">
                                    <p className="text-[10px] uppercase tracking-wider text-amber-600 dark:text-amber-400 font-bold mb-1">FIFO / Expiry Tracking</p>
                                    <div className="flex justify-between items-center text-sm">
                                        <span className="font-medium">Expires: {new Date(quickViewItem.expiryDate).toLocaleDateString()}</span>
                                        <span className="text-xs bg-amber-500/20 px-2 py-0.5 rounded-full text-amber-700 dark:text-amber-300">Perishable</span>
                                    </div>
                                </div>
                            )}

                            <div>
                                <h4 className="text-sm font-semibold mb-2">Description</h4>
                                <p className="text-sm text-muted-foreground leading-relaxed">
                                    {quickViewItem.description || "No description provided for this item."}
                                </p>
                            </div>

                            <div className="pt-6 border-t border-border mt-6">
                                <h4 className="text-sm font-semibold mb-4">Quick Actions</h4>
                                <div className="space-y-3">
                                    <button onClick={() => { onNavigate?.('entry'); toast.info('Edit mode enabled for ' + quickViewItem.itemId); setQuickViewId(null); }} className="w-full py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors">
                                        Edit Details
                                    </button>
                                    <button onClick={() => { onNavigate?.('entry'); setQuickViewId(null); }} className="w-full py-2 bg-accent text-foreground rounded-lg text-sm font-medium hover:bg-accent/80 transition-colors">
                                        Add Stock
                                    </button>
                                    <button
                                        onClick={() => { toast.success("Marked for urgent restock!"); setQuickViewId(null); }}
                                        className="w-full py-2 bg-destructive/10 text-destructive rounded-lg text-sm font-medium hover:bg-destructive/20 transition-colors"
                                    >
                                        Flag for Restock
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}

        </div>
    );
});

InventoryDataTable.displayName = "InventoryDataTable";
export default InventoryDataTable;
