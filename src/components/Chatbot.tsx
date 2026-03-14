import { useState, useRef, useEffect } from "react";
import { Send, Loader2, Bot, User } from "lucide-react";
import { chatWithGraph } from "../lib/gemini";
import Markdown from "react-markdown";

interface Message {
  role: "user" | "model";
  text: string;
}

export function Chatbot({ transcript, graphData }: { transcript: string, graphData: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", text: userMsg }]);
    setIsLoading(true);

    try {
      const response = await chatWithGraph(transcript, graphData, userMsg, messages);
      setMessages(prev => [...prev, { role: "model", text: response }]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [...prev, { role: "model", text: "Извините, произошла ошибка при обработке вашего запроса." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex h-full flex-col rounded-2xl border border-zinc-200 bg-white shadow-sm">
      <div className="border-b border-zinc-100 p-4">
        <h3 className="font-semibold text-zinc-900 flex items-center gap-2">
          <Bot className="h-5 w-5 text-indigo-600" />
          Ассистент AJTBD
        </h3>
        <p className="text-xs text-zinc-500">Задайте вопросы по этому анализу</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-sm text-zinc-500 mt-10">
            <p>Привет! Я могу помочь вам разобраться в извлеченных элементах AJTBD.</p>
            <p className="mt-2">Попробуйте спросить:</p>
            <ul className="mt-2 space-y-1 text-indigo-600">
              <li>"Какая здесь главная тревога (Anxiety)?"</li>
              <li>"Как мы можем усилить притяжение (Pull)?"</li>
            </ul>
          </div>
        )}
        
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${msg.role === "user" ? "bg-indigo-100" : "bg-zinc-100"}`}>
              {msg.role === "user" ? <User className="h-4 w-4 text-indigo-600" /> : <Bot className="h-4 w-4 text-zinc-600" />}
            </div>
            <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${msg.role === "user" ? "bg-indigo-600 text-white" : "bg-zinc-100 text-zinc-800"}`}>
              {msg.role === "user" ? (
                <p className="whitespace-pre-wrap">{msg.text}</p>
              ) : (
                <div className="markdown-body prose prose-sm prose-zinc max-w-none">
                  <Markdown>{msg.text}</Markdown>
                </div>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-100">
              <Bot className="h-4 w-4 text-zinc-600" />
            </div>
            <div className="flex items-center rounded-2xl bg-zinc-100 px-4 py-3 text-sm text-zinc-800">
              <Loader2 className="h-4 w-4 animate-spin text-zinc-500" />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="border-t border-zinc-100 p-4">
        <div className="relative flex items-center">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Задайте вопрос..."
            className="w-full resize-none rounded-xl border border-zinc-300 bg-zinc-50 py-3 pl-4 pr-12 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            rows={1}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="absolute right-2 flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
