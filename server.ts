import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase limit to allow receipt image base64 uploads
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ limit: "15mb", extended: true }));

// Initialize Google GenAI
const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// API Routes

// Endpoint 1: Parse Receipt Image
app.post("/api/receipt/parse", async (req, res) => {
  try {
    const { base64Data, mimeType } = req.body;

    if (!base64Data) {
      return res.status(400).json({ error: "Missing receipt image data" });
    }

    if (!apiKey) {
      return res.status(500).json({
        error: "GEMINI_API_KEY is not configured inside server. Please configure it in Settings.",
      });
    }

    const imagePart = {
      inlineData: {
        mimeType: mimeType || "image/jpeg",
        data: base64Data,
      },
    };

    const promptString = `
      You are an expert receipt parsing AI. Analyze the uploaded receipt image carefully.
      Extract:
      1. An array of individual line items, each with a 'name' and 'price'. Clean up the item names so they are human-readable (e.g., "1 MARGARITA PIZZA" -> "Margarita Pizza").
      2. The 'subtotal' if clearly visible, or calculate the sum of items of original receipt.
      3. The 'tax' if specified on the receipt (if not found, set to 0).
      4. The 'tip' if specified on the receipt (if not found, set to 0).
      5. The active 'detectedCurrencyCode' of the receipt (e.g., "USD", "IDR", "EUR", "GBP", "JPY", "SGD", "AUD", "MYR", "INR") based on currency symbols, region, text, or location. Default to "USD" if unclear.

      Make sure standard discounts or subtractions are represented appropriately (either adjust item prices or ignore them if they're subtovals). Ensure price is a clean floating-point number.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: { parts: [imagePart, { text: promptString }] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              description: "Extracted line items from the receipt",
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: "Normalized item name" },
                  price: { type: Type.NUMBER, description: "Unit price or item cost" },
                },
                required: ["name", "price"],
              },
            },
            subtotal: { type: Type.NUMBER, description: "Receipt subtotal" },
            tax: { type: Type.NUMBER, description: "Total tax amount" },
            tip: { type: Type.NUMBER, description: "Total tip amount, if written" },
            detectedCurrencyCode: { type: Type.STRING, description: "The contextually detected currency code (e.g. IDR, USD)" },
          },
          required: ["items", "detectedCurrencyCode"],
        },
      },
    });

    const parsedData = JSON.parse(response.text || "{}");
    return res.json(parsedData);
  } catch (error: any) {
    console.error("Error parsing receipt:", error);
    return res.status(500).json({
      error: "Failed to parse receipt image: " + (error.message || error),
    });
  }
});

// Endpoint 2: Process Chat Command to update Assignments
app.post("/api/chat/command", async (req, res) => {
  try {
    const { message, items, members } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Missing message payload" });
    }

    if (!apiKey) {
      return res.status(500).json({
        error: "GEMINI_API_KEY is not configured inside server. Please configure it in Settings.",
      });
    }

    const systemInstruction = `
      You are a smart assistant for a Bill Splitting application.
      The user will provide:
      1. A command/instruction in natural language (e.g., "Sarah had the taco and nachos", "Dhruv and Mark shared the pizza").
      2. A list of current bill items (each item has an 'id', 'name', 'price', and 'assignedTo' array of strings showing current assignees).
      3. A list of current members (people involved in the bill splitting).

      Your goal is to parse the natural language command and decide how to update the assignments of items.
      Rules:
      1. Identify the person or people mentioned. If a person mentioned is NOT in the current members list, include them in the 'newMembers' output array (ensure correct casing, capitalization, and match exact casing if they are already in the database).
      2. Look for the item or items mentioned. Perform smart, flexible, case-insensitive match on the item names.
         - E.g. "nachos" matches "Spicy Beef Nachos [L]" or "Nachos Extra Cheese".
         - If user matches an ambiguous list, or multiple items could match, match the most reasonable one or multiple match.
         - If the user says "pizza", and there is "Margarita Pizza" and "Pepperoni Pizza", you can assign both if they say "shares pizzas" or have them share it.
      3. Update the assignments:
         - Action: If the command is to assign ("Sarah had...", "Sarah got...", "taco goes to Sarah"), ADD or SET Sarah in the 'assignedTo' list of that item.
         - Action: If the command says they "shared" it, e.g. "Sarah and Sue shared the pizza", then the 'assignedTo' array for Pizza should include exactly "Sarah" and "Sue" (overwriting or merging depending on standard expectation; standard shared command usually means they are the exclusive sharers of that item, but you can be intelligent).
         - Action: If the command is "everyone shared the nachos" or "nachos goes to everyone", assign the nachos to ALL current members AND any newly mentioned members too.
         - Action: If the command is to remove/unassign, e.g., "remove Sarah from Pizza" or "clear Pizza", clear Sarah or everyone from Pizza assignments.
         - Action: If the command says "clear all" or "reset all", make 'assignedTo' empty for ALL items.
      4. Always preserve the assignments of OTHER items that are not mentioned in this command.
      5. Formulate a friendly, concise summary message explaining what changes you made. E.g., "Got it! Added Sarah and Sue to the Pepperoni Pizza, and assigned Nachos to Dhruv." Or "Cleared all assignments." Keep it strictly concise, no fluff.
    `;

    const userPayload = {
      command: message,
      currentMembers: members || [],
      currentItems: items || [],
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: JSON.stringify(userPayload),
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            updatedItems: {
              type: Type.ARRAY,
              description: "The complete list of items, with their updated 'assignedTo' array based on the command.",
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING, description: "The original item id" },
                  assignedTo: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "The list of people assigned to this item",
                  },
                },
                required: ["id", "assignedTo"],
              },
            },
            newMembers: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Any new names/people detected in the user command that were not in the current members list",
            },
            assistantMessage: {
              type: Type.STRING,
              description: "A short, neat, friendly message summarizing the action taken",
            },
          },
          required: ["updatedItems", "newMembers", "assistantMessage"],
        },
      },
    });

    const parsedResult = JSON.parse(response.text || "{}");
    return res.json(parsedResult);
  } catch (error: any) {
    console.error("Error processing chat command:", error);
    return res.status(500).json({
      error: "Failed to process chat command: " + (error.message || error),
    });
  }
});

// Setup Vite Dev server or Production Static serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    // Vite middleware goes after API routes so Vite handles standard asset serving and SPA fallback
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
