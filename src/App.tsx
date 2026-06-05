import React, { useState } from "react";
import { ReceiptItem, ChatMessage, Currency } from "./types";
import { calculateSplits, SAMPLE_RECEIPT, SUPPORTED_CURRENCIES, formatCurrencyVal, convertCurrency } from "./utils";
import ReceiptPanel from "./components/ReceiptPanel";
import ChatPanel from "./components/ChatPanel";
import SummaryPanel from "./components/SummaryPanel";
import { Sparkles, DollarSign, RefreshCw, Layers, FileText, Smartphone } from "lucide-react";

export default function App() {
  const [items, setItems] = useState<ReceiptItem[]>([]);
  const [tax, setTax] = useState<number>(0);
  const [tip, setTip] = useState<number>(0);
  const [members, setMembers] = useState<string[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [isProcessingChat, setIsProcessingChat] = useState<boolean>(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [currency, setCurrency] = useState<Currency>(
    SUPPORTED_CURRENCIES.find(c => c.code === "IDR") || SUPPORTED_CURRENCIES[0]
  );

  // Convert all items, tax, and tip on currency selection change
  const handleCurrencyChange = (newCode: string) => {
    const nextCurrency = SUPPORTED_CURRENCIES.find((c) => c.code === newCode);
    if (!nextCurrency) return;

    const oldCode = currency.code;

    setItems((prevItems) =>
      prevItems.map((item) => ({
        ...item,
        price: convertCurrency(item.price, oldCode, newCode),
      }))
    );
    setTax((prevTax) => convertCurrency(prevTax, oldCode, newCode));
    setTip((prevTip) => convertCurrency(prevTip, oldCode, newCode));
    setCurrency(nextCurrency);
  };

  // Load a demo/sample dataset with values converted from USD to the active currency
  const handleLoadSample = () => {
    const baseCode = "USD";
    const destCode = currency.code;

    setItems(
      SAMPLE_RECEIPT.items.map(item => ({
        ...item,
        price: convertCurrency(item.price, baseCode, destCode),
        assignedTo: []
      }))
    );
    setTax(convertCurrency(SAMPLE_RECEIPT.tax, baseCode, destCode));
    setTip(convertCurrency(SAMPLE_RECEIPT.tip, baseCode, destCode));
    setMembers([...SAMPLE_RECEIPT.members]);
    
    const welcomeMsg: ChatMessage = {
      id: Math.random().toString(),
      sender: "assistant",
      text: `👋 I've loaded a delicious gourmet sample receipt in ${currency.name}!\n\nDhruv, Sarah, and Sue are on the bill ledger. Start writing commands such as:\n• 'Dhruv had the double cheeseburger'\n• 'Sarah and Sue shared the truffle fries'\n• 'Everyone shared the avocado salad'`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages([welcomeMsg]);
    setErrorText(null);
  };

  // Upload and Parse receipt base64 code
  const handleParseReceipt = async (base64Data: string, mimeType: string) => {
    setIsParsing(true);
    setErrorText(null);

    try {
      const response = await fetch("/api/receipt/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ base64Data, mimeType }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to scan receipt image.");
      }

      if (data.items && Array.isArray(data.items)) {
        const detectedCode = data.detectedCurrencyCode || "USD";
        const currentCode = currency.code;

        const parsedItems: ReceiptItem[] = data.items.map((item: any, idx: number) => {
          const rawPrice = typeof item.price === "number" ? Math.max(0, item.price) : 0;
          return {
            id: `ai-item-${idx}-${Math.random().toString(36).substr(2, 5)}`,
            name: item.name || `Item ${idx + 1}`,
            price: convertCurrency(rawPrice, detectedCode, currentCode),
            assignedTo: [],
          };
        });

        setItems(parsedItems);
        const rawTax = typeof data.tax === "number" ? data.tax : 0;
        setTax(convertCurrency(rawTax, detectedCode, currentCode));

        const rawTip = typeof data.tip === "number" ? data.tip : 0;
        setTip(convertCurrency(rawTip, detectedCode, currentCode));

        // Prepopulate standard member pool if empty
        if (members.length === 0) {
          setMembers(["Dhruv", "Sarah", "Sue"]);
        }

        const scanSuccessMsg: ChatMessage = {
          id: Math.random().toString(),
          sender: "assistant",
          text: `🎯 Receipt analyzed successfully! (Detected original currency: ${detectedCode})\n\nI classified **${data.items.length} items** totalling a subtotal of **${formatCurrencyVal(parsedItems.reduce((s, i) => s + i.price, 0), currency)}**. You can now assign them simply by speaking or assigning manually on the left!`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };

        setMessages((prev) => [...prev, scanSuccessMsg]);
      } else {
        throw new Error("Invalid output received from scanner.");
      }
    } catch (err: any) {
      console.error(err);
      setErrorText(err.message || "Could not successfully parse image. Try another or load standard sample!");
    } finally {
      setIsParsing(false);
    }
  };

  // Process smart chat query commands
  const handleSendMessage = async (text: string) => {
    const userMsg: ChatMessage = {
      id: Math.random().toString(),
      sender: "user",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsProcessingChat(true);

    try {
      const response = await fetch("/api/chat/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          items,
          members,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Search Assistant could not evaluate instruction.");
      }

      // 1. Process custom assignment updates
      if (data.updatedItems && Array.isArray(data.updatedItems)) {
        // Build map for instant lookup of assignments by ID
        const assignMap = new Map<string, string[]>();
        data.updatedItems.forEach((uItem: any) => {
          if (uItem.id && Array.isArray(uItem.assignedTo)) {
            assignMap.set(uItem.id, uItem.assignedTo);
          }
        });

        // Apply back to state
        setItems((prev) =>
          prev.map((item) => {
            if (assignMap.has(item.id)) {
              return { ...item, assignedTo: assignMap.get(item.id)! };
            }
            return item;
          })
        );
      }

      // 2. Add newly mentioned members to ledger list
      if (data.newMembers && Array.isArray(data.newMembers) && data.newMembers.length > 0) {
        setMembers((prev) => {
          const combined = [...prev];
          data.newMembers.forEach((newMem: string) => {
            const trimmed = newMem.trim();
            if (trimmed && !combined.map(c => c.toLowerCase()).includes(trimmed.toLowerCase())) {
              combined.push(trimmed);
            }
          });
          return combined;
        });
      }

      // 3. Output AI response
      const aiResponseMsg: ChatMessage = {
        id: Math.random().toString(),
        sender: "assistant",
        text: data.assistantMessage || "Assignments recalculated.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiResponseMsg]);
    } catch (err: any) {
      console.error(err);
      const errorMsg: ChatMessage = {
        id: Math.random().toString(),
        sender: "assistant",
        text: `⚠️ Sorry, I ran into trouble processing that: ${err.message || "Internal server error"}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsProcessingChat(false);
    }
  };

  const handleClearChat = () => {
    setMessages([]);
  };

  const handleAddMember = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (!members.map(m => m.toLowerCase()).includes(trimmed.toLowerCase())) {
      setMembers((prev) => [...prev, trimmed]);
    }
  };

  const handleRemoveMember = (name: string) => {
    // Remove from members list
    setMembers((prev) => prev.filter((m) => m !== name));
    // Clear item associations
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        assignedTo: item.assignedTo.filter((m) => m !== name),
      }))
    );
  };

  // Perform split computations
  const { personBills, assignedSubtotal, unassignedSubtotal, totalBill } = calculateSplits(
    items,
    tax,
    tip,
    members
  );

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col antialiased">
      {/* Premium Header brand banner */}
      <header className="bg-white border-b border-neutral-200 sticky top-0 z-50 px-6 py-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between select-none">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-neutral-900 text-white rounded-xl flex items-center justify-center font-display font-semibold shadow-xs">
            🧾
          </div>
          <div>
            <h1 className="text-lg font-bold font-display tracking-tight text-neutral-900 leading-tight">
              AI Bill Splitter
            </h1>
            <p className="text-[11px] text-neutral-500 font-medium">
              Intelligent multi-person cost splitting engine
            </p>
          </div>
        </div>

        {/* Status & Country Currency Dropdown Selector */}
        <div className="flex items-center gap-3 w-full sm:w-auto text-xs font-medium text-neutral-600">
          <div className="flex items-center gap-2 bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-1.5 shadow-2xs hover:border-neutral-300 transition-colors w-full sm:w-auto">
            <span className="text-[10px] uppercase font-bold text-neutral-400 shrink-0">Mata Uang:</span>
            <select
              value={currency.code}
              onChange={(e) => handleCurrencyChange(e.target.value)}
              className="bg-transparent border-none text-xs font-semibold text-neutral-800 focus:outline-none focus:ring-0 cursor-pointer pr-1 w-full sm:w-auto"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.symbol} ({c.code}) - {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="hidden md:flex items-center gap-2 bg-neutral-100 px-3 py-1.5 rounded-full border border-neutral-200/50 shrink-0">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
            <span>Gemini Engine Active</span>
          </div>
        </div>
      </header>

      {/* Main split-screen container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 lg:p-8 flex flex-col lg:grid lg:grid-cols-12 gap-6 h-[calc(100vh-80px)] overflow-hidden">
        
        {/* Error notification banner if scanner fails */}
        {errorText && (
          <div className="col-span-12 bg-red-50 border border-red-200 text-red-800 text-xs rounded-xl p-3.5 flex items-center justify-between shadow-2xs">
            <span className="font-medium">{errorText}</span>
            <button
              onClick={() => setErrorText(null)}
              className="font-bold underline hover:no-underline ml-4"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Left pane: Receipt file parser & custom lists items (Width: Col-5) */}
        <div className="lg:col-span-5 h-[400px] lg:h-full">
          <ReceiptPanel
            items={items}
            setItems={setItems}
            tax={tax}
            setTax={setTax}
            tip={tip}
            setTip={setTip}
            subtotal={items.reduce((s, i) => s + i.price, 0)}
            members={members}
            addMember={handleAddMember}
            onLoadSample={handleLoadSample}
            onParseReceipt={handleParseReceipt}
            isParsing={isParsing}
            currency={currency}
          />
        </div>

        {/* Right pane: Conversational Split and Ledger Dashboard (Width: Col-7) */}
        <div className="lg:col-span-7 flex flex-col md:grid md:grid-cols-2 gap-5 h-[650px] lg:h-full">
          {/* Conversational chatbot panel */}
          <div className="h-1/2 md:h-full">
            <ChatPanel
              messages={messages}
              onSendMessage={handleSendMessage}
              isProcessing={isProcessingChat}
              onClearChat={handleClearChat}
              members={members}
              itemsCount={items.length}
            />
          </div>

          {/* Ledger calculations real-time dashboard panel */}
          <div className="h-1/2 md:h-full">
            <SummaryPanel
              personBills={personBills}
              assignedSubtotal={assignedSubtotal}
              unassignedSubtotal={unassignedSubtotal}
              totalBill={totalBill}
              tax={tax}
              tip={tip}
              members={members}
              removeMember={handleRemoveMember}
              currency={currency}
            />
          </div>
        </div>

      </main>
    </div>
  );
}
