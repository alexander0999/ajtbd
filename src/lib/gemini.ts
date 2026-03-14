export interface AJTBDNode extends Record<string, unknown> {
  id: string;
  type: string;
  label: string;
  description: string;
  inferred?: boolean;
  inferenceReason?: string;
}

export interface AJTBDEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface AJTBDGraph {
  nodes: AJTBDNode[];
  edges: AJTBDEdge[];
}

export async function transcribeAudio(base64Audio: string, mimeType: string): Promise<string> {
  const res = await fetch("/api/transcribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ base64Audio, mimeType })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Failed to transcribe audio");
  }
  const data = await res.json();
  return data.text;
}

export async function generateAJTBDGraph(transcript: string): Promise<AJTBDGraph> {
  const res = await fetch("/api/generate-graph", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transcript })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Failed to generate graph");
  }
  return await res.json();
}

export async function chatWithGraph(transcript: string, graphData: string, message: string, history: {role: string, text: string}[]): Promise<string> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transcript, graphData, message, history })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Failed to chat");
  }
  const data = await res.json();
  return data.text;
}

export async function generateImage(prompt: string, aspectRatio: string): Promise<string> {
  const res = await fetch("/api/generate-image", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, aspectRatio })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Failed to generate image");
  }
  const data = await res.json();
  return data.imageUrl;
}
