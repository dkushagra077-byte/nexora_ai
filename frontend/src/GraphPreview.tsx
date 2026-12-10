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
  return <ReactFlow nodes={nodes} edges={graph.document.edges} fitView fitViewOptions={{ padding: 0.22, maxZoom: 1.2 }}
    minZoom={0.15} onNodeClick={(_, node) => select(node.id)} onNodesChange={changes => move?.(changes, nodes)}
    onConnect={({ source, target }) => connect?.(source, target)} nodesDraggable={editable}
    nodesConnectable={editable} deleteKeyCode={null} proOptions={{ hideAttribution: true }}
    defaultEdgeOptions={{ style: { stroke: '#7772cb', strokeWidth: 1.5 } }}>
    <Background color="#353c61" gap={21} size={1} />
    <Controls showInteractive={false} />
    {editable && <MiniMap pannable zoomable nodeColor="#8176f7" />}
  </ReactFlow>;
}

