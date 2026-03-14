import { useState, useRef } from "react";
import { Mic, Square, UploadCloud, Loader2 } from "lucide-react";
import { transcribeAudio, generateAJTBDGraph } from "../lib/gemini";
import { db, auth, handleFirestoreError, OperationType } from "../lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

export function AudioUploader({ onComplete, onCancel }: { onComplete: (id: string) => void, onCancel: () => void }) {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [status, setStatus] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      setErrorMsg(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await processAudio(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error("Error accessing microphone:", error);
      setErrorMsg("Could not access microphone.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setErrorMsg(null);
      if (file.size > 20 * 1024 * 1024) {
        setErrorMsg("Файл слишком большой. Пожалуйста, загрузите аудиофайл размером менее 20 МБ.");
        return;
      }
      await processAudio(file);
    }
  };

  const processAudio = async (blob: Blob) => {
    setIsProcessing(true);
    try {
      setStatus("Конвертация аудио...");
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        try {
          const base64data = reader.result as string;
          const base64String = base64data.split(',')[1];
          let mimeType = blob.type;
          if (!mimeType) {
            // Try to guess from extension if it's a File
            if (blob instanceof File) {
              const ext = blob.name.split('.').pop()?.toLowerCase();
              if (ext === 'mp3') mimeType = 'audio/mp3';
              else if (ext === 'wav') mimeType = 'audio/wav';
              else if (ext === 'ogg') mimeType = 'audio/ogg';
              else if (ext === 'm4a') mimeType = 'audio/mp4';
              else mimeType = 'audio/webm';
            } else {
              mimeType = 'audio/webm';
            }
          }

          setStatus("Транскрибация аудио с помощью Gemini...");
          const transcript = await transcribeAudio(base64String, mimeType);

          if (!transcript || transcript.trim() === "") {
            throw new Error("Не удалось транскрибировать аудио. Файл может быть без звука, в неподдерживаемом формате или слишком коротким.");
          }

          setStatus("Анализ фреймворка AJTBD...");
          const graphData = await generateAJTBDGraph(transcript);

          setStatus("Сохранение анализа...");
          let title = transcript.split(' ').slice(0, 5).join(' ') + '...';
          if (title.length > 90) title = title.substring(0, 90) + '...';
          
          if (!auth.currentUser?.uid) {
            throw new Error("Пользователь не авторизован");
          }

          const graphDataString = JSON.stringify(graphData);
          console.log(`Transcript length: ${transcript.length} chars`);
          console.log(`GraphData length: ${graphDataString.length} chars`);

          try {
            const docRef = await addDoc(collection(db, "analyses"), {
              userId: auth.currentUser.uid,
              title: title,
              transcript: transcript,
              graphData: graphDataString,
              createdAt: serverTimestamp()
            });
            onComplete(docRef.id);
          } catch (error) {
            console.error("Firestore Save Error:", error);
            try {
              handleFirestoreError(error, OperationType.CREATE, "analyses");
            } catch (handledError) {
              setErrorMsg("Не удалось сохранить анализ в базу данных. " + (handledError instanceof Error ? handledError.message : String(handledError)));
              setIsProcessing(false);
            }
          }
        } catch (error) {
          console.error("Error processing audio inside reader:", error);
          setErrorMsg("Произошла ошибка во время обработки: " + (error instanceof Error ? error.message : String(error)));
          setIsProcessing(false);
        }
      };
    } catch (error) {
      console.error("Error processing audio:", error);
      setErrorMsg("Произошла ошибка во время обработки.");
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 p-4">
      <div className="w-full max-w-lg rounded-3xl bg-white p-8 shadow-xl">
        <h2 className="mb-6 text-2xl font-bold text-zinc-900 text-center">Новый анализ</h2>
        
        {errorMsg && (
          <div className="mb-6 rounded-xl bg-red-50 p-4 text-sm text-red-600 border border-red-200">
            {errorMsg}
          </div>
        )}

        {isProcessing ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-12 w-12 animate-spin text-indigo-600 mb-4" />
            <p className="text-lg font-medium text-zinc-700">{status}</p>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 bg-zinc-50 py-12">
              {isRecording ? (
                <button
                  onClick={stopRecording}
                  className="flex h-24 w-24 items-center justify-center rounded-full bg-red-100 text-red-600 shadow-inner hover:bg-red-200 transition-colors"
                >
                  <Square className="h-10 w-10 fill-current" />
                </button>
              ) : (
                <button
                  onClick={startRecording}
                  className="flex h-24 w-24 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 shadow-inner hover:bg-indigo-200 transition-colors"
                >
                  <Mic className="h-10 w-10" />
                </button>
              )}
              <p className="mt-4 text-sm font-medium text-zinc-600">
                {isRecording ? "Идет запись... Нажмите, чтобы остановить" : "Нажмите, чтобы начать запись"}
              </p>
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-zinc-200" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="bg-white px-2 text-zinc-500">Или загрузите аудиофайл</span>
              </div>
            </div>

            <div className="flex justify-center">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-300 bg-white px-6 py-3 text-sm font-medium text-zinc-700 hover:bg-zinc-50">
                <UploadCloud className="h-5 w-5" />
                <span>Выбрать файл</span>
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={handleFileUpload}
                />
              </label>
            </div>

            <div className="flex justify-center pt-4">
              <button
                onClick={onCancel}
                className="text-sm font-medium text-zinc-500 hover:text-zinc-800"
              >
                Отмена
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
