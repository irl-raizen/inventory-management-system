import { app, BrowserWindow, ipcMain, dialog, Notification } from 'electron';
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import fs from 'node:fs'
import { getDb } from './db';

const __dirname = path.dirname(fileURLToPath(import.meta.url))

process.env.APP_ROOT = path.join(__dirname, '..')

export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST

let win: BrowserWindow | null

function createWindow() {
    win = new BrowserWindow({
        width: 1200,
        height: 800,
        frame: false, // Desktop-native frameless window
        webPreferences: {
            preload: path.join(__dirname, 'preload.mjs'),
            // contextIsolation: true,
            // nodeIntegration: false,
        },
    })

    if (VITE_DEV_SERVER_URL) {
        win.loadURL(VITE_DEV_SERVER_URL)
    } else {
        win.loadFile(path.join(RENDERER_DIST, 'index.html'))
    }

    // Handle window controls
    ipcMain.on('window-minimize', () => {
        win?.minimize();
    });

    ipcMain.on('window-close', () => {
        win?.close();
    });

    ipcMain.on('window-export-pdf', async (event, pdfBytes) => {
        try {
            const result = await dialog.showSaveDialog(win!, {
                title: 'Save PDF Report',
                defaultPath: 'Report.pdf',
                filters: [{ name: 'PDF', extensions: ['pdf'] }]
            });

            if (!result.canceled && result.filePath) {
                fs.writeFileSync(result.filePath, Buffer.from(pdfBytes));
                event.sender.send('export-pdf-success', result.filePath);
            }
        } catch (err) {
            console.error(err);
        }
    });

    ipcMain.on('window-export-csv', async (event, csvString) => {
        try {
            const result = await dialog.showSaveDialog(win!, {
                title: 'Save CSV Export',
                defaultPath: 'Inventory_Export.csv',
                filters: [{ name: 'CSV', extensions: ['csv'] }]
            });

            if (!result.canceled && result.filePath) {
                fs.writeFileSync(result.filePath, csvString, 'utf-8');
                event.sender.send('export-csv-success', result.filePath);
            }
        } catch (err) {
            console.error(err);
        }
    });

    ipcMain.on('show-notification', (event, { title, body }) => {
        if (Notification.isSupported()) {
            new Notification({ title, body, icon: path.join(process.env.VITE_PUBLIC || '', 'vite.svg') }).show();
        }
    });

    // Handle DB Queries
    ipcMain.handle('db-query', (event, { type, payload }) => {
        const db = getDb();
        try {
            if (type === 'GET_ALL_ITEMS') {
                return db.prepare('SELECT * FROM items').all();
            }
            if (type === 'ADD_ITEM') {
                const stmt = db.prepare(`
                    INSERT INTO items (id, itemId, itemName, primaryCategory, subCategory, description, quantityAvailable, minThreshold, unit, condition, expiryDate, supplierName, dateReceived, storageLocation, createdAt)
                    VALUES (@id, @itemId, @itemName, @primaryCategory, @subCategory, @description, @quantityAvailable, @minThreshold, @unit, @condition, @expiryDate, @supplierName, @dateReceived, @storageLocation, @createdAt)
                `);
                return stmt.run(payload);
            }
            if (type === 'DELETE_ITEM') {
                const stmt = db.prepare('DELETE FROM items WHERE id = ?');
                return stmt.run(payload.id);
            }
            if (type === 'UPDATE_ITEM') {
                // Full update — persists all editable fields
                const stmt = db.prepare(`
                    UPDATE items SET
                        itemId = @itemId,
                        itemName = @itemName,
                        primaryCategory = @primaryCategory,
                        subCategory = @subCategory,
                        description = @description,
                        quantityAvailable = @quantityAvailable,
                        minThreshold = @minThreshold,
                        unit = @unit,
                        condition = @condition,
                        expiryDate = @expiryDate,
                        supplierName = @supplierName,
                        dateReceived = @dateReceived,
                        storageLocation = @storageLocation
                    WHERE id = @id
                `);
                return stmt.run(payload);
            }
            // Legacy narrow handler — kept for backward compatibility
            if (type === 'UPDATE_ITEM_QUANTITY') {
                const stmt = db.prepare('UPDATE items SET quantityAvailable = ? WHERE id = ?');
                return stmt.run(payload.quantityAvailable, payload.id);
            }
            if (type === 'RECORD_STOCK_SNAPSHOT') {
                // payload: { Groceries, Stationery, Utensils, Miscellaneous }
                const stmt = db.prepare(`
                    INSERT INTO stock_history (recordedAt, Groceries, Stationery, Utensils, Miscellaneous)
                    VALUES (?, ?, ?, ?, ?)
                `);
                return stmt.run(
                    new Date().toISOString(),
                    payload.Groceries ?? 0,
                    payload.Stationery ?? 0,
                    payload.Utensils ?? 0,
                    payload.Miscellaneous ?? 0
                );
            }
            if (type === 'GET_STOCK_HISTORY') {
                // Return last 28 days of snapshots, one per day (latest per day)
                return db.prepare(`
                    SELECT
                        date(recordedAt) as day,
                        MAX(Groceries) as Groceries,
                        MAX(Stationery) as Stationery,
                        MAX(Utensils) as Utensils,
                        MAX(Miscellaneous) as Miscellaneous
                    FROM stock_history
                    WHERE recordedAt >= datetime('now', '-28 days')
                    GROUP BY date(recordedAt)
                    ORDER BY day ASC
                `).all();
            }
            if (type === 'LOG_ACTIVITY') {
                // payload: { action, details, itemId?, category? }
                const stmt = db.prepare(`
                    INSERT INTO activity_log (action, details, itemId, category, timestamp)
                    VALUES (?, ?, ?, ?, ?)
                `);
                return stmt.run(
                    payload.action,
                    payload.details ?? null,
                    payload.itemId ?? null,
                    payload.category ?? null,
                    new Date().toISOString()
                );
            }
            if (type === 'GET_ACTIVITY_LOG') {
                return db.prepare(`
                    SELECT * FROM activity_log
                    ORDER BY timestamp DESC
                    LIMIT 50
                `).all();
            }
        } catch (error) {
            console.error('DB Error:', error);
            throw error;
        }
    });
}

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit()
        win = null
    }
})

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow()
    }
})

app.whenReady().then(createWindow)
