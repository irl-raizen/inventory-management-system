import React, { useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useInventoryStore, InventoryItem } from '@/store/useInventoryStore';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Save, AlertCircle, ChevronRight, ChevronLeft, UploadCloud, File, X, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

const formSchema = z.object({
    itemId: z.string().min(1, "Item ID / SKU is required"),
    itemName: z.string().min(1, "Item Name is required"),
    description: z.string().optional(),
    primaryCategory: z.enum(['Stationery', 'Utensils', 'Groceries', 'Miscellaneous'] as const),
    subCategory: z.string().optional(),
    unit: z.enum(['Pieces', 'Kg', 'Grams', 'Liters', 'Packets', 'Boxes'] as const),
    quantityAvailable: z.number().min(0, "Quantity must be 0 or more"),
    minThreshold: z.number().min(0, "Threshold must be 0 or more"),
    condition: z.enum(['New', 'In Use', 'Needs Repair', 'Needs Replacement'] as const),
    expiryDate: z.string().optional(),
    supplierName: z.string().optional(),
    dateReceived: z.string().min(1, "Date Received is required"),
    storageLocation: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function InventoryEntryForm({ onSuccess }: { onSuccess?: () => void }) {
    const addItem = useInventoryStore(state => state.addItem);
    const [step, setStep] = useState(1);
    const [isDragging, setIsDragging] = useState(false);
    const [uploadedFile, setUploadedFile] = useState<File | null>(null);

    const { register, handleSubmit, watch, trigger, formState: { errors } } = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            primaryCategory: 'Stationery',
            unit: 'Pieces',
            condition: 'New',
            quantityAvailable: 0,
            minThreshold: 10,
            dateReceived: new Date().toISOString().split('T')[0]
        }
    });

    const primaryCategory = watch('primaryCategory');

    const nextStep = async () => {
        let fieldsToValidate: (keyof FormValues)[] = [];
        if (step === 1) fieldsToValidate = ['itemId', 'itemName', 'primaryCategory'];
        if (step === 2) fieldsToValidate = ['quantityAvailable', 'minThreshold', 'condition'];

        const isStepValid = await trigger(fieldsToValidate);
        if (isStepValid) {
            setStep(prev => prev + 1);
        } else {
            toast.error("Please fill in all required fields correctly.");
        }
    };

    const prevStep = () => setStep(prev => prev - 1);

    const onDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const onDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const onDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            setUploadedFile(e.dataTransfer.files[0]);
            toast.success("File attached successfully.");
        }
    }, []);

    const onSubmit = (data: FormValues) => {
        const newItem: Omit<InventoryItem, 'id'> = {
            ...data,
            expiryDate: data.expiryDate ? new Date(data.expiryDate) : undefined,
            dateReceived: new Date(data.dateReceived),
        };

        addItem(newItem);
        toast.success("Item successfully added to inventory!");
        if (onSuccess) onSuccess();
    };

    return (
        <div className="max-w-3xl mx-auto w-full space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-500">
            {/* Header / Progress bar */}
            <div>
                <h2 className="text-2xl font-bold tracking-tight mb-2">New Intake Entry</h2>
                <p className="text-muted-foreground text-sm">Register new material intakes by completing the steps below.</p>

                <div className="mt-8 relative flex items-center justify-between">
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-border/50 rounded-full z-0 overflow-hidden">
                        <div
                            className="h-full bg-primary transition-all duration-500 ease-in-out"
                            style={{ width: step === 1 ? '15%' : step === 2 ? '50%' : '100%' }}
                        />
                    </div>
                    {[1, 2, 3].map((s) => (
                        <div key={s} className="relative z-10 flex flex-col items-center gap-2">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 shadow-md ${step >= s
                                ? 'bg-primary text-primary-foreground border-2 border-primary ring-4 ring-primary/20 scale-110'
                                : 'bg-card/40 backdrop-blur-sm text-foreground/50 border-2 border-border/60 hover:border-primary/50'
                                }`}>
                                {step > s ? <CheckCircle2 className="w-5 h-5" /> : s}
                            </div>
                            <span className={`text-[10px] font-medium uppercase tracking-wider absolute -bottom-6 whitespace-nowrap ${step >= s ? 'text-primary' : 'text-muted-foreground'}`}>
                                {s === 1 ? 'Item Details' : s === 2 ? 'Inventory Limits' : 'Source & Finish'}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Form Inner Card */}
            <div className="bg-card/60 backdrop-blur-2xl border border-border/60 rounded-2xl shadow-2xl mt-12 p-6 md:p-8 relative overflow-hidden">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

                    {/* STEP 1: Details */}
                    {step === 1 && (
                        <div className="space-y-6 animate-in slide-in-from-right-8 fade-in duration-300">
                            <h3 className="text-lg font-semibold flex items-center gap-2">
                                <span className="w-6 h-6 rounded-md bg-primary/10 text-primary flex items-center justify-center text-xs">1</span>
                                Basic Details
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border">
                                <div className="space-y-2">
                                    <Label htmlFor="itemId">Item ID / SKU <span className="text-destructive">*</span></Label>
                                    <Input id="itemId" placeholder="e.g., STAT-005" className="bg-background" {...register('itemId')} />
                                    {errors.itemId && <p className="text-xs text-destructive flex items-center mt-1"><AlertCircle className="w-3 h-3 mr-1" />{errors.itemId.message}</p>}
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="itemName">Item Name <span className="text-destructive">*</span></Label>
                                    <Input id="itemName" placeholder="e.g., A4 Notebooks" className="bg-background" {...register('itemName')} />
                                    {errors.itemName && <p className="text-xs text-destructive flex items-center mt-1"><AlertCircle className="w-3 h-3 mr-1" />{errors.itemName.message}</p>}
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="primaryCategory">Category <span className="text-destructive">*</span></Label>
                                    <select
                                        id="primaryCategory"
                                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                        {...register('primaryCategory')}
                                    >
                                        <option value="Stationery">Stationery</option>
                                        <option value="Utensils">Utensils</option>
                                        <option value="Groceries">Groceries</option>
                                        <option value="Miscellaneous">Miscellaneous</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="subCategory">Sub Category</Label>
                                    <Input id="subCategory" placeholder="e.g., Writing, Grains" className="bg-background" {...register('subCategory')} />
                                </div>
                                <div className="space-y-2 md:col-span-2">
                                    <Label htmlFor="description">Description</Label>
                                    <textarea
                                        id="description"
                                        rows={3}
                                        placeholder="Product details, supplier conditions..."
                                        className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        {...register('description')}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* STEP 2: Stock Metrics */}
                    {step === 2 && (
                        <div className="space-y-6 animate-in slide-in-from-right-8 fade-in duration-300">
                            <h3 className="text-lg font-semibold flex items-center gap-2">
                                <span className="w-6 h-6 rounded-md bg-primary/10 text-primary flex items-center justify-center text-xs">2</span>
                                Lifecycle & Stock
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border">
                                <div className="space-y-2">
                                    <Label>Quantity Added <span className="text-destructive">*</span></Label>
                                    <div className="flex space-x-2">
                                        <Input type="number" {...register('quantityAvailable', { valueAsNumber: true })} className="w-2/3 bg-background" />
                                        <select
                                            className="flex h-10 w-1/3 rounded-md border border-input bg-background px-3 py-2 text-sm"
                                            {...register('unit')}
                                        >
                                            <option value="Pieces">Pieces</option>
                                            <option value="Kg">Kg</option>
                                            <option value="Grams">Grams</option>
                                            <option value="Liters">Liters</option>
                                            <option value="Packets">Packets</option>
                                            <option value="Boxes">Boxes</option>
                                        </select>
                                    </div>
                                    {errors.quantityAvailable && <p className="text-xs text-destructive mt-1">{errors.quantityAvailable.message}</p>}
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="minThreshold">Min. Alert Threshold <span className="text-destructive">*</span></Label>
                                    <Input type="number" id="minThreshold" className="bg-background" {...register('minThreshold', { valueAsNumber: true })} />
                                    {errors.minThreshold && <p className="text-xs text-destructive mt-1">{errors.minThreshold.message}</p>}
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="condition">Condition <span className="text-destructive">*</span></Label>
                                    <select
                                        id="condition"
                                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                        {...register('condition')}
                                    >
                                        <option value="New">New</option>
                                        <option value="In Use">In Use</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="expiryDate" className={primaryCategory === 'Groceries' ? 'text-amber-500 font-bold' : ''}>
                                        Expiry Date {primaryCategory === 'Groceries' ? <span className="text-destructive">*</span> : '(Optional)'}
                                    </Label>
                                    <Input type="date" id="expiryDate" className="bg-background" {...register('expiryDate')} />
                                    {errors.expiryDate && <p className="text-xs text-amber-500 mt-1">{errors.expiryDate.message}</p>}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* STEP 3: Source & Attachments */}
                    {step === 3 && (
                        <div className="space-y-6 animate-in slide-in-from-right-8 fade-in duration-300">
                            <h3 className="text-lg font-semibold flex items-center gap-2">
                                <span className="w-6 h-6 rounded-md bg-primary/10 text-primary flex items-center justify-center text-xs">3</span>
                                Origin & Attachments
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border">
                                <div className="space-y-2">
                                    <Label htmlFor="supplierName">Supplier / Donor (Optional)</Label>
                                    <Input id="supplierName" placeholder="e.g., Local Wholesale" className="bg-background" {...register('supplierName')} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="dateReceived">Date Received <span className="text-destructive">*</span></Label>
                                    <Input type="date" id="dateReceived" className="bg-background" {...register('dateReceived')} />
                                    {errors.dateReceived && <p className="text-xs text-destructive mt-1">{errors.dateReceived.message}</p>}
                                </div>
                                <div className="space-y-2 md:col-span-2">
                                    <Label htmlFor="storageLocation">Storage Location</Label>
                                    <Input id="storageLocation" placeholder="e.g., Warehouse A, Shelf 3" className="bg-background" {...register('storageLocation')} />
                                </div>

                                {/* Drag & Drop File Upload Zone */}
                                <div className="md:col-span-2 space-y-2">
                                    <Label>Attachments (Receipts, Photos)</Label>
                                    <div
                                        onDragOver={onDragOver}
                                        onDragLeave={onDragLeave}
                                        onDrop={onDrop}
                                        className={`mt-2 border-2 border-dashed rounded-xl p-8 text-center transition-all ${isDragging
                                            ? 'border-primary bg-primary/10 scale-[1.02]'
                                            : uploadedFile
                                                ? 'border-emerald-500/50 bg-emerald-500/10'
                                                : 'border-border/60 bg-background/50 backdrop-blur-sm hover:bg-accent/40 hover:border-muted-foreground/60 cursor-pointer'
                                            }`}
                                    >
                                        {!uploadedFile ? (
                                            <div className="flex flex-col items-center justify-center pointer-events-none">
                                                <UploadCloud className={`w-10 h-10 mb-3 ${isDragging ? 'text-primary' : 'text-muted-foreground'}`} />
                                                <p className="text-sm font-medium">Drag & drop files here</p>
                                                <p className="text-xs text-muted-foreground mt-1">or click to browse from device (max 5MB)</p>
                                            </div>
                                        ) : (
                                            <div className="flex items-center justify-center gap-3">
                                                <File className="w-8 h-8 text-emerald-500" />
                                                <div className="text-left flex-1 max-w-[200px]">
                                                    <p className="text-sm font-medium truncate">{uploadedFile.name}</p>
                                                    <p className="text-xs text-muted-foreground">{(uploadedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={(e) => { e.stopPropagation(); setUploadedFile(null); }}
                                                    className="p-1 hover:bg-destructive/10 text-destructive rounded-md transition-colors"
                                                >
                                                    <X className="w-5 h-5" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Navigation Buttons */}
                    <div className="pt-6 mt-6 border-t border-border flex items-center justify-between">
                        <button
                            type="button"
                            onClick={prevStep}
                            disabled={step === 1}
                            className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-colors ${step === 1 ? 'opacity-0 pointer-events-none' : 'text-muted-foreground hover:bg-accent hover:text-foreground'}`}
                        >
                            <ChevronLeft className="w-4 h-4 mr-1" /> Back
                        </button>

                        <div className="flex items-center gap-4">
                            {step < 3 ? (
                                <button
                                    type="button"
                                    onClick={nextStep}
                                    className="flex items-center px-6 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-all shadow-sm active:scale-95"
                                >
                                    Continue <ChevronRight className="w-4 h-4 ml-1" />
                                </button>
                            ) : (
                                <button
                                    type="submit"
                                    className="flex items-center px-6 py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg text-sm font-medium transition-all shadow-md active:scale-95 glow-effect"
                                >
                                    <Save className="w-4 h-4 mr-2" />
                                    Confirm & Save
                                </button>
                            )}
                        </div>
                    </div>

                </form>
            </div>
        </div>
    );
}
