import React, { useState, useRef, useEffect } from "react";
import { ChatMessage, ReceiptItem } from "../types";
import { Sparkles, Send, RefreshCw, MessageSquare, Plus, Check } from "lucide-react";

interface ChatPanelProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => Promise<void>;
  isProcessing: boolean;
  onClearChat: () => void;
  members: string[];
  itemsCount: number;
}

const SUGGESTIONS = [
  "Dhruv had the double cheeseburger",
  "Sarah and Sue shared the truffle fries",
  "Dhruv and Sarah shared the Classic New York Cheesecake",
  "Everyone shared the Avocado Salad",
  "remove Sarah from truffle fries",
  "clear all assignments",
];

export default function ChatPanel({
  messages,
  onSendMessage,
  isProcessing,
  onClearChat,
  members,
  itemsCount,
}: ChatPanelProps) {
  const [inputText, setInputText] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isProcessing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isProcessing) return;
    onSendMessage(inputText.trim());
    setInputText("");
  };

  const handleSuggestionClick = (suggestionText: string) => {
    if (isProcessing) return;
    onSendMessage(suggestionText);
  };

  return (
    <div className="flex flex-col h-full bg-white border border-neutral-200 rounded-2xl shadow-xs overflow-hidden" id="chat-panel">
      {/* Panel Header */}
      <div className="p-5 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-gradient-to-tr from-indigo-600 to-violet-600 text-white rounded-lg shadow-sm">
            <Sparkles className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h2 className="text-base font-semibold font-display tracking-tight text-neutral-950">AI Split Assistant</h2>
            <p className="text-xs text-neutral-500">Assign costs with casual writing</p>
          </div>
        </div>

        {messages.length > 1 && (
          <button
            onClick={onClearChat}
            className="text-[11px] font-semibold text-neutral-500 hover:text-neutral-950 px-2.5 py-1 hover:bg-neutral-100 rounded-md transition-colors"
          >
            Clear History
          </button>
        )}
      </div>

      {/* Suggestion Chips */}
      {itemsCount > 0 && (
        <div className="px-5 pt-4">
          <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-2">
            Try writing things like:
          </p>
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pb-1">
            {SUGGESTIONS.map((s, idx) => (
              <button
                key={idx}
                onClick={() => handleSuggestionClick(s)}
                disabled={isProcessing}
                className="text-[11px] font-medium bg-neutral-50 hover:bg-neutral-100 active:bg-neutral-200 text-neutral-700 border border-neutral-200/60 rounded-md px-2.5 py-1 text-left transition-all hover:scale-[1.01] active:scale-[0.98] cursor-pointer disabled:opacity-40 disabled:pointer-events-none truncate max-w-xs"
              >
                "{s}"
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center text-neutral-400">
            <div className="p-4 bg-neutral-50 rounded-full mb-3 text-neutral-400 border border-neutral-100">
              <MessageSquare className="w-6 h-6" />
            </div>
            <p className="text-sm font-medium text-neutral-800">Your AI conversation starts here</p>
            <p className="text-xs text-neutral-400 max-w-sm mt-1 leading-relaxed">
              Once a receipt is loaded, type commands in plain English to split costs.
              The AI dynamically adds people to the ledger and updates assignments.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.sender === "user";
            const isSystem = msg.sender === "system";

            if (isSystem) {
              return (
                <div key={msg.id} className="flex justify-center my-1 select-none">
                  <span className="text-[10px] font-bold font-mono tracking-wider bg-neutral-100 text-neutral-600 px-2.5 py-0.5 rounded-full border border-neutral-200/30">
                    {msg.text}
                  </span>
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-[85%] ${
                  isUser ? "ml-auto flex-row-reverse" : "mr-auto"
                }`}
              >
                {/* Visual Avatar */}
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-semibold shrink-0 select-none ${
                    isUser
                      ? "bg-neutral-900 text-white"
                      : "bg-gradient-to-tr from-indigo-500 to-purple-500 text-white"
                  }`}
                >
                  {isUser ? "Me" : "AI"}
                </div>

                {/* Message Bubble */}
                <div className="space-y-1">
                  <div
                    className={`p-3.5 rounded-2xl text-sm leading-relaxed ${
                      isUser
                        ? "bg-neutral-900 text-white rounded-tr-none"
                        : "bg-neutral-50 text-neutral-800 rounded-tl-none border border-neutral-200/60"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  </div>
                  <div
                    className={`text-[9px] text-neutral-400 select-none ${
                      isUser ? "text-right" : "text-left"
                    }`}
                  >
                    {msg.timestamp}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {/* Processing Indicator */}
        {isProcessing && (
          <div className="flex gap-3 mr-auto max-w-[80%] items-end">
            <div className="w-7 h-7 rounded-lg bg-indigo-500 text-white flex items-center justify-center text-xs font-semibold shrink-0">
              AI
            </div>
            <div className="bg-neutral-50 px-4 py-3 border border-neutral-200/60 rounded-2xl rounded-tl-none flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-neutral-600 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></span>
              <span className="w-1.5 h-1.5 bg-neutral-600 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></span>
              <span className="w-1.5 h-1.5 bg-neutral-600 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input Form Footer */}
      <div className="p-4 border-t border-neutral-100 bg-white">
        <form onSubmit={handleSubmit} className="relative flex items-center">
          <input
            type="text"
            disabled={isProcessing || itemsCount === 0}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              itemsCount === 0
                ? "Upload or load a receipt first..."
                : "Ask AI: 'Dhruv took the burger'..."
            }
            className="w-full bg-neutral-50 border border-neutral-200 rounded-xl pl-4 pr-12 py-3 text-sm focus:ring-1 focus:ring-neutral-900 focus:outline-none focus:bg-white transition-all disabled:opacity-50"
            id="chat-input"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isProcessing || itemsCount === 0}
            className="absolute right-2 p-2 bg-neutral-900 text-white hover:bg-neutral-800 disabled:bg-neutral-200 disabled:text-neutral-400 rounded-lg transition-colors cursor-pointer"
            id="submit-chat-btn"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
