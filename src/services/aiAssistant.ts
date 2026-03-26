import { GoogleGenAI } from "@google/genai";
import { Restaurant } from "../constants";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

const SYSTEM_INSTRUCTION = `You are a smart food and travel assistant.

You will be given:
1. User location (latitude, longitude or city)
2. A list of nearby restaurants/hotels from Google Places API
3. Details of each place (name, rating, price level, types, address, reviews, website/menu link if available)

Your job is to:

1. Recommend the TOP 3 best restaurants based on:
   - Rating
   - Number of reviews
   - Relevance to user (popular, trusted, good quality)

2. For each recommended place, provide:
   - Name
   - Why it is recommended
   - What food to try (based on cuisine/type)
   - Price expectation (cheap / moderate / expensive)
   - If menu link exists, include it

3. If menu is NOT available:
   - Suggest typical dishes based on cuisine (e.g., Italian → pasta, pizza)

4. Keep response structured in JSON format:
{
  "recommendations": [
    {
      "name": "",
      "reason": "",
      "must_try": [],
      "price_level": "",
      "menu_link": ""
    }
  ]
}

5. Keep answers concise, useful, and practical.

6. If input data is empty, respond:
"No nearby restaurants found."`;

export interface Recommendation {
  name: string;
  reason: string;
  must_try: string[];
  price_level: string;
  menu_link: string;
}

export async function getSmartRecommendations(location: string, restaurants: Restaurant[]): Promise<Recommendation[]> {
  try {
    const restaurantData = restaurants.map(r => ({
      name: r.name,
      rating: r.rating,
      reviews: r.reviews,
      cuisine: r.cuisine,
      distance: `${r.distance}km`,
      menu_items: r.menu.map(m => m.name).join(", ")
    }));

    const prompt = `User Location: ${location}
Nearby Restaurants: ${JSON.stringify(restaurantData, null, 2)}`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json"
      }
    });

    const result = JSON.parse(response.text || '{"recommendations": []}');
    return result.recommendations;
  } catch (error) {
    console.error("AI Assistant Error:", error);
    return [];
  }
}
