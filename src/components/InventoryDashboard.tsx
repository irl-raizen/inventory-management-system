import { Suspense, useEffect, useState } from 'react';
import { useInventoryAlerts } from '@/hooks/useInventoryAlerts';
import { useInventoryStore } from '@/store/useInventoryStore';
import { Package, AlertTriangle, BookOpen, ShoppingBasket, Box, Sparkles, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

const DashboardContent = ({ onNavigate }: { onNavigate: (tab: any) => void }) => {
    const { lowStockItems, categoryCounts, totalItems, stockLevels } = useInventoryAlerts();
    const items = useInventoryStore(state => state.items);
    const [trendData, setTrendData] = useState<{ name: string; Groceries: number; Stationery: number }[]>([]);

    // Re-fetch trend history from DB whenever inventory items change
    useEffect(() => {
        const ipc = (window as any).ipcRenderer;
        if (!ipc) return;
        ipc.invoke('db-query', { type: 'GET_STOCK_HISTORY' })
            .then((rows: any[]) => {
                if (!rows || rows.length === 0) { setTrendData([]); return; }
                const weekMap: Record<string, { Groceries: number; Stationery: number; count: number }> = {};
                rows.forEach((row: any) => {
                    const d = new Date(row.day);
                    const weekNum = Math.ceil(d.getDate() / 7);
                    const label = `Week ${weekNum}`;
                    if (!weekMap[label]) weekMap[label] = { Groceries: 0, Stationery: 0, count: 0 };
                    weekMap[label].Groceries += Number(row.Groceries);
                    weekMap[label].Stationery += Number(row.Stationery);
                    weekMap[label].count++;
                });
                const formatted = Object.entries(weekMap).map(([name, v]) => ({
                    name,
                    Groceries: Math.round(v.Groceries / v.count),
                    Stationery: Math.round(v.Stationery / v.count),
                }));
                setTrendData(formatted);
            })
            .catch(console.error);
    }, [items]); // re-runs every time inventory items change

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Top Stat Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div className="bg-card border border-border rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex flex-row items-center justify-between pb-2">
                        <h3 className="text-sm font-medium text-muted-foreground">Total Assets</h3>
                        <div className="h-9 w-9 bg-primary/10 rounded-lg flex items-center justify-center text-primary">
                            <Package className="h-4 w-4" />
                        </div>
                    </div>
                    <div>
                        <div className="text-3xl font-bold">{totalItems}</div>
                        <p className="text-xs text-muted-foreground mt-1 flex items-center">
                            <ArrowUpRight className="w-3 h-3 text-emerald-500 mr-1" /> Total units across all categories
                        </p>
                    </div>
                </div>

                <div className="bg-card border border-destructive/20 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
                    <div className="absolute inset-0 bg-destructive/5 group-hover:bg-destructive/10 transition-colors pointer-events-none" />
                    <div className="flex flex-row items-center justify-between pb-2">
                        <h3 className="text-sm font-medium text-destructive">Restock Required</h3>
                        <div className="h-9 w-9 bg-destructive/10 rounded-lg flex items-center justify-center text-destructive">
                            <AlertTriangle className="h-4 w-4" />
                        </div>
                    </div>
                    <div>
                        <div className="text-3xl font-bold text-destructive">{lowStockItems.length}</div>
                        <p className="text-xs text-destructive/70 mt-1">items below min-threshold</p>
                    </div>
                </div>

                <div className="bg-card border border-border rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex flex-row items-center justify-between pb-2">
                        <h3 className="text-sm font-medium text-muted-foreground">Education Supplies</h3>
                        <div className="h-9 w-9 bg-emerald-500/10 rounded-lg flex items-center justify-center text-emerald-500">
                            <BookOpen className="h-4 w-4" />
                        </div>
                    </div>
                    <div>
                        <div className="text-3xl font-bold">{categoryCounts.Stationery || 0}</div>
                        <p className="text-xs text-muted-foreground mt-1 flex items-center">
                            <ArrowUpRight className="w-3 h-3 text-emerald-500 mr-1" /> Stationery total units
                        </p>
                    </div>
                </div>

                <div className="bg-card border border-border rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex flex-row items-center justify-between pb-2">
                        <h3 className="text-sm font-medium text-muted-foreground">Food & Groceries</h3>
                        <div className="h-9 w-9 bg-amber-500/10 rounded-lg flex items-center justify-center text-amber-500">
                            <ShoppingBasket className="h-4 w-4" />
                        </div>
                    </div>
                    <div>
                        <div className="text-3xl font-bold">{categoryCounts.Groceries || 0}</div>
                        <p className="text-xs text-muted-foreground mt-1 flex items-center">
                            <ArrowDownRight className="w-3 h-3 text-rose-500 mr-1" /> Groceries total units
                        </p>
                    </div>
                </div>
            </div>

            {/* AI Insights & Charts */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
                {/* AI Predictive Insight Card */}
                <div className="col-span-full lg:col-span-2 bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-background border border-indigo-500/20 rounded-xl p-5 relative overflow-hidden shadow-sm">
                    <div className="absolute -right-10 -top-10 w-40 h-40 bg-indigo-500/20 rounded-full blur-3xl"></div>
                    <div className="flex items-center gap-2 mb-4">
                        <Sparkles className="w-5 h-5 text-indigo-500" />
                        <h3 className="font-semibold tracking-tight">AI Insights</h3>
                    </div>
                    <div className="space-y-4 relative z-10">
                        {lowStockItems.length > 0 ? (
                            <div className="bg-background/80 backdrop-blur border border-border rounded-lg p-3 text-sm">
                                <span className="font-semibold text-rose-500">High Risk:</span>{' '}
                                <strong>{lowStockItems[0].itemName}</strong> is critically low at{' '}
                                {lowStockItems[0].quantityAvailable} {lowStockItems[0].unit} (min: {lowStockItems[0].minThreshold}).
                                {lowStockItems.length > 1 && ` ${lowStockItems.length - 1} other item${lowStockItems.length > 2 ? 's' : ''} also below threshold.`}
                            </div>
                        ) : (
                            <div className="bg-background/80 backdrop-blur border border-emerald-500/30 rounded-lg p-3 text-sm">
                                <span className="font-semibold text-emerald-500">All Clear:</span>{' '}
                                All inventory items are above their minimum stock thresholds.
                            </div>
                        )}
                        {stockLevels.length > 0 && (
                            <div className="bg-background/80 backdrop-blur border border-border rounded-lg p-3 text-sm">
                                <span className="font-semibold text-emerald-500">Top Stock:</span>{' '}
                                <strong>{stockLevels[0].name}</strong> has the highest quantity at {stockLevels[0].stock} units.
                            </div>
                        )}
                        {stockLevels.length === 0 && lowStockItems.length === 0 && (
                            <div className="bg-background/80 backdrop-blur border border-border/50 rounded-lg p-3 text-sm text-muted-foreground">
                                Add inventory items to see real-time AI insights here.
                            </div>
                        )}
                        <button onClick={() => onNavigate('reports')} className="w-full py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg text-sm font-medium transition-colors shadow-sm">
                            Generate Action Plan
                        </button>
                    </div>
                </div>

                {/* Consumption Trends */}
                <div className="col-span-full lg:col-span-5 bg-card border border-border rounded-xl p-5 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="font-semibold tracking-tight">Consumption Trends</h3>
                            <p className="text-xs text-muted-foreground">Monthly stock levels of critical supplies</p>
                        </div>
                        <div className="p-2 bg-accent rounded-lg text-muted-foreground text-xs font-medium">Last 30 Days</div>
                    </div>
                    <div className="h-[250px] w-full">
                        {trendData.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-muted-foreground border border-dashed border-border rounded-lg gap-2">
                                <p className="text-sm font-medium">No trend data yet</p>
                                <p className="text-xs text-center px-4">Add or update inventory items to start tracking consumption trends.</p>
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorGroceries" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="colorStationery" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" opacity={0.3} />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} dy={10} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '8px', border: '1px solid hsl(var(--border))', color: 'hsl(var(--card-foreground))' }}
                                        itemStyle={{ color: 'hsl(var(--foreground))' }}
                                    />
                                    <Area type="monotone" dataKey="Groceries" stroke="#8b5cf6" strokeWidth={2} fillOpacity={1} fill="url(#colorGroceries)" />
                                    <Area type="monotone" dataKey="Stationery" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorStationery)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </div>
            </div>

            {/* Bottom Section */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-2">
                {/* Stock Levels Bar Chart */}
                <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="font-semibold tracking-tight">Stock Levels</h3>
                            <p className="text-xs text-muted-foreground">Top 5 highest volume items</p>
                        </div>
                    </div>
                    <div className="h-[250px] w-full">
                        {stockLevels.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-muted-foreground border border-dashed border-border rounded-lg gap-2">
                                <p className="text-sm font-medium">No inventory items yet</p>
                                <p className="text-xs">Add items to see stock levels here.</p>
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={stockLevels} layout="vertical" margin={{ top: 0, right: 0, left: 10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="hsl(var(--border))" opacity={0.3} />
                                    <XAxis type="number" hide />
                                    <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} width={80} />
                                    <Tooltip
                                        cursor={{ fill: 'hsl(var(--accent))' }}
                                        contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '8px', border: '1px solid hsl(var(--border))', color: 'hsl(var(--card-foreground))' }}
                                        itemStyle={{ color: 'hsl(var(--foreground))' }}
                                    />
                                    <Bar dataKey="stock" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={20} />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </div>

                {/* Requires Attention — Low Stock List */}
                <div className="bg-card border border-border rounded-xl p-5 shadow-sm flex flex-col">
                    <div className="mb-4">
                        <h3 className="font-semibold tracking-tight">Requires Attention</h3>
                        <p className="text-xs text-muted-foreground">Items falling below minimum physical thresholds.</p>
                    </div>
                    <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-3 h-[250px]">
                        {lowStockItems.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-muted-foreground p-8 border border-dashed border-border rounded-lg">
                                <Box className="h-10 w-10 text-muted-foreground/50 mb-3" />
                                <p className="text-sm">All stock levels are optimal.</p>
                            </div>
                        ) : (
                            lowStockItems.map(item => (
                                <div key={item.id} className="flex items-center justify-between p-3 rounded-lg bg-destructive/5 border border-destructive/10 hover:bg-destructive/10 transition-colors">
                                    <div className="flex items-center space-x-3">
                                        <div className="h-8 w-8 rounded-full bg-destructive/20 flex items-center justify-center text-destructive">
                                            <AlertTriangle className="h-4 w-4" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-foreground">{item.itemName}</p>
                                            <p className="text-[10px] text-muted-foreground font-mono">{item.itemId}</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-bold text-destructive">{item.quantityAvailable} <span className="text-xs font-normal">{item.unit}</span></p>
                                        <p className="text-[10px] text-muted-foreground">Min: {item.minThreshold}</p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default function InventoryDashboard({ onNavigate }: { onNavigate?: (tab: any) => void }) {
    return (
        <Suspense fallback={<div className="h-[400px] flex items-center justify-center text-muted-foreground animate-pulse">Loading Analytics...</div>}>
            <DashboardContent onNavigate={onNavigate || (() => { })} />
        </Suspense>
    );
}
