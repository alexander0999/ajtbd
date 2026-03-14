import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY,
  ...(process.env.GEMINI_BASE_URL ? { baseUrl: process.env.GEMINI_BASE_URL } : {})
});

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  app.post("/api/transcribe", async (req, res) => {
    try {
      const { base64Audio, mimeType } = req.body;
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: {
          parts: [
            { inlineData: { data: base64Audio, mimeType } },
            { text: "Пожалуйста, сделай точную транскрипцию этого аудио. Если аудио на другом языке, переведи транскрипцию на русский язык." }
          ]
        }
      });
      res.json({ text: response.text || "" });
    } catch (e: any) {
      console.error("Transcription Error:", e);
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/generate-graph", async (req, res) => {
    try {
      const { transcript } = req.body;
      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: `Проанализируй следующую транскрипцию и извлеки элементы фреймворка Actionable Jobs To Be Done (AJTBD) Ивана Замесина.
        
        Элементы:
        - Context (Контекст)
        - Trigger / Push (Триггер / Пуш / Недовольство)
        - Pull (Притяжение нового решения)
        - Anxiety (Тревога перед новым)
        - Habit (Привычка к старому)
        - Big Job (Большая работа)
        - Core Job (Основная работа)
        - Small Job (Малая работа)
        - Hire (Наем нового решения)
        - Fire (Увольнение старого решения)
        - Expected Outcome (Ожидаемый результат)

        КРИТИЧЕСКИ ВАЖНАЯ ИНСТРУКЦИЯ ПО РАБОТАМ (Jobs): 
        1. Выявляй как можно больше "Core Job" (Основная работа) и "Small Job" (Малая работа). Детализируй процесс: у пользователя всегда есть множество мелких и основных задач. Постарайся найти минимум 3-5 Core Jobs и 5-8 Small Jobs, разбивая большие задачи на конкретные шаги.
        2. Если какие-либо из этих работ НЕ упомянуты явно в разговоре, ты ОБЯЗАН их предположить (додумать) на основе контекста. 
        3. Для любого предположенного блока установи "inferred" в true. 
        4. В поле "inferenceReason" ОБЯЗАТЕЛЬНО уточняй, на основе каких именно слов сделано предположение. Формулируй строго в таком формате: "Человек в интервью сказал, что [цитата или суть сказанного], поэтому предполагается, что...".

        ВАЖНО: Все текстовые поля (label, description, inferenceReason) ДОЛЖНЫ БЫТЬ НА РУССКОМ ЯЗЫКЕ.

        Создай представление в виде графа с узлами (nodes) и ребрами (edges).
        Если транскрипция пуста, содержит только тишину или не содержит релевантной информации, верни пустой граф (пустые массивы nodes и edges).
        
        Транскрипция:
        ${transcript}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              nodes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    type: { type: Type.STRING, description: "One of: Context, Trigger, Pull, Anxiety, Habit, BigJob, CoreJob, SmallJob, Hire, Fire, ExpectedOutcome" },
                    label: { type: Type.STRING },
                    description: { type: Type.STRING },
                    inferred: { type: Type.BOOLEAN, description: "True if this node was not explicitly mentioned but inferred by AI" },
                    inferenceReason: { type: Type.STRING, description: "Explanation of why this node was inferred (if inferred is true)" }
                  },
                  required: ["id", "type", "label", "description"]
                }
              },
              edges: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    source: { type: Type.STRING, description: "ID of the source node" },
                    target: { type: Type.STRING, description: "ID of the target node" },
                    label: { type: Type.STRING }
                  },
                  required: ["id", "source", "target"]
                }
              }
            },
            required: ["nodes", "edges"]
          }
        }
      });
      
      const jsonStr = response.text?.trim() || "{}";
      res.json(JSON.parse(jsonStr));
    } catch (e: any) {
      console.error("Graph Generation Error:", e);
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/chat", async (req, res) => {
    try {
      const { transcript, graphData, message, history } = req.body;
      const systemInstruction = `Ты — эксперт по фреймворку AJTBD (Actionable Jobs To Be Done) Ивана Замесина.
      Ты помогаешь пользователю понять анализ AJTBD на основе предоставленной транскрипции и извлеченных данных графа.
      ОТВЕЧАЙ СТРОГО НА РУССКОМ ЯЗЫКЕ.
      
      Транскрипция:
      ${transcript}
      
      Данные графа:
      ${graphData}
      `;

      let conversation = history.map((h: any) => `${h.role}: ${h.text}`).join('\n\n');
      conversation += `\n\nuser: ${message}\n\nmodel:`;

      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: conversation,
        config: {
          systemInstruction,
        }
      });

      res.json({ text: response.text || "" });
    } catch (e: any) {
      console.error("Chat Error:", e);
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/generate-image", async (req, res) => {
    try {
      const { prompt, aspectRatio } = req.body;
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-image-preview',
        contents: { parts: [{ text: prompt }] },
        config: {
          imageConfig: {
            aspectRatio: aspectRatio as any,
            imageSize: "1K"
          }
        },
      });

      let imageUrl = "";
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          imageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }
      
      if (!imageUrl) throw new Error("No image generated");
      res.json({ imageUrl });
    } catch (e: any) {
      console.error("Image Generation Error:", e);
      res.status(500).json({ error: e.message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
