import { useState } from "react";
import { X, Image as ImageIcon, Loader2, Download } from "lucide-react";
import { generateImage } from "../lib/gemini";

const aspectRatios = [
  { label: "1:1", value: "1:1" },
  { label: "2:3", value: "2:3" },
  { label: "3:2", value: "3:2" },
  { label: "3:4", value: "3:4" },
  { label: "4:3", value: "4:3" },
  { label: "9:16", value: "9:16" },
  { label: "16:9", value: "16:9" },
  { label: "21:9", value: "21:9" },
];

export function ImageGenerator({ onClose }: { onClose: () => void }) {
  const [prompt, setPrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [isGenerating, setIsGenerating] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [error, setError] = useState("");

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    setError("");
    setImageUrl(null);

    try {
      const url = await generateImage(prompt, aspectRatio);
      setImageUrl(url);
    } catch (err) {
      console.error(err);
      setError("Не удалось сгенерировать изображение. Пожалуйста, попробуйте еще раз.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="flex w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl md:flex-row">
        
        {/* Left Panel: Controls */}
        <div className="flex w-full flex-col border-r border-zinc-200 bg-zinc-50 p-6 md:w-1/3">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-bold text-zinc-900 flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-indigo-600" />
              Генерация
            </h2>
            <button onClick={onClose} className="rounded-full p-2 text-zinc-500 hover:bg-zinc-200">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-6 flex-1">
            <div>
              <label className="mb-2 block text-sm font-medium text-zinc-700">Промпт</label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Опишите изображение, которое хотите сгенерировать..."
                className="w-full resize-none rounded-xl border border-zinc-300 bg-white p-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                rows={4}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-zinc-700">Соотношение сторон</label>
              <div className="grid grid-cols-4 gap-2">
                {aspectRatios.map((ar) => (
                  <button
                    key={ar.value}
                    onClick={() => setAspectRatio(ar.value)}
                    className={`rounded-lg border py-2 text-xs font-medium transition-colors ${
                      aspectRatio === ar.value
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                        : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"
                    }`}
                  >
                    {ar.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={handleGenerate}
            disabled={!prompt.trim() || isGenerating}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Генерация...
              </>
            ) : (
              <>
                <ImageIcon className="h-4 w-4" />
                Сгенерировать
              </>
            )}
          </button>
        </div>

        {/* Right Panel: Preview */}
        <div className="flex min-h-[400px] w-full items-center justify-center bg-zinc-100 p-8 md:w-2/3">
          {isGenerating ? (
            <div className="flex flex-col items-center text-zinc-500">
              <Loader2 className="mb-4 h-12 w-12 animate-spin text-indigo-600" />
              <p>Создаем ваш шедевр...</p>
            </div>
          ) : imageUrl ? (
            <div className="relative flex h-full w-full items-center justify-center">
              <img
                src={imageUrl}
                alt="Generated"
                className="max-h-full max-w-full rounded-lg object-contain shadow-lg"
              />
              <a
                href={imageUrl}
                download="generated-image.png"
                className="absolute bottom-4 right-4 flex items-center gap-2 rounded-xl bg-white/90 px-4 py-2 text-sm font-medium text-zinc-900 shadow-sm backdrop-blur hover:bg-white"
              >
                <Download className="h-4 w-4" />
                Скачать
              </a>
            </div>
          ) : error ? (
            <div className="text-center text-red-500">
              <p>{error}</p>
            </div>
          ) : (
            <div className="text-center text-zinc-400">
              <ImageIcon className="mx-auto mb-4 h-16 w-16 opacity-20" />
              <p>Сгенерированное изображение появится здесь</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
