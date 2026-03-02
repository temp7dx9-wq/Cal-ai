import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Analyze food from image (base64)
  app.post("/api/ai/analyze-food-image", async (req: Request, res: Response) => {
    try {
      const { image } = req.body;
      if (!image) return res.status(400).json({ error: "Image is required" });

      const response = await openai.chat.completions.create({
        model: "gpt-5.2",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: { url: `data:image/jpeg;base64,${image}` },
              },
              {
                type: "text",
                text: `Analyze this food image. Identify all visible food items and estimate the nutritional content for the entire plate/serving shown.
Return ONLY a valid JSON object with this exact structure (no markdown, no extra text):
{
  "foodName": "descriptive name of what you see",
  "servingSize": "estimated serving size (e.g., 1 plate, 200g, 1 cup)",
  "calories": <number>,
  "protein": <number in grams>,
  "carbs": <number in grams>,
  "fats": <number in grams>,
  "confidence": "high|medium|low",
  "items": [{"name": "item name", "calories": <number>}]
}
Use realistic Indian food portions if applicable. Be specific about what you see.`,
              },
            ],
          },
        ],
        max_completion_tokens: 600,
      });

      const text = response.choices[0]?.message?.content || "{}";
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      const data = JSON.parse(jsonMatch?.[0] || "{}");
      res.json(data);
    } catch (err) {
      console.error("Image analysis error:", err);
      res.status(500).json({ error: "Failed to analyze food image" });
    }
  });

  // Analyze food from text description
  app.post("/api/ai/analyze-food-text", async (req: Request, res: Response) => {
    try {
      const { query } = req.body;
      if (!query) return res.status(400).json({ error: "Query is required" });

      const response = await openai.chat.completions.create({
        model: "gpt-5.2",
        messages: [
          {
            role: "user",
            content: `Estimate the nutritional content for: "${query}"
Use standard Indian serving sizes where applicable.
Return ONLY a valid JSON object (no markdown, no extra text):
{
  "foodName": "${query}",
  "servingSize": "standard serving size",
  "calories": <number>,
  "protein": <number in grams>,
  "carbs": <number in grams>,
  "fats": <number in grams>,
  "confidence": "high|medium|low"
}`,
          },
        ],
        max_completion_tokens: 300,
      });

      const text = response.choices[0]?.message?.content || "{}";
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      const data = JSON.parse(jsonMatch?.[0] || "{}");
      res.json(data);
    } catch (err) {
      console.error("Text analysis error:", err);
      res.status(500).json({ error: "Failed to analyze food" });
    }
  });

  // Get AI daily nutrition suggestion
  app.post("/api/ai/daily-suggestion", async (req: Request, res: Response) => {
    try {
      const { consumed, targets, goal, remaining } = req.body;

      const response = await openai.chat.completions.create({
        model: "gpt-5.2",
        messages: [
          {
            role: "user",
            content: `You are a certified nutritionist. Analyze today's nutrition data and give personalized advice.

Today's data:
- Calories consumed: ${consumed.calories} / ${targets.calories} kcal
- Protein: ${consumed.protein}g / ${targets.protein}g
- Carbs: ${consumed.carbs}g / ${targets.carbs}g  
- Fats: ${consumed.fats}g / ${targets.fats}g
- Remaining calories: ${remaining} kcal
- User goal: ${goal}

Return ONLY a valid JSON object (no markdown):
{
  "nextMeal": "specific meal suggestion with food items for India",
  "avoid": "what to avoid for the rest of today",
  "tip": "one actionable nutrition tip",
  "motivation": "short motivating message under 15 words"
}`,
          },
        ],
        max_completion_tokens: 400,
      });

      const text = response.choices[0]?.message?.content || "{}";
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      const data = JSON.parse(jsonMatch?.[0] || "{}");
      res.json(data);
    } catch (err) {
      console.error("Suggestion error:", err);
      res.status(500).json({ error: "Failed to get suggestion" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
