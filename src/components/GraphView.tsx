import { useCallback, useMemo, useState } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Handle,
  Position,
  NodeProps,
  Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { AJTBDGraph, AJTBDNode } from '../lib/gemini';
import { Info } from 'lucide-react';

type CustomNodeType = Node<AJTBDNode, 'ajtbd'>;

const nodeColors: Record<string, string> = {
  Context: 'bg-blue-100 border-blue-300 text-blue-900',
  Trigger: 'bg-red-100 border-red-300 text-red-900',
  Pull: 'bg-green-100 border-green-300 text-green-900',
  Anxiety: 'bg-orange-100 border-orange-300 text-orange-900',
  Habit: 'bg-yellow-100 border-yellow-300 text-yellow-900',
  Job: 'bg-purple-100 border-purple-300 text-purple-900',
  BigJob: 'bg-purple-200 border-purple-400 text-purple-900',
  CoreJob: 'bg-fuchsia-100 border-fuchsia-300 text-fuchsia-900',
  SmallJob: 'bg-pink-100 border-pink-300 text-pink-900',
  Hire: 'bg-emerald-100 border-emerald-300 text-emerald-900',
  Fire: 'bg-rose-100 border-rose-300 text-rose-900',
  ExpectedOutcome: 'bg-indigo-100 border-indigo-300 text-indigo-900',
};

function CustomNode({ data }: NodeProps<CustomNodeType>) {
  const colorClass = nodeColors[data.type] || 'bg-gray-100 border-gray-300 text-gray-900';
  const [showTooltip, setShowTooltip] = useState(false);
  
  return (
    <div className={`px-4 py-3 shadow-md rounded-xl border-2 ${colorClass} min-w-[200px] max-w-[300px] relative`}>
      <Handle type="target" position={Position.Top} className="w-3 h-3" />
      <div className="flex flex-col">
        <div className="flex items-center justify-between mb-1">
          <div className="text-xs font-bold uppercase tracking-wider opacity-70">{data.type}</div>
          {data.inferred && (
            <div 
              className="relative flex items-center"
              onMouseEnter={() => setShowTooltip(true)}
              onMouseLeave={() => setShowTooltip(false)}
            >
              <Info className="w-5 h-5 text-blue-600 cursor-help drop-shadow-sm" />
              {showTooltip && (
                <div className="absolute bottom-full right-0 mb-2 w-72 p-3 bg-zinc-800 text-white text-xs rounded-lg shadow-xl z-50">
                  <div className="font-semibold mb-1 text-blue-300">Предположено ИИ</div>
                  <div className="leading-relaxed">{data.inferenceReason || "Этот узел был предположен на основе контекста."}</div>
                  <div className="absolute -bottom-1 right-2 w-3 h-3 bg-zinc-800 rotate-45"></div>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="font-semibold text-sm mb-2 leading-tight">{data.label}</div>
        <div className="text-xs opacity-80 leading-snug">{data.description}</div>
      </div>
      <Handle type="source" position={Position.Bottom} className="w-3 h-3" />
    </div>
  );
}

const nodeTypes = {
  ajtbd: CustomNode,
};

const typeOrder = [
  'Context',
  'Trigger',
  'BigJob',
  'CoreJob',
  'SmallJob',
  'Habit',
  'Pull',
  'Hire',
  'Anxiety',
  'Fire',
  'ExpectedOutcome'
];

export function GraphView({ graphData }: { graphData: AJTBDGraph }) {
  // Vertical layout algorithm based on specific order
  const initialNodes: CustomNodeType[] = useMemo(() => {
    const nodes = graphData.nodes || [];
    const typeCounts: Record<string, number> = {};

    return nodes.map((node) => {
      const typeIdx = typeOrder.indexOf(node.type);
      // If type is not in the list, put it at the bottom
      const yLevel = typeIdx !== -1 ? typeIdx : typeOrder.length;

      if (typeCounts[node.type] === undefined) {
        typeCounts[node.type] = 0;
      }
      const xIdx = typeCounts[node.type]++;

      return {
        id: node.id,
        type: 'ajtbd',
        // 350px horizontal spacing for nodes of the same type, 220px vertical spacing between types
        position: { x: xIdx * 350, y: yLevel * 220 },
        data: node,
      };
    });
  }, [graphData]);

  const initialEdges = useMemo(() => {
    const edges = graphData.edges || [];
    return edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      label: edge.label,
      animated: true,
      style: { stroke: '#94a3b8', strokeWidth: 2 },
    }));
  }, [graphData]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const onConnect = useCallback(
    (params: any) => setEdges((eds) => addEdge(params, eds)),
    [setEdges],
  );

  return (
    <div className="flex-1 w-full bg-zinc-50 rounded-2xl border border-zinc-200 overflow-hidden min-h-0">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="bottom-right"
      >
        <MiniMap 
          nodeStrokeColor={(n) => {
            if (n.type === 'ajtbd') return '#cbd5e1';
            return '#eee';
          }}
          nodeColor={(n) => {
            if (n.type === 'ajtbd') return '#f8fafc';
            return '#fff';
          }}
        />
        <Controls />
        <Background color="#e2e8f0" gap={16} />
      </ReactFlow>
    </div>
  );
}
