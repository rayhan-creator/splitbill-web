import React, { useState, useRef } from "react";
import { ReceiptItem, Currency } from "../types";
import { getColorForPerson, formatCurrencyVal } from "../utils";
import { 
  Upload, 
  Plus, 
  Trash2, 
  Sparkles, 
  FileText, 
  DollarSign, 
  Check, 
  X, 
  PlusCircle, 
  HelpCircle 
} from "lucide-react";

interface ReceiptPanelProps {
  items: ReceiptItem[];
  setItems: React.Dispatch<React.SetStateAction<ReceiptItem[]>>;
  tax: number;
  setTax: (tax: number) => void;
  tip: number;
  setTip: (tip: number) => void;
  subtotal: number;
  members: string[];
  addMember: (name: string) => void;
  onLoadSample: () => void;
  onParseReceipt: (base64Data: string, mimeType: string) => Promise<void>;
  isParsing: boolean;
  currency: Currency;
}

export default function ReceiptPanel({
  items,
  setItems,
  tax,
  setTax,
  tip,
  setTip,
  subtotal,
  members,
  addMember,
  onLoadSample,
  onParseReceipt,
  isParsing,
  currency,
}: ReceiptPanelProps) {
  const [dragActive, setDragActive] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [activeAssignItem, setActiveAssignItem] = useState<string | null>(null);
  const [newMemberName, setNewMemberName] = useState("");
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processUploadedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await processUploadedFile(e.target.files[0]);
    }
  };

  const processUploadedFile = async (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const base64String = reader.result as string;
      const base64Clean = base64String.split(",")[1];
      await onParseReceipt(base64Clean, file.type);
    };
    reader.readAsDataURL(file);
  };

  const executeAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName || !newItemPrice) return;
    const price = parseFloat(newItemPrice);
    if (isNaN(price)) return;

    const newItem: ReceiptItem = {
      id: Math.random().toString(36).substr(2, 9),
      name: newItemName.trim(),
      price: price,
      assignedTo: [],
    };

    setItems((prev) => [...prev, newItem]);
    setNewItemName("");
    setNewItemPrice("");
  };

  const removeReceiptItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const toggleItemAssignment = (itemId: string, personName: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          const alreadyAssigned = item.assignedTo.includes(personName);
          const updatedAssign = alreadyAssigned
            ? item.assignedTo.filter((name) => name !== personName)
            : [...item.assignedTo, personName];
          return { ...item, assignedTo: updatedAssign };
        }
        return item;
      })
    );
  };

  const handleCustomMemberAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    addMember(newMemberName.trim());
    setNewMemberName("");
  };

  const calculateAutoSubtotal = () => {
    return items.reduce((sum, item) => sum + item.price, 0);
  };

  return (
    <div className="flex flex-col h-full bg-white border border-neutral-200 rounded-2xl shadow-xs overflow-hidden" id="receipt-panel">
      {/* Panel Header */}
      <div className="p-5 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-neutral-900 text-white rounded-lg">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold font-display tracking-tight text-neutral-950">Receipt & Items</h2>
            <p className="text-xs text-neutral-500">Upload or manually construct list</p>
          </div>
        </div>

        <button
          onClick={onLoadSample}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-700 bg-white border border-neutral-200 rounded-lg hover:bg-neutral-50 active:bg-neutral-100 transition-colors shadow-2xs"
          id="load-sample-btn"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          Try Sample
        </button>
      </div>

      {/* Upload area or active receipt view */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {items.length === 0 ? (
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            className={`h-64 border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-6 text-center transition-all ${
              dragActive
                ? "border-neutral-900 bg-neutral-50 scale-[1.01]"
                : "border-neutral-200 bg-neutral-50/30 hover:border-neutral-300"
            } ${isParsing ? "pointer-events-none opacity-60" : ""}`}
            id="drag-drop-zone"
          >
            {isParsing ? (
              <div className="flex flex-col items-center space-y-3.5">
                <div className="relative">
                  <div className="w-12 h-12 border-4 border-neutral-950 border-t-transparent rounded-full animate-spin"></div>
                  <Sparkles className="w-4 h-4 text-amber-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
                </div>
                <div className="space-y-1">
                  <p className="font-medium text-sm text-neutral-900">AI is parsing receipt...</p>
                  <p className="text-xs text-neutral-500">Extracting individual line items & total prices</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="mx-auto w-10 h-10 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-600">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-neutral-900">
                    Drag and drop receipt image, or{" "}
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="text-neutral-950 underline font-semibold hover:text-neutral-800"
                    >
                      browse
                    </button>
                  </p>
                  <p className="text-xs text-neutral-400">PNG, JPG, or WEBP up to 10MB</p>
                </div>
                <div className="inline-flex gap-2">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-1.5 rounded-lg bg-neutral-900 text-white text-xs font-medium hover:bg-neutral-800 transition-colors"
                  >
                    Select File
                  </button>
                  <span className="text-xs text-neutral-300 flex items-center">or</span>
                  <button
                    onClick={onLoadSample}
                    className="px-3.5 py-1.5 rounded-lg bg-neutral-100 border border-neutral-200 text-neutral-800 text-xs font-medium hover:bg-neutral-200 transition-colors"
                  >
                    Load Standard Demo
                  </button>
                </div>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>
        ) : (
          /* Items List */
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-semibold text-neutral-400 uppercase tracking-wider pb-1">
              <span>Bill Items ({items.length})</span>
              <span>Tap to Split</span>
            </div>

            <div className="divide-y divide-neutral-100 overflow-hidden border border-neutral-200 rounded-xl">
              {items.map((item) => {
                const isAssignOpen = activeAssignItem === item.id;
                return (
                  <div key={item.id} className="group relative bg-white hover:bg-neutral-50/50 transition-colors">
                    <div className="p-3.5 flex items-start gap-3 justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start gap-2">
                          <button
                            onClick={() => removeReceiptItem(item.id)}
                            className="opacity-0 group-hover:opacity-100 p-1 text-neutral-400 hover:text-red-500 rounded-sm transition-opacity self-start mt-0.5"
                            title="Remove item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-medium text-neutral-900 truncate leading-snug">
                              {item.name}
                            </h4>
                            {/* Assigned People Badges */}
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {item.assignedTo.length === 0 ? (
                                <button
                                  onClick={() => setActiveAssignItem(isAssignOpen ? null : item.id)}
                                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-neutral-400 bg-neutral-50 border border-neutral-200 border-dashed px-2 py-0.5 rounded-full hover:bg-neutral-100 transition-colors"
                                >
                                  <PlusCircle className="w-2.5 h-2.5 text-neutral-400" />
                                  Unassigned
                                </button>
                              ) : (
                                item.assignedTo.map((name) => {
                                  const colors = getColorForPerson(name);
                                  return (
                                    <span
                                      key={name}
                                      className={`inline-flex items-center gap-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${colors.bg} ${colors.text} ${colors.border}`}
                                    >
                                      {name}
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          toggleItemAssignment(item.id, name);
                                        }}
                                        className="hover:bg-neutral-200/50 p-0.5 rounded-full transition-colors ml-0.5"
                                      >
                                        <X className="w-2 h-2" />
                                      </button>
                                    </span>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="text-right pl-3 flex flex-col items-end shrink-0 select-none">
                        <span className="text-sm font-semibold font-mono text-neutral-950">
                          {formatCurrencyVal(item.price, currency)}
                        </span>
                        <button
                          onClick={() => setActiveAssignItem(isAssignOpen ? null : item.id)}
                          className={`text-[10px] font-medium mt-1 px-2 py-0.5 border rounded-md transition-colors ${
                            isAssignOpen
                              ? "bg-neutral-100 text-neutral-800 border-neutral-300"
                              : "bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50"
                          }`}
                        >
                          Split
                        </button>
                      </div>
                    </div>

                    {/* Manual Assign dropdown modal inside the card */}
                    {isAssignOpen && (
                      <div className="bg-neutral-50 px-4 py-3 border-t border-neutral-100 rounded-b-lg shadow-inner">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                            Assign or Split item:
                          </span>
                          <button
                            onClick={() => setActiveAssignItem(null)}
                            className="p-1 hover:bg-neutral-200/50 rounded-full transition-colors"
                          >
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          </button>
                        </div>

                        {members.length === 0 ? (
                          <p className="text-xs text-neutral-400 py-1 italic">
                            No members added yet. Type in chat to auto-add or add below!
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {members.map((name) => {
                              const isAssigned = item.assignedTo.includes(name);
                              const colors = getColorForPerson(name);
                              return (
                                <button
                                  key={name}
                                  onClick={() => toggleItemAssignment(item.id, name)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border transition-all ${
                                    isAssigned
                                      ? `${colors.bg} ${colors.text} ${colors.border} ring-2 ring-neutral-900/10`
                                      : "bg-white text-neutral-500 border-neutral-200 hover:bg-neutral-100"
                                  }`}
                                >
                                  {isAssigned && <Check className="w-3 h-3 text-current" />}
                                  {name}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {/* Fast member addition in splitting pane */}
                        <form onSubmit={handleCustomMemberAdd} className="flex gap-1.5 mt-2.5">
                          <input
                            type="text"
                            placeholder="Add friend name (e.g. Dhruv)"
                            value={newMemberName}
                            onChange={(e) => setNewMemberName(e.target.value)}
                            className="flex-1 bg-white border border-neutral-200 rounded-md px-2.5 py-1 text-xs focus:ring-1 focus:ring-neutral-950 focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="bg-neutral-950 text-white rounded-md px-2.5 py-1 text-xs hover:bg-neutral-800 transition-all font-semibold shrink-0"
                          >
                            Add
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Manual item adder form */}
            <form onSubmit={executeAddCustomItem} className="flex items-center gap-2 p-3 bg-neutral-50/50 border border-neutral-200 border-dashed rounded-xl">
              <input
                type="text"
                placeholder="Custom item (e.g. Margherita)"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                className="flex-1 bg-white border border-neutral-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-neutral-900 focus:outline-none placeholder-neutral-400"
              />
              <div className="relative w-20">
                <span className="text-[10px] font-bold text-neutral-400 absolute left-2 top-1/2 -translate-y-1/2 select-none font-mono">
                  {currency.symbol}
                </span>
                <input
                  type="text"
                  placeholder="0.00"
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                  className="w-full bg-white border border-neutral-200 rounded-lg pl-6 pr-2 py-1.5 text-xs font-mono focus:ring-1 focus:ring-neutral-900 focus:outline-none placeholder-neutral-400"
                />
              </div>
              <button
                type="submit"
                disabled={!newItemName || !newItemPrice}
                className="bg-neutral-950 text-white p-2 rounded-lg hover:bg-neutral-800 disabled:opacity-30 disabled:hover:bg-neutral-950 transition-colors shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Pricing Totals Footer */}
      {items.length > 0 && (
        <div className="border-t border-neutral-200 p-5 bg-neutral-50 space-y-4 select-none">
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1">
                Subtotal
              </label>
              <div className="relative">
                <span className="text-xs font-bold text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 select-none font-mono">
                  {currency.symbol}
                </span>
                <input
                  type="text"
                  disabled
                  value={formatCurrencyVal(calculateAutoSubtotal(), currency)}
                  className="w-full bg-neutral-100/80 border border-neutral-200 rounded-lg pl-7 pr-3 py-1.5 text-xs font-mono font-semibold text-neutral-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1">
                  Tax
                </label>
                <div className="relative">
                  <span className="text-xs font-bold text-neutral-400 absolute left-2 top-1/2 -translate-y-1/2 select-none font-mono">
                    {currency.symbol}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={tax || ""}
                    onChange={(e) => setTax(parseFloat(e.target.value) || 0)}
                    className="w-full bg-white border border-neutral-200 rounded-lg pl-6 pr-1.5 py-1.5 text-xs font-mono focus:ring-1 focus:ring-neutral-900 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1">
                  Tip
                </label>
                <div className="relative">
                  <span className="text-xs font-bold text-neutral-400 absolute left-2 top-1/2 -translate-y-1/2 select-none font-mono">
                    {currency.symbol}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={tip || ""}
                    onChange={(e) => setTip(parseFloat(e.target.value) || 0)}
                    className="w-full bg-white border border-neutral-200 rounded-lg pl-6 pr-1.5 py-1.5 text-xs font-mono focus:ring-1 focus:ring-neutral-900 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Quick Clear Bill button */}
          <div className="flex gap-2">
            <button
              onClick={() => {
                setItems([]);
                setTax(0);
                setTip(0);
                setActiveAssignItem(null);
              }}
              className="flex-1 py-1.5 text-[10px] text-center font-semibold text-neutral-500 hover:text-neutral-950 hover:bg-neutral-200/50 bg-transparent rounded-lg transition-colors border border-dashed border-neutral-200 hover:border-neutral-300"
            >
              Clear Receipt & Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
