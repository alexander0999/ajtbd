import { useState, useEffect } from "react";
import { auth, db, handleFirestoreError, OperationType } from "./lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { Auth } from "./components/Auth";
import { Dashboard } from "./components/Dashboard";
import { AudioUploader } from "./components/AudioUploader";
import { GraphView } from "./components/GraphView";
import { Chatbot } from "./components/Chatbot";
import { ImageGenerator } from "./components/ImageGenerator";
import { ArrowLeft, Loader2 } from "lucide-react";

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<"dashboard" | "upload" | "analysis">("dashboard");
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string | null>(null);
  const [analysisData, setAnalysisData] = useState<any>(null);
  const [showImageGen, setShowImageGen] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (currentView === "analysis" && selectedAnalysisId) {
      const fetchAnalysis = async () => {
        try {
          const docRef = doc(db, "analyses", selectedAnalysisId);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            const data = docSnap.data();
            try {
              data.graphData = JSON.parse(data.graphData);
            } catch (e) {
              console.error("Failed to parse graph data", e);
            }
            setAnalysisData(data);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `analyses/${selectedAnalysisId}`);
        }
      };
      fetchAnalysis();
    } else {
      setAnalysisData(null);
    }
  }, [currentView, selectedAnalysisId]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  return (
    <>
      {currentView === "dashboard" && (
        <Dashboard
          onSelectAnalysis={(id) => {
            setSelectedAnalysisId(id);
            setCurrentView("analysis");
          }}
          onCreateNew={() => setCurrentView("upload")}
          onOpenImageGen={() => setShowImageGen(true)}
        />
      )}

      {currentView === "upload" && (
        <AudioUploader
          onComplete={(id) => {
            setSelectedAnalysisId(id);
            setCurrentView("analysis");
          }}
          onCancel={() => setCurrentView("dashboard")}
        />
      )}

      {currentView === "analysis" && (
        <div className="flex h-screen flex-col bg-zinc-50">
          <header className="flex h-16 shrink-0 items-center justify-between border-b border-zinc-200 bg-white px-6">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setCurrentView("dashboard")}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <h1 className="text-lg font-semibold text-zinc-900">
                {analysisData?.title || "Загрузка анализа..."}
              </h1>
            </div>
          </header>

          <div className="flex flex-1 overflow-hidden">
            <div className="flex-1 p-6 flex flex-col min-h-0">
              {analysisData ? (
                <GraphView graphData={analysisData.graphData} />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                </div>
              )}
            </div>
            <div className="w-96 shrink-0 border-l border-zinc-200 bg-white p-6">
              {analysisData && (
                <Chatbot
                  transcript={analysisData.transcript}
                  graphData={JSON.stringify(analysisData.graphData)}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {showImageGen && <ImageGenerator onClose={() => setShowImageGen(false)} />}
    </>
  );
}
