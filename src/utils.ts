import { ReceiptItem, PersonBill } from "./types";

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
