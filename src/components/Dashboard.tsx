import { useState, useEffect } from "react";
import { db, auth, logOut, handleFirestoreError, OperationType } from "../lib/firebase";
import { collection, query, where, onSnapshot, deleteDoc, doc } from "firebase/firestore";
import { Plus, Trash2, LogOut, FileAudio, Image as ImageIcon } from "lucide-react";
import { format } from "date-fns";

export function Dashboard({ onSelectAnalysis, onCreateNew, onOpenImageGen }: { onSelectAnalysis: (id: string) => void, onCreateNew: () => void, onOpenImageGen: () => void }) {
  const [analyses, setAnalyses] = useState<any[]>([]);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, "analyses"),
      where("userId", "==", auth.currentUser.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      // Sort by createdAt descending
      data.sort((a: any, b: any) => {
        const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return timeB - timeA;
      });
      setAnalyses(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "analyses");
    });

    return () => unsubscribe();
  }, []);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteConfirmId(id);
  };

  const confirmDelete = async () => {
    if (deleteConfirmId) {
      try {
        await deleteDoc(doc(db, "analyses", deleteConfirmId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `analyses/${deleteConfirmId}`);
      }
      setDeleteConfirmId(null);
    }
  };

  const cancelDelete = () => {
    setDeleteConfirmId(null);
  };

  return (
    <div className="min-h-screen bg-zinc-50 p-8">
      <div className="mx-auto max-w-5xl">
        {deleteConfirmId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
              <h3 className="mb-2 text-xl font-bold text-zinc-900">Удалить анализ</h3>
              <p className="mb-6 text-zinc-600">Вы уверены, что хотите удалить этот анализ? Это действие нельзя отменить.</p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={cancelDelete}
                  className="rounded-xl px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
                >
                  Отмена
                </button>
                <button
                  onClick={confirmDelete}
                  className="rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                >
                  Удалить
                </button>
              </div>
            </div>
          </div>
        )}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900">Анализы AJTBD</h1>
            <p className="text-zinc-500">Управляйте своими графами Actionable Jobs To Be Done</p>
          </div>
          <div className="flex gap-4">
            <button
              onClick={onOpenImageGen}
              className="flex items-center gap-2 rounded-xl bg-zinc-200 px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-300"
            >
              <ImageIcon className="h-4 w-4" />
              Сгенерировать изображение
            </button>
            <button
              onClick={onCreateNew}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Новый анализ
            </button>
            <button
              onClick={logOut}
              className="flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              <LogOut className="h-4 w-4" />
              Выйти
            </button>
          </div>
        </div>

        {analyses.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 bg-white py-24 text-center">
            <FileAudio className="mb-4 h-12 w-12 text-zinc-400" />
            <h3 className="text-lg font-medium text-zinc-900">Пока нет анализов</h3>
            <p className="mt-1 text-sm text-zinc-500">Начните с создания нового анализа из аудиозаписи.</p>
            <button
              onClick={onCreateNew}
              className="mt-6 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Создать анализ
            </button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {analyses.map((analysis) => (
              <div
                key={analysis.id}
                onClick={() => onSelectAnalysis(analysis.id)}
                className="group relative cursor-pointer rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm transition-all hover:shadow-md"
              >
                <div className="mb-4 flex items-start justify-between">
                  <h3 className="text-lg font-semibold text-zinc-900 line-clamp-2">
                    {analysis.title || "Анализ без названия"}
                  </h3>
                  <button
                    onClick={(e) => handleDelete(analysis.id, e)}
                    className="rounded-lg p-2 text-zinc-400 opacity-0 transition-opacity hover:bg-red-50 hover:text-red-600 group-hover:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="text-sm text-zinc-500">
                  {analysis.createdAt?.toDate ? format(analysis.createdAt.toDate(), "dd.MM.yyyy HH:mm") : "Только что"}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
