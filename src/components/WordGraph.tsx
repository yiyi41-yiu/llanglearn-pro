"use client";
import { useEffect, useRef, useState } from "react";
import { Share2, Loader2 } from "lucide-react";
import { fetchWordData } from "@/lib/dictionary-api";
import type { VocabWord } from "@/lib/store";

interface GraphNode {
  id: string; label: string; x: number; y: number; vx: number; vy: number;
  color: string; isCenter: boolean; data?: { phonetic: string; definition: string };
}

interface GraphEdge { source: string; target: string; type: "synonym" | "antonym"; }

export default function WordGraph({ word, onClose }: { word: VocabWord; onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cancelled = false;

    (async () => {
      setLoading(true);
      const apiData = await fetchWordData(word.word);

      // Build graph
      const nodes: GraphNode[] = [];
      const edges: GraphEdge[] = [];
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;

      // Center node
      nodes.push({
        id: word.word, label: word.word, x: centerX, y: centerY, vx: 0, vy: 0,
        color: "#BE9F89", isCenter: true,
        data: { phonetic: word.phonetic, definition: word.definition },
      });

      // Synonym nodes
      const synonyms = word.synonyms?.length ? word.synonyms : (apiData?.synonyms || []).slice(0, 8);
      synonyms.forEach((s, i) => {
        const angle = (i / Math.max(1, synonyms.length)) * Math.PI * 2;
        const r = 100 + Math.random() * 60;
        nodes.push({
          id: s, label: s, x: centerX + Math.cos(angle) * r, y: centerY + Math.sin(angle) * r,
          vx: 0, vy: 0, color: "#4caf8e", isCenter: false,
        });
        edges.push({ source: word.word, target: s, type: "synonym" });
      });

      // Antonym nodes
      const antonyms = word.antonyms?.length ? word.antonyms : (apiData?.antonyms || []).slice(0, 4);
      antonyms.forEach((a, i) => {
        const angle = (i / Math.max(1, antonyms.length)) * Math.PI * 2 + Math.PI;
        const r = 120 + Math.random() * 50;
        nodes.push({
          id: a, label: a, x: centerX + Math.cos(angle) * r, y: centerY + Math.sin(angle) * r,
          vx: 0, vy: 0, color: "#e0556a", isCenter: false,
        });
        edges.push({ source: word.word, target: a, type: "antonym" });
      });

      if (cancelled) return;
      setLoading(false);

      // Force-directed animation
      const animate = () => {
        if (cancelled) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Forces
        const centerForce = 0.005;
        const repulsion = 800;
        const springLength = 130;
        const springForce = 0.03;
        const damping = 0.85;

        for (const n of nodes) {
          if (n.isCenter) continue;
          // Toward center
          const dx = centerX - n.x;
          const dy = centerY - n.y;
          n.vx += dx * centerForce;
          n.vy += dy * centerForce;

          // Repulsion from other nodes
          for (const m of nodes) {
            if (m.id === n.id) continue;
            const rx = n.x - m.x;
            const ry = n.y - m.y;
            const dist = Math.max(1, Math.sqrt(rx * rx + ry * ry));
            n.vx += (rx / dist) * (repulsion / (dist * dist));
            n.vy += (ry / dist) * (repulsion / (dist * dist));
          }
        }

        // Spring force for edges
        for (const e of edges) {
          const s = nodes.find(n => n.id === e.source);
          const t = nodes.find(n => n.id === e.target);
          if (!s || !t) continue;
          const dx = t.x - s.x;
          const dy = t.y - s.y;
          const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
          const f = (dist - springLength) * springForce;
          s.vx += (dx / dist) * f * 0.5;
          s.vy += (dy / dist) * f * 0.5;
          t.vx -= (dx / dist) * f * 0.5;
          t.vy -= (dy / dist) * f * 0.5;
        }

        // Apply velocity
        for (const n of nodes) {
          if (n.isCenter) continue;
          n.vx *= damping;
          n.vy *= damping;
          n.x += n.vx;
          n.y += n.vy;
          // Boundary
          n.x = Math.max(40, Math.min(canvas.width - 40, n.x));
          n.y = Math.max(40, Math.min(canvas.height - 40, n.y));
        }

        // Draw edges
        for (const e of edges) {
          const s = nodes.find(n => n.id === e.source);
          const t = nodes.find(n => n.id === e.target);
          if (!s || !t) continue;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(t.x, t.y);
          ctx.strokeStyle = e.type === "synonym" ? "rgba(76,175,142,0.3)" : "rgba(224,85,106,0.3)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        // Draw nodes
        for (const n of nodes) {
          const r = n.isCenter ? 22 : 16;
          ctx.beginPath();
          ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
          ctx.fillStyle = n.isCenter ? "rgba(83,153,160,0.2)" : "rgba(0,0,0,0.3)";
          ctx.fill();
          ctx.strokeStyle = n.color;
          ctx.lineWidth = n.isCenter ? 2.5 : 1.5;
          ctx.stroke();

          // Label
          ctx.fillStyle = n.isCenter ? "#BE9F89" : "#e4e4e9";
          ctx.font = n.isCenter ? "bold 11px sans-serif" : "9px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(n.label, n.x, n.y + r + 14);
        }

        animRef.current = requestAnimationFrame(animate);
      };

      animate();
    })();

    // Click handler
    const handleClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      // Find closest node
      let closest: GraphNode | null = null;
      let minDist = 30;
      // We need access to nodes... store them in a ref? For now just re-fetch
    };
    canvas.addEventListener("click", handleClick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(animRef.current);
      canvas.removeEventListener("click", handleClick);
    };
  }, [word]);

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-in">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-hover)]/50">
        <div className="flex items-center gap-2">
          <Share2 size={16} className="text-[var(--accent-purple)]" />
          <h3 className="font-bold">🕸 词汇关系图谱: <span className="text-[var(--primary)]">{word.word}</span></h3>
        </div>
        <button onClick={onClose} className="text-xs px-3 py-1 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-hover)]">关闭</button>
      </div>
      <div className="relative">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-[var(--surface)]/80 z-10">
            <Loader2 size={24} className="animate-spin text-[var(--primary)]" />
            <span className="text-xs text-[var(--muted)] ml-2">构建词汇图谱...</span>
          </div>
        )}
        <canvas ref={canvasRef} width={500} height={400}
          className="w-full" style={{ background: "var(--background)" }} />
      </div>
      <div className="px-5 py-2 flex items-center gap-4 text-[10px] text-[var(--muted)] border-t border-[var(--border)]">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[var(--accent-green)]" /> 近义词</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[var(--accent-red)]" /> 反义词</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[var(--primary)]" /> 中心词</span>
      </div>
    </div>
  );
}
