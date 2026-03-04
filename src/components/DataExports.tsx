import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Download, FileSpreadsheet, FileText, Calendar, Filter, RefreshCw, Loader2 } from 'lucide-react';
import { useInventoryStore } from '@/store/useInventoryStore';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { toast } from 'sonner';

export default function DataExports() {
    const items = useInventoryStore((state) => state.items);
    const [isExportingPDF, setIsExportingPDF] = useState(false);
    const [isExportingCSV, setIsExportingCSV] = useState(false);

    const handleExportPDF = async () => {
        setIsExportingPDF(true);
        try {
            const doc = new jsPDF();
            doc.text('Asha Trust Inventory Report', 14, 15);

            const tableData = items.map(item => [
                item.itemId,
                item.itemName,
                item.primaryCategory,
                item.quantityAvailable.toString(),
                item.condition
            ]);

            autoTable(doc, {
                head: [['ID', 'Name', 'Category', 'Quantity', 'Condition']],
                body: tableData,
                startY: 20,
            });

            if ((window as any).ipcRenderer) {
                const pdfBytes = doc.output('arraybuffer');
                (window as any).ipcRenderer.send('window-export-pdf', pdfBytes);
                toast.success('PDF export dialog opened');
            } else {
                doc.save('Inventory-Report.pdf');
                toast.success('PDF Downloaded');
            }
        } catch (error) {
            toast.error('Failed to export PDF');
            console.error(error);
        } finally {
            setIsExportingPDF(false);
        }
    };

    const handleExportCSV = () => {
        setIsExportingCSV(true);
        try {
            const headers = ['ID', 'Name', 'Category', 'Quantity', 'Condition'];
            const rows = items.map(item => [
                item.itemId,
                `"${item.itemName}"`,
                item.primaryCategory,
                item.quantityAvailable,
                item.condition
            ]);

            const csvContent = headers.join(",") + "\n" + rows.map(e => e.join(",")).join("\n");

            if ((window as any).ipcRenderer) {
                (window as any).ipcRenderer.send('window-export-csv', csvContent);
                toast.info("Select location to save CSV...");
                (window as any).ipcRenderer.on('export-csv-success', () => {
                    toast.success("CSV Exported successfully!");
                    setIsExportingCSV(false);
                });
            } else {
                const encodedUri = encodeURI("data:text/csv;charset=utf-8," + csvContent);
                const link = document.createElement('a');
                link.setAttribute('href', encodedUri);
                link.setAttribute('download', 'Inventory-Report.csv');
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                toast.success('CSV Downloaded');
                setIsExportingCSV(false);
            }
        } catch (error) {
            toast.error('Failed to export CSV');
            console.error(error);
            setIsExportingCSV(false);
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-500">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Exports & Reports</h2>
                    <p className="text-muted-foreground text-sm mt-1">Generate, schedule, and download analytical reports for data-driven decisions.</p>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={() => window.location.reload()} className="flex items-center gap-2 px-3 py-2 bg-accent text-foreground rounded-lg text-sm font-medium hover:bg-accent/80 transition-all shadow-sm">
                        <RefreshCw className="w-4 h-4" /> Refresh Data
                    </button>
                    <button onClick={() => toast.info('Scheduling features coming in v2')} className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-all shadow-sm glow-effect">
                        <Calendar className="w-4 h-4" /> Schedule Report
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                <Card className="border-border shadow-sm hover:shadow-md transition-all">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <div className="space-y-1">
                            <CardTitle>Inventory PDF Report</CardTitle>
                            <CardDescription>Generate a comprehensive list of all current inventory items in PDF format.</CardDescription>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center">
                            <FileText className="w-5 h-5 text-rose-500" />
                        </div>
                    </CardHeader>
                    <CardContent className="pt-4">
                        <button
                            onClick={handleExportPDF}
                            disabled={isExportingPDF || items.length === 0}
                            className="w-full flex justify-center items-center gap-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                        >
                            {isExportingPDF ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                            Export to PDF
                        </button>
                    </CardContent>
                </Card>

                <Card className="border-border shadow-sm hover:shadow-md transition-all">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <div className="space-y-1">
                            <CardTitle>Inventory CSV Export</CardTitle>
                            <CardDescription>Download inventory data as a CSV for use in standard spreadsheets.</CardDescription>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                            <FileSpreadsheet className="w-5 h-5 text-emerald-500" />
                        </div>
                    </CardHeader>
                    <CardContent className="pt-4">
                        <button
                            onClick={handleExportCSV}
                            disabled={isExportingCSV || items.length === 0}
                            className="w-full flex justify-center items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                        >
                            {isExportingCSV ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                            Export to CSV
                        </button>
                    </CardContent>
                </Card>
            </div>

            <div className="w-full mt-8 p-8 rounded-2xl border-2 border-dashed border-border bg-card/50 flex flex-col items-center justify-center text-center">
                <div className="w-12 h-12 bg-accent text-muted-foreground rounded-full flex items-center justify-center mb-4">
                    <Filter className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold mb-2">Need a custom report?</h3>
                <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
                    Use our advanced query builder to create tailored reports with custom data points, visual charts, and scheduled automated email delivery.
                </p>
                <button onClick={() => toast.info('Advanced query builder is coming soon in v2!')} className="px-5 py-2.5 bg-background border border-border flex items-center justify-center shadow-sm rounded-lg text-sm font-medium hover:bg-accent hover:text-foreground transition-colors">
                    Open Query Builder
                </button>
            </div>
        </div>
    );
}
