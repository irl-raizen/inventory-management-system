import { useMemo, useEffect, useRef } from 'react';
import { useInventoryStore } from '@/store/useInventoryStore';

export function useInventoryAlerts() {
    const items = useInventoryStore(state => state.items);
    // Track notified items to prevent spamming
    const notifiedItemsRef = useRef<Set<string>>(new Set());

    const alerts = useMemo(() => {
        return items.filter(item => item.quantityAvailable < item.minThreshold);
    }, [items]);

    useEffect(() => {
        if (!(window as any).ipcRenderer) return;

        alerts.forEach(item => {
            if (!notifiedItemsRef.current.has(item.id)) {
                // Determine severity to possibly customize the notification title
                const title = item.quantityAvailable === 0
                    ? '⚠️ Out of Stock Alert'
                    : '📉 Low Stock Warning';
                const body = `"${item.itemName}" has dropped to ${item.quantityAvailable} ${item.unit} (Minimum: ${item.minThreshold}).`;

                // Fire IPC message to show native OS notification
                (window as any).ipcRenderer.send('show-notification', { title, body });

                // Mark as notified in this session
                notifiedItemsRef.current.add(item.id);
            }
        });

        // Cleanup: remove IDs from the set if they are no longer low-stock
        // (meaning user restocked them), so we can notify again later if needed.
        const currentAlertIds = new Set(alerts.map(a => a.id));
        for (const id of notifiedItemsRef.current) {
            if (!currentAlertIds.has(id)) {
                notifiedItemsRef.current.delete(id);
            }
        }
    }, [alerts]);

    const categories = useMemo(() => {
        return {
            Stationery: items.filter(i => i.primaryCategory === 'Stationery').reduce((acc, i) => acc + i.quantityAvailable, 0),
            Utensils: items.filter(i => i.primaryCategory === 'Utensils').reduce((acc, i) => acc + i.quantityAvailable, 0),
            Groceries: items.filter(i => i.primaryCategory === 'Groceries').reduce((acc, i) => acc + i.quantityAvailable, 0),
            Miscellaneous: items.filter(i => i.primaryCategory === 'Miscellaneous').reduce((acc, i) => acc + i.quantityAvailable, 0),
        }
    }, [items]);

    const totalItems = useMemo(() => items.reduce((acc, item) => acc + item.quantityAvailable, 0), [items]);

    const stockLevels = useMemo(() => {
        return [...items]
            .sort((a, b) => b.quantityAvailable - a.quantityAvailable)
            .slice(0, 5)
            .map(item => ({
                name: item.itemName,
                stock: item.quantityAvailable
            }));
    }, [items]);

    return { lowStockItems: alerts, categoryCounts: categories, totalItems, stockLevels };
}
