import { Background, Controls, MiniMap, ReactFlow, type Node, type NodeChange } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { Graph } from './services';

export type FlowNode = Node<{ label: string }>;
export function GraphPreview({ graph, select, editable = false, connect, move, selected }: {
  graph: Graph;
  select: (id: string) => void;
  editable?: boolean;
  connect?: (source: string, target: string) => void;
  move?: (changes: NodeChange<FlowNode>[], nodes: FlowNode[]) => void;
  selected?: string;
}) {
  const nodes: FlowNode[] = graph.document.nodes.map(node => ({
    id: node.id, position: { x: node.x, y: node.y }, data: { label: node.label },
    selected: node.id === selected,
  }));
  const edges = graph.document.edges.map(edge => ({
    ...edge,
    label: edge.label || undefined,
    labelStyle: { fill: 'var(--text)', fontSize: 11, fontWeight: 600 },
    labelBgStyle: { fill: 'var(--panel)', fillOpacity: 0.9 },
    labelBgPadding: [4, 2] as [number, number],
    className: selected && (edge.source === selected || edge.target === selected) ? 'concept-edge-active' : undefined,
  }));
  return <ReactFlow nodes={nodes} edges={edges} fitView fitViewOptions={{ padding: 0.22, maxZoom: 1.2 }}
    minZoom={0.15} onNodeClick={(_, node) => select(node.id)} onNodesChange={changes => move?.(changes, nodes)}
    onConnect={({ source, target }) => connect?.(source, target)} nodesDraggable={editable}
    nodesConnectable={editable} deleteKeyCode={null} proOptions={{ hideAttribution: true }}
    defaultEdgeOptions={{ style: { stroke: 'var(--graph-line)', strokeWidth: 1.5 } }}>
    <Background color="var(--graph-dot)" gap={21} size={1} />
    <Controls showInteractive={false} />
    {editable && <MiniMap pannable zoomable nodeColor="var(--art-light)" />}
  </ReactFlow>;
}
