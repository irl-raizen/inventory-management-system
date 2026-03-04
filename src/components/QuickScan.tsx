import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { X, Camera, ScanLine } from 'lucide-react';
import { useInventoryStore } from '@/store/useInventoryStore';

interface QuickScanProps {
    onClose: () => void;
    onFound: (id: string) => void;
}

export default function QuickScan({ onClose, onFound }: QuickScanProps) {
    const scannerRef = useRef<Html5Qrcode | null>(null);
    const [error, setError] = useState<string>('');
    const items = useInventoryStore(state => state.items);

    useEffect(() => {
        const startScanner = async () => {
            try {
                const html5QrCode = new Html5Qrcode("reader");
                scannerRef.current = html5QrCode;

                const cameras = await Html5Qrcode.getCameras();
                if (cameras && cameras.length > 0) {
                    await html5QrCode.start(
                        { facingMode: "environment" },
                        {
                            fps: 10,
                            qrbox: { width: 250, height: 250 }
                        },
                        (decodedText) => {
                            // On successful scan
                            const foundItem = items.find(i => i.itemId === decodedText || i.id === decodedText);
                            if (foundItem) {
                                html5QrCode.stop();
                                onFound(foundItem.id);
                            } else {
                                setError(`No item found for SKU: ${decodedText}`);
                            }
                        },
                        () => {
                            // ignore background errors
                        }
                    );
                } else {
                    setError('No cameras found.');
                }
            } catch (err: any) {
                setError(err.message || 'Error starting scanner');
            }
        };

        startScanner();

        return () => {
            if (scannerRef.current?.isScanning) {
                scannerRef.current.stop().catch(() => { });
            }
        };
    }, [items, onFound]);

    return (
        <div className="fixed inset-0 bg-background/90 backdrop-blur-md z-[100] flex items-center justify-center animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-card w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border border-border">
                <div className="flex items-center justify-between p-4 border-b border-border/50">
                    <h3 className="font-bold flex items-center"><ScanLine className="w-5 h-5 mr-2 text-primary" /> Scan Barcode</h3>
                    <button onClick={onClose} className="p-2 bg-accent hover:bg-destructive hover:text-white rounded-full transition-colors">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="p-6">
                    <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-black flex items-center justify-center">
                        <div id="reader" className="w-full h-full" />

                        <div className="absolute inset-0 pointer-events-none border-[3px] border-primary/50" />

                        <div className="absolute top-1/2 left-0 w-full h-[2px] bg-red-500 shadow-[0_0_10px_red] animate-[pulse_2s_ease-in-out_infinite] z-20 pointer-events-none opacity-50"></div>

                        <div className="absolute inset-0 flex flex-col items-center justify-center text-white/50 z-10 pointer-events-none">
                            <Camera className="w-12 h-12 mb-2 opacity-20" />
                            <p className="text-sm font-medium">Position barcode inside</p>
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="px-6 pb-6 text-center">
                        <p className="text-sm text-destructive font-medium bg-destructive/10 py-2 rounded-lg">{error}</p>
                    </div>
                )}
            </div>
        </div>
    );
}
