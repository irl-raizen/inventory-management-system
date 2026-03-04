import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Bell, Shield, Paintbrush, Layers, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { useInventoryStore } from '@/store/useInventoryStore';

export default function SettingsPanel() {
    const [activeTab, setActiveTab] = useState('categories');
    const items = useInventoryStore(state => state.items);

    // Compute live counts per category from the inventory store
    const FIXED_CATEGORIES = ['Stationery', 'Utensils', 'Groceries', 'Miscellaneous'] as const;
    const categoryCounts = FIXED_CATEGORIES.map(name => ({
        name,
        count: items.filter(i => i.primaryCategory === name).length,
    }));

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-500">
            <div>
                <h2 className="text-2xl font-bold tracking-tight">System Settings</h2>
                <p className="text-muted-foreground text-sm mt-1">Manage system configurations, defaults, and account preferences.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {/* Sidebar Navigation */}
                <div className="flex flex-col space-y-2 md:col-span-1 border-r border-border/50 pr-4">
                    {[
                        { id: 'profile', icon: User, label: 'Profile' },
                        { id: 'categories', icon: Layers, label: 'Categories' },
                        { id: 'preferences', icon: AlertTriangle, label: 'Alerts & Thresholds' },
                        { id: 'appearance', icon: Paintbrush, label: 'Appearance' },
                        { id: 'notifications', icon: Bell, label: 'Notifications' },
                        { id: 'security', icon: Shield, label: 'Security' },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center space-x-3 px-4 py-2.5 rounded-lg justify-start text-sm font-medium transition-colors w-full text-left ${activeTab === tab.id
                                ? 'bg-primary text-primary-foreground shadow-sm'
                                : 'hover:bg-accent/50 text-muted-foreground hover:text-foreground'
                                }`}
                        >
                            <tab.icon className="w-4 h-4" />
                            <span>{tab.label}</span>
                        </button>
                    ))}
                </div>

                {/* Main Content Area */}
                <div className="md:col-span-3 space-y-6">
                    {/* Categories Manager Tab */}
                    {activeTab === 'categories' && (
                        <div className="space-y-6 animate-in fade-in duration-300">
                            <Card className="border-border/60 shadow-lg bg-card/60 backdrop-blur-2xl">
                                <CardHeader>
                                    <CardTitle>Inventory Categories</CardTitle>
                                    <CardDescription>Live item counts per category, sourced directly from your inventory database.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div className="border border-border/60 rounded-lg overflow-hidden bg-background/50 backdrop-blur-sm">
                                        <table className="w-full text-sm text-left">
                                            <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
                                                <tr>
                                                    <th className="px-4 py-3 font-medium">Category Name</th>
                                                    <th className="px-4 py-3 font-medium">Item Types</th>
                                                    <th className="px-4 py-3 font-medium text-right">Status</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {categoryCounts.map((cat) => (
                                                    <tr key={cat.name} className="border-b border-border/50 last:border-0 hover:bg-accent/20 transition-colors">
                                                        <td className="px-4 py-3 font-medium">{cat.name}</td>
                                                        <td className="px-4 py-3 text-muted-foreground">{cat.count} item type{cat.count !== 1 ? 's' : ''}</td>
                                                        <td className="px-4 py-3 text-right">
                                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cat.count === 0
                                                                ? 'bg-muted text-muted-foreground border-border'
                                                                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                                                }`}>
                                                                {cat.count === 0 ? 'Empty' : 'Active'}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    <p className="text-xs text-muted-foreground">Categories are fixed to the four primary types used by Asha Trust. Add items via Record Intake to populate them.</p>
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {/* Alerts & Thresholds Tab */}
                    {activeTab === 'preferences' && (
                        <div className="space-y-6 animate-in fade-in duration-300">
                            <Card className="border-border/60 shadow-lg bg-card/60 backdrop-blur-2xl">
                                <CardHeader>
                                    <CardTitle>Low Stock Alerts</CardTitle>
                                    <CardDescription>Configure global definitions for low stock warnings.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between p-4 border border-border/60 rounded-lg bg-background/40 backdrop-blur-sm">
                                            <div className="space-y-0.5">
                                                <label className="text-sm font-medium">Default Low Stock Threshold</label>
                                                <p className="text-xs text-muted-foreground w-3/4">Trigger an alert when any item's quantity drops below this limit (unless overridden by category specific rules).</p>
                                            </div>
                                            <div className="flex items-center max-w-[100px]">
                                                <input type="number" defaultValue={20} className="w-full h-9 px-3 bg-background border border-border rounded-md text-sm outline-none focus:border-primary text-center" />
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between p-4 border border-border/60 rounded-lg bg-background/40 backdrop-blur-sm">
                                            <div className="space-y-0.5">
                                                <label className="text-sm font-medium">Email Notifications</label>
                                                <p className="text-xs text-muted-foreground w-3/4">Send daily summary emails if there are any active low stock or out-of-stock items.</p>
                                            </div>
                                            <label className="relative inline-flex items-center cursor-pointer">
                                                <input type="checkbox" className="sr-only peer" defaultChecked />
                                                <div className="w-9 h-5 bg-muted peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
                                            </label>
                                        </div>
                                    </div>
                                    <div className="flex justify-end pt-2">
                                        <button onClick={() => toast.success('Alert preferences saved successfully')} className="px-5 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-md hover:bg-primary/90 transition-colors">
                                            Save Preferences
                                        </button>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {/* Profile & Danger Zone Tab */}
                    {activeTab === 'profile' && (
                        <div className="space-y-6 animate-in fade-in duration-300">
                            <Card className="border-border/60 shadow-lg bg-card/60 backdrop-blur-2xl">
                                <CardHeader>
                                    <CardTitle>Profile Information</CardTitle>
                                    <CardDescription>Update your personal and organizational details here.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-1">
                                        <label className="text-sm font-medium flex items-center gap-1.5"><User className="w-4 h-4 text-muted-foreground" /> Full Name</label>
                                        <input className="w-full h-10 px-3 bg-background border border-border rounded-md text-sm outline-none focus:border-primary transition-colors" defaultValue="Admin User" />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-sm font-medium">Email Address</label>
                                        <input className="w-full h-10 px-3 bg-background border border-border rounded-md text-sm outline-none focus:border-primary transition-colors" defaultValue="admin@ashatrust.org" type="email" />
                                    </div>
                                    <div className="flex justify-end pt-4">
                                        <button onClick={() => toast.success('Profile updated')} className="px-5 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-md hover:bg-primary/90 transition-colors">
                                            Save Changes
                                        </button>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="border-destructive/30 shadow-lg bg-destructive/5 backdrop-blur-xl">
                                <CardHeader>
                                    <CardTitle className="text-destructive">Danger Zone</CardTitle>
                                    <CardDescription>Actions regarding your account that are irreversible.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 border border-destructive/20 rounded-lg bg-destructive/5">
                                        <div>
                                            <h4 className="font-semibold text-sm">Delete Account</h4>
                                            <p className="text-xs text-muted-foreground mt-1">Permanently remove your personal account and its data.</p>
                                        </div>
                                        <button onClick={() => toast.error('Account deletion requires Super Admin approval.')} className="mt-4 sm:mt-0 px-4 py-2 bg-destructive/90 text-destructive-foreground text-xs font-semibold rounded-md hover:bg-destructive transition-colors">
                                            Delete Account
                                        </button>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {/* Placeholder for other tabs */}
                    {['appearance', 'notifications', 'security'].includes(activeTab) && (
                        <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed border-border rounded-xl bg-accent/10 animate-in fade-in">
                            <h3 className="text-lg font-semibold capitalize mb-1">{activeTab} Settings</h3>
                            <p className="text-sm text-muted-foreground max-w-sm">This section is currently under development and will be available in future updates.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
