import { NextResponse } from "next/server";

const apiKey = process.env.GOOGLE_API_KEY;

/* ------------------------------------------------------------
   🔹 INTENT CLASSIFIER (Hybrid local + Gemini fallback)
------------------------------------------------------------ */
async function classifyQuery(message) {
  const msg = message.toLowerCase().trim();

  // --- Local rules first for reliability
  if (
    /(where.*shop|address|location|map|situated|find.*shop|owner|shopkeeper|contact|phone|number|email|open|timing|hours|manager)/.test(
      msg
    )
  ) {
    return "shop_info";
  }

  if (
    /(price|cost|buy|product|item|available|availability|stock|recommend|suggest|category|offer|discount|deal|cheap|expensive|popular|under|below|less than|budget|\bhave\b|\bany\b|anything|show|₹|\brs\.?\b|\d)/.test(
      msg
    )
  ) {
    return "product";
  }

  // Word boundaries: plain substrings matched "hi" inside "anything" and sent product questions here
  if (/\b(hi|hello|hey|thank|thanks|good morning|good evening|morning|evening|help|how are you)\b/.test(msg)) {
    return "general";
  }

  // --- Gemini fallback for uncertain queries
  const prompt = `
You are an intent classification module for a store assistant.
Return ONLY valid JSON like this:
{"intent":"shop_info"} OR {"intent":"product"} OR {"intent":"general"}

User message: "${message}"
`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await res.json();
    const raw = (geminiText(data) || "{}").replace(/^```(?:json)?\s*|\s*```$/g, "");
    const parsed = JSON.parse(raw);

    if (["shop_info", "product", "general"].includes(parsed.intent)) {
      return parsed.intent;
    }
  } catch (e) {
    console.warn("⚠️ Gemini intent parse failed:", e.message);
  }

  // Unclear questions in a shop chat are usually about its products
  return "product";
}

// Gemini may split an answer into several parts; join them (skipping any "thought" parts)
function geminiText(data) {
  const parts = data?.candidates?.[0]?.content?.parts || [];
  return parts.filter((p) => !p?.thought && typeof p?.text === "string").map((p) => p.text).join("").trim();
}

/* ------------------------------------------------------------
   🔹 HELPERS
------------------------------------------------------------ */

// These endpoints live on the Express backend, not this Next.js app
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || process.env.NEXT_PUBLIC_BASE_URL;

// Fetch shop info + owner details
async function fetchShopDetails(shopId) {
  const res = await fetch(
    `${BACKEND_URL}/api/customer/getShopOwnerInfo/${shopId}`
  );
  if (!res.ok) throw new Error("Failed to fetch shop details");
  return res.json();
}

// Fetch items from database
async function fetchShopProducts(shopId) {
  const res = await fetch(
    `${BACKEND_URL}/api/customer/getShopItem/${shopId}`
  );
  if (!res.ok) throw new Error("Failed to fetch shop products");
  const data = await res.json();
  return data.items || [];
}

/* ------------------------------------------------------------
   🔹 MAIN HANDLER
------------------------------------------------------------ */
export async function POST(req) {
  try {
    const { shopId, message, history } = await req.json();
    // Last few turns so follow-ups like "and the cheapest one?" make sense
    const convo = (Array.isArray(history) ? history : [])
      .slice(-6)
      .map((m) => `${m?.role === "user" ? "Customer" : "Assistant"}: ${String(m?.text || "").slice(0, 300)}`)
      .join("\n");

    if (!shopId || !message) {
      return NextResponse.json(
        { reply: "Missing shopId or message.", suggestions: null },
        { status: 400 }
      );
    }

    const intent = await classifyQuery(message);
    console.log("🧩 Intent:", intent);

    /* --------------------------------------------------------
       🏪 SHOP INFO INTENT
    -------------------------------------------------------- */
    if (intent === "shop_info") {
      const shopData = await fetchShopDetails(shopId);
      const shop = shopData.shop || {};
      const owner = shopData.owner || {};

      let reply = "";

      if (shop.name) reply += `🏪 Our shop name is **${shop.name}**.\n`;
      if (shop.address)
        reply += `We are located at **${shop.address}**.\n`;
      const lat = shop.Location?.latitude ?? shop.Location?.lat;
      const lng = shop.Location?.longitude ?? shop.Location?.long ?? shop.Location?.lng;
      if (lat != null && lng != null)
        reply += `🗺️ Find us here: [Google Maps](https://www.google.com/maps?q=${encodeURIComponent(
          `${lat},${lng}`
        )})\n`;
      if (shop.mobile_no) reply += `📞 Call us on **${shop.mobile_no}**.\n`;
      if (shop.contact) reply += `📇 Contact: **${shop.contact}**.\n`;
      if (owner?.name)
        reply += `👤 The shop is owned by **${owner.name}**.\n`;
      if (owner?.email)
        reply += `📧 You can reach us at **${owner.email}**.\n`;

      if (!reply)
        reply =
          "Sorry, I couldn’t retrieve the shop details right now.";

      return NextResponse.json({ reply, suggestions: null });
    }

    /* --------------------------------------------------------
       🛍️ PRODUCT INTENT
    -------------------------------------------------------- */
    if (intent === "product") {
      const products = await fetchShopProducts(shopId);
      if (!products || products.length === 0) {
        return NextResponse.json({
          reply: "I couldn’t find any products right now.",
          suggestions: null,
        });
      }

      const productList = products
        .slice(0, 15)
        .map(
          (p) =>
            `${p.name} (₹${p.price || "?"}) in category ${p.category || "Uncategorized"
            }`
        )
        .join(", ");

      const prompt = `
You are a helpful shop assistant.
Use ONLY the following available products to answer the customer's question or recommendation request.
If the customer asks for a specific product and it's not in the list, politely say it's not available.

Products: ${productList}
${convo ? `\nConversation so far:\n${convo}\n` : ""}
Customer: "${message}"
Keep the answer short (a few lines). Use **bold** for product names.
`;

      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
          }),
        }
      );

      const data = await geminiRes.json();
      const aiText =
        geminiText(data) ||
        "I'm sorry, I couldn't find that info.";

      // Show cards only for products the answer actually mentions
      const lower = aiText.toLowerCase();
      const mentioned = products.filter((p) => p?.name && lower.includes(String(p.name).toLowerCase())).slice(0, 4);

      return NextResponse.json({
        reply: aiText,
        suggestions: mentioned.length ? mentioned : null,
      });
    }

    /* --------------------------------------------------------
       💬 GENERAL INTENT
    -------------------------------------------------------- */
    let shopName = "";
    let productNames = "";
    try {
      const [info, products] = await Promise.all([
        fetchShopDetails(shopId).catch(() => null),
        fetchShopProducts(shopId).catch(() => []),
      ]);
      shopName = info?.shop?.name || "";
      productNames = (products || []).slice(0, 15).map((p) => p.name).join(", ");
    } catch {}
    const genPrompt = `
You are a friendly assistant for ${shopName ? `"${shopName}", ` : ""}a local shop in India on the Gathr app. Prices are in ₹.
Respond briefly and politely. Never invent products${productNames ? `; the shop sells: ${productNames}` : ""}.
${convo ? `Conversation so far:\n${convo}\n` : ""}User: "${message}"
`;

    const genRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: genPrompt }] }],
        }),
      }
    );

    const genData = await genRes.json();
    const generalText =
      geminiText(genData) ||
      "Hi there! How can I help you today?";

    return NextResponse.json({ reply: generalText, suggestions: null });
  } catch (err) {
    console.error("❌ Assistant Error:", err);
    return NextResponse.json(
      { reply: "Something went wrong.", suggestions: null, error: err.message },
      { status: 500 }
    );
  }
}
