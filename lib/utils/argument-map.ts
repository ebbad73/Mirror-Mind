import { MarkerType, type Edge, type Node } from "@xyflow/react";
import type { ArgumentMapJson } from "@/lib/validation/schemas";

const laneOrder: ArgumentMapJson["nodes"][number]["type"][] = [
  "claim",
  "reason",
  "assumption",
  "evidence_gap",
  "counterargument",
  "fallacy"
];

const typeRank = new Map(laneOrder.map((type, index) => [type, index]));

function labelKind(label: string) {
  const lower = label.toLowerCase();
  if (lower.includes("challenge") || lower.includes("counter")) return "challenge";
  if (lower.includes("context")) return "context";
  if (lower.includes("assume")) return "assumption";
  return "support";
}

function layoutNodes(map: ArgumentMapJson) {
  const incoming = new Map<string, string[]>();
  const outgoing = new Map<string, string[]>();
  for (const node of map.nodes) {
    incoming.set(node.id, []);
    outgoing.set(node.id, []);
  }
  for (const edge of map.edges) {
    incoming.get(edge.target)?.push(edge.source);
    outgoing.get(edge.source)?.push(edge.target);
  }

  const layerById = new Map<string, number>();
  const claimNodes = map.nodes.filter((node) => node.type === "claim");
  for (const claim of claimNodes) layerById.set(claim.id, 0);

  let changed = true;
  let guard = 0;
  while (changed && guard < map.nodes.length + map.edges.length + 4) {
    changed = false;
    guard += 1;
    for (const node of map.nodes) {
      if (layerById.has(node.id)) continue;
      const parents = incoming.get(node.id) ?? [];
      const knownParentLayers = parents
        .map((parent) => layerById.get(parent))
        .filter((layer): layer is number => typeof layer === "number");
      if (knownParentLayers.length > 0) {
        layerById.set(node.id, Math.max(...knownParentLayers) + 1);
        changed = true;
      }
    }
  }

  for (const node of map.nodes) {
    if (!layerById.has(node.id)) {
      layerById.set(node.id, Math.max(1, (typeRank.get(node.type) ?? 0) + 1));
    }
  }

  const layers = new Map<number, ArgumentMapJson["nodes"]>();
  for (const node of map.nodes) {
    const baseLayer = layerById.get(node.id) ?? 0;
    const layer =
      node.type === "counterargument" || node.type === "fallacy"
        ? Math.max(baseLayer, 3)
        : node.type === "assumption" || node.type === "evidence_gap"
          ? Math.max(baseLayer, 2)
          : baseLayer;
    const current = layers.get(layer) ?? [];
    current.push(node);
    layers.set(layer, current);
  }

  const orderedLayers = [...layers.entries()].sort(([a], [b]) => a - b);
  const nodePositions = new Map<string, { x: number; y: number }>();
  const layerGap = 210;
  const nodeGap = 360;
  const centerX = 560;
  const topY = 32;

  for (const [layer, layerNodes] of orderedLayers) {
    const sorted = [...layerNodes].sort((a, b) => {
      const rankDelta = (typeRank.get(a.type) ?? 0) - (typeRank.get(b.type) ?? 0);
      if (rankDelta !== 0) return rankDelta;
      return a.label.localeCompare(b.label);
    });
    const rowOffset = sorted.length > 4 ? 36 : 0;

    sorted.forEach((node, index) => {
      const x = centerX - ((sorted.length - 1) * nodeGap) / 2 + index * nodeGap;
      const y = topY + layer * layerGap + (index % 2) * rowOffset;
      nodePositions.set(node.id, { x, y });
    });
  }

  return nodePositions;
}

export function toReactFlowElements(map: ArgumentMapJson) {
  const nodePositions = layoutNodes(map);
  const nodes: Node[] = map.nodes.map((node) => {
    const position = nodePositions.get(node.id) ?? { x: 0, y: 0 };
    return {
      id: node.id,
      type: "argument",
      position,
      data: { node },
      draggable: true
    };
  });

  const edges: Edge[] = map.edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label,
    type: labelKind(edge.label) === "challenge" ? "bezier" : "smoothstep",
    animated: labelKind(edge.label) === "challenge",
    markerEnd: {
      type: MarkerType.ArrowClosed,
      color:
        labelKind(edge.label) === "challenge"
          ? "rgba(253, 164, 175, 0.86)"
          : labelKind(edge.label) === "context"
            ? "rgba(110, 231, 183, 0.86)"
            : "rgba(103, 232, 249, 0.82)"
    },
    style: {
      stroke:
        labelKind(edge.label) === "challenge"
          ? "rgba(253, 164, 175, 0.72)"
          : labelKind(edge.label) === "context"
            ? "rgba(110, 231, 183, 0.68)"
            : "rgba(103, 232, 249, 0.64)",
      strokeWidth: labelKind(edge.label) === "challenge" ? 2.4 : 2
    },
    labelShowBg: true,
    labelBgStyle: {
      fill: "rgba(2, 6, 23, 0.9)",
      stroke: "rgba(148, 163, 184, 0.25)"
    },
    labelStyle: {
      fill: "rgb(226, 232, 240)",
      fontSize: 11,
      fontWeight: 600
    }
  }));

  return { nodes, edges };
}
