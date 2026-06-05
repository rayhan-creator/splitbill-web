export interface ReceiptItem {
  id: string;
  name: string;
  price: number;
  assignedTo: string[]; // List of names of people assigned to this item
}

export interface BillSummary {
  subtotal: number;
  tax: number;
  tip: number;
  total: number;
}

export interface PersonBill {
  name: string;
  subtotal: number;
  taxShare: number;
  tipShare: number;
  totalOwed: number;
  items: { itemId: string; name: string; sharePrice: number }[];
}

export interface ChatMessage {
  id: string;
  sender: "user" | "assistant" | "system";
  text: string;
  timestamp: string;
}

export interface Currency {
  code: string;       // e.g. IDR, USD, EUR
  symbol: string;     // e.g. Rp, $, €
  name: string;       // e.g. Indonesian Rupiah, US Dollar
  format: string;     // e.g. '%s%v' or '%s %v' or '%v %s'
}

