"use client";

import { useMemo } from "react";
import {
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  AlertTriangle,
  ArrowRight,
  CircleDot,
  GitBranch,
  Lightbulb,
  Scale,
  SearchCheck,
  ShieldAlert
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ArgumentMapJson } from "@/lib/validation/schemas";
import { toReactFlowElements } from "@/lib/utils/argument-map";

const typeLabels: Record<ArgumentMapJson["nodes"][number]["type"], string> = {
  claim: "Claim",
  reason: "Reason",
  assumption: "Assumption",
  counterargument: "Counterargument",
  evidence_gap: "Evidence gap",
  fallacy: "Possible fallacy"
};

const typeClasses: Record<ArgumentMapJson["nodes"][number]["type"], string> = {
  claim: "border-cyan-300/35 bg-cyan-300/10 text-cyan-50",
  reason: "border-violet-300/35 bg-violet-300/10 text-violet-50",
  assumption: "border-amber-300/35 bg-amber-300/10 text-amber-50",
  counterargument: "border-rose-300/35 bg-rose-300/10 text-rose-50",
  evidence_gap: "border-emerald-300/35 bg-emerald-300/10 text-emerald-50",
  fallacy: "border-orange-300/35 bg-orange-300/10 text-orange-50"
};

const typeIcon = {
  claim: CircleDot,
  reason: GitBranch,
  assumption: Lightbulb,
  counterargument: Scale,
  evidence_gap: SearchCheck,
  fallacy: ShieldAlert
};

function ArgumentNode({ data }: NodeProps<Node<{ node: ArgumentMapJson["nodes"][number] }>>) {
  const node = data.node;
  const Icon = typeIcon[node.type] ?? AlertTriangle;

  return (
    <div className={`w-[310px] rounded-md border p-4 shadow-glow backdrop-blur ${typeClasses[node.type]}`}>
      <Handle
        type="target"
        position={Position.Top}
        className="!h-2.5 !w-2.5 !border-cyan-100/70 !bg-slate-950"
      />
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/15 bg-black/25">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <Badge className="border-white/15 bg-black/20 text-current">
            {typeLabels[node.type]}
          </Badge>
          <h3 className="mt-2 text-base font-semibold leading-snug">{node.label}</h3>
          <p className="mt-2 text-sm leading-5 opacity-85">{node.description}</p>
        </div>
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2.5 !w-2.5 !border-cyan-100/70 !bg-slate-950"
      />
    </div>
  );
}

function MobileArgumentMap({ map }: { map: ArgumentMapJson }) {
  const nodeById = new Map(map.nodes.map((node) => [node.id, node]));

  return (
    <div className="space-y-3 md:hidden">
      <div className="flex items-center gap-2 rounded-md border border-white/10 bg-white/[0.04] p-3 text-sm text-muted-foreground">
        <GitBranch className="h-4 w-4 shrink-0 text-cyan-200" />
        <span>Reasoning map shown as cards for easier phone reading.</span>
      </div>
      {map.nodes.map((node) => {
        const outgoing = map.edges.filter((edge) => edge.source === node.id);

        return (
          <article
            key={node.id}
            className={`rounded-md border p-4 ${typeClasses[node.type]}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge className="border-white/15 bg-black/20 text-current">
                  {typeLabels[node.type]}
                </Badge>
                <h3 className="mt-3 text-base font-semibold">{node.label}</h3>
              </div>
            </div>
            <p className="mt-3 text-sm leading-6 opacity-85">{node.description}</p>
            {outgoing.length > 0 && (
              <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
                {outgoing.map((edge) => {
                  const target = nodeById.get(edge.target);
                  return (
                    <div
                      key={edge.id}
                      className="flex items-center gap-2 text-xs opacity-80"
                    >
                      <span className="rounded-sm bg-black/20 px-2 py-1">
                        {edge.label}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                      <span>{target?.label ?? edge.target}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

export function ArgumentMap({ map }: { map: ArgumentMapJson }) {
  const { nodes, edges } = useMemo(() => toReactFlowElements(map), [map]);
  const nodeTypes = useMemo(() => ({ argument: ArgumentNode }), []);
  const desktopHeight =
    map.nodes.length <= 3 ? 540 : map.nodes.length <= 5 ? 620 : 720;

  return (
    <>
      <MobileArgumentMap map={map} />
      <div className="hidden overflow-hidden rounded-md border border-white/10 bg-black/35 md:block">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-white/[0.03] px-4 py-3">
          <div className="flex flex-wrap gap-2">
            {Object.entries(typeLabels).map(([type, label]) => (
              <Badge
                key={type}
                className={typeClasses[type as keyof typeof typeClasses]}
              >
                {label}
              </Badge>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Drag nodes to inspect relationships.
          </p>
        </div>
        <div style={{ height: desktopHeight }}>
        <ReactFlow
          nodes={nodes as Node[]}
          edges={edges as Edge[]}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.16 }}
          minZoom={0.45}
          maxZoom={1.35}
          nodesDraggable
          proOptions={{ hideAttribution: true }}
        >
          <Background color="rgba(148, 163, 184, 0.22)" gap={24} />
          <Controls position="top-left" />
        </ReactFlow>
        </div>
      </div>
    </>
  );
}
