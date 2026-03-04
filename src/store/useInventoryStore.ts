import { create } from 'zustand';

export type Condition = 'New' | 'In Use' | 'Needs Repair' | 'Needs Replacement';
export type PrimaryCategory = 'Stationery' | 'Utensils' | 'Groceries' | 'Miscellaneous';
export type Unit = 'Pieces' | 'Kg' | 'Grams' | 'Liters' | 'Packets' | 'Boxes';

export interface InventoryItem {
    id: string; // Internal unique ID
    itemId: string; // SKU or given ID
    itemName: string;
    description?: string;
    primaryCategory: PrimaryCategory;
    subCategory?: string;
    unit: Unit;
    quantityAvailable: number;
    minThreshold: number;
    condition: Condition;
    expiryDate?: Date | null;
    supplierName?: string;
    dateReceived: Date;
    storageLocation?: string;
}

interface InventoryState {
    items: InventoryItem[];
    setItems: (items: InventoryItem[]) => void;
    loadItems: () => Promise<void>;
    addItem: (item: Omit<InventoryItem, 'id'>) => Promise<void>;
    updateItem: (id: string, updatedItem: Partial<InventoryItem>) => Promise<void>;
    removeItem: (id: string) => Promise<void>;
}

// Helper: snapshot current category totals to the history table
function recordSnapshot(items: InventoryItem[]) {
    if (!(window as any).ipcRenderer) return;
    const totals = {
        Groceries: items.filter(i => i.primaryCategory === 'Groceries').reduce((a, i) => a + i.quantityAvailable, 0),
        Stationery: items.filter(i => i.primaryCategory === 'Stationery').reduce((a, i) => a + i.quantityAvailable, 0),
        Utensils: items.filter(i => i.primaryCategory === 'Utensils').reduce((a, i) => a + i.quantityAvailable, 0),
        Miscellaneous: items.filter(i => i.primaryCategory === 'Miscellaneous').reduce((a, i) => a + i.quantityAvailable, 0),
    };
    (window as any).ipcRenderer.invoke('db-query', { type: 'RECORD_STOCK_SNAPSHOT', payload: totals });
}

// Helper: log an activity event to the activity_log table
function logActivity(action: string, details: string, itemId?: string, category?: string) {
    if (!(window as any).ipcRenderer) return;
    (window as any).ipcRenderer.invoke('db-query', {
        type: 'LOG_ACTIVITY',
        payload: { action, details, itemId, category }
    });
}

export const useInventoryStore = create<InventoryState>((set) => ({
    items: [],
    setItems: (items) => set({ items }),
    loadItems: async () => {
        if (!(window as any).ipcRenderer) return;
        try {
            const result = await (window as any).ipcRenderer.invoke('db-query', { type: 'GET_ALL_ITEMS' });
            if (result && result.length > 0) {
                const parsedItems = result.map((row: any) => ({
                    ...row,
                    quantityAvailable: Number(row.quantityAvailable),
                    minThreshold: Number(row.minThreshold),
                    expiryDate: row.expiryDate ? new Date(row.expiryDate) : null,
                    dateReceived: row.dateReceived ? new Date(row.dateReceived) : new Date(),
                }));
                set({ items: parsedItems });
                // Record an initial snapshot so trend chart has data from boot
                recordSnapshot(parsedItems);
            } else {
                set({ items: [] });
            }
        } catch (e) { console.error('Failed to load items', e); }
    },
    addItem: async (item) => {
        const id = crypto.randomUUID();
        const newItem = { ...item, id, createdAt: new Date().toISOString() };

        if ((window as any).ipcRenderer) {
            try {
                await (window as any).ipcRenderer.invoke('db-query', {
                    type: 'ADD_ITEM',
                    payload: {
                        id: newItem.id,
                        itemId: newItem.itemId,
                        itemName: newItem.itemName,
                        primaryCategory: newItem.primaryCategory,
                        subCategory: newItem.subCategory ?? null,
                        description: newItem.description ?? null,
                        quantityAvailable: newItem.quantityAvailable,
                        minThreshold: newItem.minThreshold,
                        unit: newItem.unit,
                        condition: newItem.condition,
                        expiryDate: newItem.expiryDate instanceof Date ? newItem.expiryDate.toISOString() : null,
                        supplierName: newItem.supplierName ?? null,
                        dateReceived: newItem.dateReceived instanceof Date ? newItem.dateReceived.toISOString() : new Date().toISOString(),
                        storageLocation: newItem.storageLocation ?? null,
                        createdAt: newItem.createdAt
                    }
                });
            } catch (error) {
                console.error("Failed to add item to DB:", error);
            }
        }

        set((state) => {
            const updatedItems = [...state.items, newItem as InventoryItem];
            recordSnapshot(updatedItems);
            logActivity('Added Item', `Added "${newItem.itemName}" (Qty: ${newItem.quantityAvailable})`, newItem.itemId, newItem.primaryCategory);
            return { items: updatedItems };
        });
    },
    updateItem: async (id, updatedItem) => {
        const ipc = (window as any).ipcRenderer;
        // Get the current item to merge with partial update
        const currentItems = useInventoryStore.getState().items;
        const current = currentItems.find(i => i.id === id);
        if (ipc && current) {
            const merged = { ...current, ...updatedItem };
            await ipc.invoke('db-query', {
                type: 'UPDATE_ITEM',
                payload: {
                    id: merged.id,
                    itemId: merged.itemId,
                    itemName: merged.itemName,
                    primaryCategory: merged.primaryCategory,
                    subCategory: merged.subCategory ?? null,
                    description: merged.description ?? null,
                    quantityAvailable: merged.quantityAvailable,
                    minThreshold: merged.minThreshold,
                    unit: merged.unit,
                    condition: merged.condition,
                    expiryDate: merged.expiryDate instanceof Date ? merged.expiryDate.toISOString() : (merged.expiryDate ?? null),
                    supplierName: merged.supplierName ?? null,
                    dateReceived: merged.dateReceived instanceof Date ? merged.dateReceived.toISOString() : merged.dateReceived,
                    storageLocation: merged.storageLocation ?? null,
                }
            });
        }
        set((state) => {
            const updatedItems = state.items.map(item => item.id === id ? { ...item, ...updatedItem } : item);
            recordSnapshot(updatedItems);
            const changed = updatedItems.find(i => i.id === id);
            if (changed) logActivity('Updated Stock', `Updated "${changed.itemName}" → Qty: ${updatedItem.quantityAvailable ?? changed.quantityAvailable}`, changed.itemId, changed.primaryCategory);
            return { items: updatedItems };
        });
    },
    removeItem: async (id) => {
        if ((window as any).ipcRenderer) {
            await (window as any).ipcRenderer.invoke('db-query', { type: 'DELETE_ITEM', payload: { id } });
        }
        set((state) => {
            const removed = state.items.find(i => i.id === id);
            if (removed) logActivity('Removed Item', `Removed "${removed.itemName}" from inventory`, removed.itemId, removed.primaryCategory);
            const updatedItems = state.items.filter(item => item.id !== id);
            recordSnapshot(updatedItems);
            return { items: updatedItems };
        });
    },
}));
