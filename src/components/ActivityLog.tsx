import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Activity, Clock, Edit, Plus, Trash, Search, Inbox } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface ActivityEntry {
    id: number;
    action: string;
    details: string;
    itemId: string | null;
    category: string | null;
    timestamp: string;
}

function getActionStyle(action: string) {
    if (action.startsWith('Added')) return { Icon: Plus, color: 'text-emerald-500', bg: 'bg-emerald-500/10' };
    if (action.startsWith('Updated')) return { Icon: Edit, color: 'text-indigo-500', bg: 'bg-indigo-500/10' };
    if (action.startsWith('Removed')) return { Icon: Trash, color: 'text-rose-500', bg: 'bg-rose-500/10' };
    return { Icon: Activity, color: 'text-muted-foreground', bg: 'bg-muted' };
}

function formatRelativeTime(timestamp: string): string {
    const diff = Date.now() - new Date(timestamp).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins} min${mins > 1 ? 's' : ''} ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} hour${hrs > 1 ? 's' : ''} ago`;
    const days = Math.floor(hrs / 24);
    return `${days} day${days > 1 ? 's' : ''} ago`;
}

export default function ActivityLog() {
    const [logs, setLogs] = useState<ActivityEntry[]>([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const ipc = (window as any).ipcRenderer;
        if (!ipc) { setLoading(false); return; }
        ipc.invoke('db-query', { type: 'GET_ACTIVITY_LOG' })
            .then((rows: ActivityEntry[]) => {
                setLogs(rows ?? []);
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    const filtered = logs.filter(l =>
        l.action.toLowerCase().includes(search.toLowerCase()) ||
        (l.details ?? '').toLowerCase().includes(search.toLowerCase()) ||
        (l.itemId ?? '').toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-500">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">System Activity Log</h2>
                    <p className="text-muted-foreground text-sm mt-1">A real-time record of all inventory actions performed in the system.</p>
                </div>
            </div>

            <Card className="border-border/60 shadow-lg bg-card/60 backdrop-blur-2xl">
                <CardHeader className="pb-4">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                        <div>
                            <CardTitle>Recent Events</CardTitle>
                            <CardDescription>Chronological history of all inventory operations.</CardDescription>
                        </div>
                        <div className="relative w-full sm:w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search logs..."
                                className="pl-9 h-9 text-sm"
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="h-48 flex items-center justify-center text-muted-foreground animate-pulse text-sm">Loading activity log...</div>
                    ) : filtered.length === 0 ? (
                        <div className="h-48 flex flex-col items-center justify-center text-muted-foreground border border-dashed border-border rounded-lg gap-3">
                            <Inbox className="w-10 h-10 text-muted-foreground/40" />
                            <p className="text-sm font-medium">No activity recorded yet</p>
                            <p className="text-xs text-center max-w-xs">Every time you add, update, or remove an inventory item it will appear here.</p>
                        </div>
                    ) : (
                        <div className="relative border-s border-border ml-5 mt-4 pb-4">
                            {filtered.map((log) => {
                                const { Icon, color, bg } = getActionStyle(log.action);
                                return (
                                    <div key={log.id} className="mb-8 ms-6 relative group">
                                        <span className={`absolute -start-[35px] flex items-center justify-center w-8 h-8 rounded-full ring-4 ring-card ${bg} transition-transform group-hover:scale-110`}>
                                            <Icon className={`w-4 h-4 ${color}`} />
                                        </span>
                                        <div className="p-4 bg-background/50 backdrop-blur-sm rounded-xl border border-border/60 hover:bg-accent/40 transition-colors shadow-sm">
                                            <div className="flex items-start justify-between">
                                                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 mb-2">
                                                    <h3 className="text-sm font-semibold text-foreground">{log.action}</h3>
                                                    {log.category && (
                                                        <>
                                                            <span className="hidden sm:inline text-muted-foreground">•</span>
                                                            <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full border border-border">
                                                                {log.category}
                                                            </span>
                                                        </>
                                                    )}
                                                </div>
                                                <time className="text-xs font-medium text-muted-foreground flex items-center flex-shrink-0 whitespace-nowrap mt-0.5 sm:mt-0">
                                                    <Clock className="w-3 h-3 mr-1" />
                                                    {formatRelativeTime(log.timestamp)}
                                                </time>
                                            </div>
                                            <p className="text-sm font-medium text-muted-foreground">{log.details}</p>
                                            {log.itemId && (
                                                <p className="text-[10px] font-mono text-muted-foreground/60 mt-1">{log.itemId}</p>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
