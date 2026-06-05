import React, { useState } from "react";
import { PersonBill, Currency } from "../types";
import { getColorForPerson, formatCurrencyVal } from "../utils";
import { 
  Users, 
  DollarSign, 
  Copy, 
  Check, 
  HelpCircle, 
  AlertTriangle,
  Receipt,
  ChevronDown,
  ChevronUp
} from "lucide-react";

interface SummaryPanelProps {
  personBills: PersonBill[];
  assignedSubtotal: number;
  unassignedSubtotal: number;
  totalBill: number;
  tax: number;
  tip: number;
  members: string[];
  removeMember: (name: string) => void;
  currency: Currency;
}

export default function SummaryPanel({
  personBills,
  assignedSubtotal,
  unassignedSubtotal,
  totalBill,
  tax,
  tip,
  members,
  removeMember,
  currency,
}: SummaryPanelProps) {
  const [copied, setCopied] = useState(false);
  const [expandedPerson, setExpandedPerson] = useState<string | null>(null);

  const handleCopyLedger = () => {
    if (personBills.length === 0) return;

    let text = "🧾 Bill Splitting Summary 🧾\n\n";
    personBills.forEach((p) => {
      text += `• ${p.name}: ${formatCurrencyVal(p.totalOwed, currency)}\n`;
      text += `  (Subtotal: ${formatCurrencyVal(p.subtotal, currency)}, Tax share: ${formatCurrencyVal(p.taxShare, currency)}, Tip share: ${formatCurrencyVal(p.tipShare, currency)})\n`;
      if (p.items.length > 0) {
        text += `  Items: ${p.items.map(i => `${i.name} (${formatCurrencyVal(i.sharePrice, currency)})`).join(", ")}\n`;
      }
      text += "\n";
    });

    if (unassignedSubtotal > 0) {
      text += `⚠️ Unassigned remaining: ${formatCurrencyVal(unassignedSubtotal, currency)}\n`;
    }
    text += `💰 Overall Bill Total: ${formatCurrencyVal(totalBill, currency)}\n`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const activeMembersWithDues = personBills.filter(p => p.totalOwed > 0);

  return (
    <div className="flex flex-col bg-white border border-neutral-200 rounded-2xl shadow-xs overflow-hidden h-full" id="summary-panel">
      {/* Panel Header */}
      <div className="p-5 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-emerald-600 text-white rounded-lg">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold font-display tracking-tight text-neutral-950">Ledger summary</h2>
            <p className="text-xs text-neutral-500">Live bill calculation & proportional distribution</p>
          </div>
        </div>

        {activeMembersWithDues.length > 0 && (
          <button
            onClick={handleCopyLedger}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-neutral-700 bg-white border border-neutral-200 rounded-lg hover:bg-neutral-50 active:bg-neutral-100 transition-colors shadow-2xs cursor-pointer"
            id="copy-summary-btn"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 animate-scale" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy Summary
              </>
            )}
          </button>
        )}
      </div>

      {/* Ledger Board Content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {/* Ledger overview metrics row */}
        {members.length > 0 && (
          <div className="grid grid-cols-3 gap-2.5 bg-neutral-50 p-3 rounded-xl border border-neutral-200/50 text-center select-none">
            <div className="space-y-0.5">
              <span className="block text-[9px] font-bold text-neutral-400 uppercase tracking-wider">Total Bill</span>
              <span className="block text-sm font-semibold font-mono text-neutral-900">{formatCurrencyVal(totalBill, currency)}</span>
            </div>
            <div className="space-y-0.5 border-x border-neutral-200">
              <span className="block text-[9px] font-bold text-neutral-400 uppercase tracking-wider">Split Subtotal</span>
              <span className="block text-sm font-semibold font-mono text-emerald-700">{formatCurrencyVal(assignedSubtotal, currency)}</span>
            </div>
            <div className="space-y-0.5">
              <span className="block text-[9px] font-bold text-neutral-400 uppercase tracking-wider">Left Over</span>
              <span className={`block text-sm font-semibold font-mono ${unassignedSubtotal > 0 ? "text-amber-600 animate-pulse" : "text-neutral-500"}`}>
                {formatCurrencyVal(unassignedSubtotal, currency)}
              </span>
            </div>
          </div>
        )}

        {/* Warning banner about unassigned items */}
        {unassignedSubtotal > 0 && (
          <div className="flex gap-2.5 p-3 rounded-lg bg-amber-50 border border-amber-100 text-amber-800 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
            <div>
              <p className="font-semibold">Unassigned items left</p>
              <p className="text-[11px] text-amber-700 mt-0.5 leading-snug">
                Items totaling <strong>{formatCurrencyVal(unassignedSubtotal, currency)}</strong> are not assigned yet.
                These are excluded from the current proportional tax & tip split calculator.
              </p>
            </div>
          </div>
        )}

        {/* Members split cards list */}
        {members.length === 0 ? (
          <div className="h-44 border border-dashed border-neutral-200 bg-neutral-50/20 rounded-xl flex flex-col items-center justify-center p-4 text-center text-neutral-400">
            <p className="text-xs font-medium text-neutral-800">No active members yet</p>
            <p className="text-[11px] text-neutral-400 max-w-xs mt-1">
              Add members manually through splits, or just start chatting with the smart AI!
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {personBills.map((person) => {
              const isExpanded = expandedPerson === person.name;
              const hasDues = person.totalOwed > 0;
              const colors = getColorForPerson(person.name);

              return (
                <div 
                  key={person.name} 
                  className={`border rounded-xl transition-all ${
                    hasDues
                      ? "border-neutral-200 bg-white shadow-2xs hover:border-neutral-300"
                      : "border-neutral-200/50 bg-neutral-50/40 opacity-75"
                  }`}
                >
                  {/* Collapsible main header card */}
                  <div 
                    onClick={() => hasDues && setExpandedPerson(isExpanded ? null : person.name)}
                    className={`p-3.5 flex items-center justify-between cursor-pointer select-none`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`px-2.5 py-1 text-xs font-bold rounded-lg border ${colors.bg} ${colors.text} ${colors.border}`}>
                        {person.name}
                      </div>
                      
                      {/* Sub-item count hint */}
                      {hasDues && (
                        <span className="text-[10px] text-neutral-400">
                          {person.items.length} {person.items.length === 1 ? "item" : "items"}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className={`text-sm font-semibold font-mono ${hasDues ? "text-neutral-950" : "text-neutral-400"}`}>
                          {formatCurrencyVal(person.totalOwed, currency)}
                        </span>
                      </div>
                      {hasDues ? (
                        isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5 text-neutral-400" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
                        )
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeMember(person.name);
                          }}
                          className="text-[10px] text-neutral-400 hover:text-red-500 font-semibold hover:bg-neutral-100 px-1.5 py-0.5 rounded-md"
                          title="Remove teammate"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Collapsible itemized shares section */}
                  {isExpanded && hasDues && (
                    <div className="px-3.5 pb-3.5 pt-1.5 border-t border-neutral-100 bg-neutral-50/40 rounded-b-xl space-y-2.5">
                      {/* Individual Items ledger */}
                      <div className="space-y-1.5">
                        <div className="text-[9px] font-bold text-neutral-400 uppercase tracking-wider">
                          Line Item Splits
                        </div>
                        {person.items.map((i, idx) => (
                          <div key={idx} className="flex justify-between items-center text-xs">
                            <span className="text-neutral-700 truncate max-w-[180px]">{i.name}</span>
                            <span className="font-mono text-neutral-600 font-medium">
                              {formatCurrencyVal(i.sharePrice, currency)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Proportional Shares metrics */}
                      <div className="border-t border-dashed border-neutral-200/80 pt-2 grid grid-cols-3 gap-2 text-center text-[11px]">
                        <div>
                          <span className="block text-[8px] font-semibold text-neutral-400 uppercase">Subtotal</span>
                          <span className="font-mono text-neutral-700">{formatCurrencyVal(person.subtotal, currency)}</span>
                        </div>
                        <div>
                          <span className="block text-[8px] font-semibold text-neutral-400 uppercase">Tax Share</span>
                          <span className="font-mono text-neutral-700">{formatCurrencyVal(person.taxShare, currency)}</span>
                        </div>
                        <div>
                          <span className="block text-[8px] font-semibold text-neutral-400 uppercase">Tip Share</span>
                          <span className="font-mono text-neutral-700">{formatCurrencyVal(person.tipShare, currency)}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Manual Member Builder footer */}
      <div className="p-4 border-t border-neutral-100 bg-neutral-50/50">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const input = form.elements.namedItem("memberName") as HTMLInputElement;
            if (!input.value.trim()) return;
            removeMember(input.value.trim()); // to avoid duplicates
            members.push(input.value.trim());
            form.reset();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            name="memberName"
            placeholder="Add a person manually (e.g. Sue)"
            className="flex-1 bg-white border border-neutral-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-neutral-900 focus:outline-none"
          />
          <button
            type="submit"
            className="bg-neutral-950 text-white rounded-lg px-3.5 py-1.5 text-xs font-semibold hover:bg-neutral-800 transition-colors shrink-0"
          >
            Add Friend
          </button>
        </form>
      </div>
    </div>
  );
}
