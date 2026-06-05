import { ReceiptItem, PersonBill, Currency } from "./types";

export const SUPPORTED_CURRENCIES: Currency[] = [
  { code: "USD", symbol: "$", name: "US Dollar (USD)", format: "%s%v" },
  { code: "IDR", symbol: "Rp", name: "Indonesian Rupiah (IDR)", format: "%s %v" },
  { code: "EUR", symbol: "€", name: "Euro (EUR)", format: "%s%v" },
  { code: "GBP", symbol: "£", name: "British Pound (GBP)", format: "%s%v" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen (JPY)", format: "%s%v" },
  { code: "SGD", symbol: "S$", name: "Singapore Dollar (SGD)", format: "%s%v" },
  { code: "AUD", symbol: "A$", name: "Australian Dollar (AUD)", format: "%s%v" },
  { code: "MYR", symbol: "RM", name: "Malaysian Ringgit (MYR)", format: "%s %v" },
  { code: "INR", symbol: "₹", name: "Indian Rupee (INR)", format: "%s %v" },
];

export const EXCHANGE_RATES: { [key: string]: number } = {
  USD: 1.0,
  IDR: 16300.0, // Reasonable, realistic exchange rate
  EUR: 0.92,
  GBP: 0.78,
  JPY: 157.0,
  SGD: 1.35,
  AUD: 1.50,
  MYR: 4.70,
  INR: 83.50,
};

export function convertCurrency(value: number, fromCode: string, toCode: string): number {
  const rateFrom = EXCHANGE_RATES[fromCode] || 1.0;
  const rateTo = EXCHANGE_RATES[toCode] || 1.0;
  return (value / rateFrom) * rateTo;
}

export function formatCurrencyVal(value: number, currency: Currency): string {
  const isNoDecimalCurrency = ["JPY", "IDR"].includes(currency.code);
  const formattedVal = value.toLocaleString(undefined, {
    minimumFractionDigits: isNoDecimalCurrency ? 0 : 2,
    maximumFractionDigits: isNoDecimalCurrency ? 0 : 2,
  });
  
  if (currency.format === "%s %v") return `${currency.symbol} ${formattedVal}`;
  if (currency.format === "%v %s") return `${formattedVal} ${currency.symbol}`;
  return `${currency.symbol}${formattedVal}`;
}

// Generate a deterministic pastelle/vibrant color based on a name
export function getColorForPerson(name: string): { bg: string; text: string; border: string } {
  const hash = Array.from(name).reduce((acc, char) => acc + char.charCodeAt(0), 0);
  
  const colors = [
    { bg: "bg-indigo-50", text: "text-indigo-700", border: "border-indigo-200" },
    { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
    { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
    { bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-200" },
    { bg: "bg-sky-50", text: "text-sky-700", border: "border-sky-200" },
    { bg: "bg-violet-50", text: "text-violet-700", border: "border-violet-200" },
    { bg: "bg-teal-50", text: "text-teal-700", border: "border-teal-200" },
    { bg: "bg-fuchsia-50", text: "text-fuchsia-700", border: "border-fuchsia-200" },
    { bg: "bg-pink-50", text: "text-pink-700", border: "border-pink-200" },
    { bg: "bg-cyan-50", text: "text-cyan-700", border: "border-cyan-200" },
  ];

  return colors[hash % colors.length];
}

// Calculate splits proportionally
export function calculateSplits(
  items: ReceiptItem[],
  tax: number,
  tip: number,
  members: string[]
): {
  personBills: PersonBill[];
  assignedSubtotal: number;
  unassignedSubtotal: number;
  totalBill: number;
} {
  // Initialize map for calculations
  const billsMap = new Map<string, { subtotal: number; items: { itemId: string; name: string; sharePrice: number }[] }>();
  
  // Clean names to ensure they exist in map
  members.forEach(member => {
    billsMap.set(member, { subtotal: 0, items: [] });
  });

  let assignedSubtotal = 0;
  let unassignedSubtotal = 0;

  // Distribute items
  items.forEach(item => {
    const assignees = item.assignedTo || [];
    if (assignees.length === 0) {
      unassignedSubtotal += item.price;
    } else {
      assignedSubtotal += item.price;
      const sharePrice = item.price / assignees.length;
      
      assignees.forEach(name => {
        // Ensure name is in members map (in case it was added on-the-fly)
        if (!billsMap.has(name)) {
          billsMap.set(name, { subtotal: 0, items: [] });
        }
        
        const currentBill = billsMap.get(name)!;
        currentBill.subtotal += sharePrice;
        currentBill.items.push({
          itemId: item.id,
          name: item.name,
          sharePrice,
        });
      });
    }
  });

  // Collect all active bills
  const personBills: PersonBill[] = [];
  let totalAssignedSubtotal = 0;
  
  billsMap.forEach((data, name) => {
    totalAssignedSubtotal += data.subtotal;
  });

  // Distribute tax and tip proportionally
  billsMap.forEach((data, name) => {
    const proportion = totalAssignedSubtotal > 0 ? (data.subtotal / totalAssignedSubtotal) : 0;
    const taxShare = tax * proportion;
    const tipShare = tip * proportion;
    const totalOwed = data.subtotal + taxShare + tipShare;

    personBills.push({
      name,
      subtotal: data.subtotal,
      taxShare,
      tipShare,
      totalOwed,
      items: data.items,
    });
  });

  // Calculate overall actual total
  const totalBill = assignedSubtotal + unassignedSubtotal + tax + tip;

  return {
    personBills: personBills.sort((a, b) => b.totalOwed - a.totalOwed),
    assignedSubtotal,
    unassignedSubtotal,
    totalBill,
  };
}

// Sample receipt data
export const SAMPLE_RECEIPT = {
  items: [
    { id: "1", name: "Double Cheeseburger", price: 14.99, assignedTo: [] },
    { id: "2", name: "Truffle Fries with Aioli", price: 6.50, assignedTo: [] },
    { id: "3", name: "Chicken Avocado Salad", price: 12.00, assignedTo: [] },
    { id: "4", name: "Craft IPA Pint", price: 8.50, assignedTo: [] },
    { id: "5", name: "Diet Coke Regular", price: 2.50, assignedTo: [] },
    { id: "6", name: "Classic New York Cheesecake", price: 7.99, assignedTo: [] },
  ],
  subtotal: 52.48,
  tax: 4.20,
  tip: 10.00,
  members: ["Dhruv", "Sarah", "Sue"],
};
