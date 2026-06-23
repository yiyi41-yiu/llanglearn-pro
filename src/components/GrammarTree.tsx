"use client";
import { useState, useMemo } from "react";
import { ChevronRight, GitBranch, Search, CheckCircle2 } from "lucide-react";

export interface TreeNode {
  id: string;
  label: string;
  level?: string;
  grammarId?: string;
  children?: TreeNode[];
}

const GRAMMAR_TREE: TreeNode = {
  id: "root",
  label: "英语语法",
  children: [
    {
      id: "morphology",
      label: "词法 (Morphology)",
      children: [
        { id: "m-be", label: "Be 动词", level: "A1", grammarId: "be-verb" },
        { id: "m-articles", label: "冠词", level: "A2", grammarId: "articles" },
        { id: "m-nouns", label: "名词（可数/不可数/单复数）", level: "A2", grammarId: "nouns" },
        {
          id: "m-verbs",
          label: "动词",
          children: [
            {
              id: "m-tenses",
              label: "时态",
              children: [
                { id: "m-tenses-overview", label: "时态总览", level: "A2", grammarId: "tenses" },
                { id: "m-tense-simple-present", label: "一般现在时", level: "A1" },
                { id: "m-tense-present-cont", label: "现在进行时", level: "A1" },
                { id: "m-tense-present-perf", label: "现在完成时", level: "A2" },
                { id: "m-tense-simple-past", label: "一般过去时", level: "A1" },
                { id: "m-tense-past-cont", label: "过去进行时", level: "A2" },
                { id: "m-tense-past-perf", label: "过去完成时", level: "B1" },
                { id: "m-tense-simple-future", label: "一般将来时", level: "A2" },
                { id: "m-tense-future-cont", label: "将来进行时", level: "B1" },
                { id: "m-tense-future-perf", label: "将来完成时", level: "B2" },
                { id: "m-tense-pres-perf-cont", label: "现在完成进行时", level: "B1" },
                { id: "m-tense-past-perf-cont", label: "过去完成进行时", level: "B2" },
              ],
            },
            { id: "m-passive", label: "被动语态", level: "B1", grammarId: "passive" },
            { id: "m-modals", label: "情态动词", level: "B1", grammarId: "modals" },
            { id: "m-gerund", label: "动名词与不定式", level: "B2", grammarId: "gerund" },
          ],
        },
        { id: "m-comparative", label: "比较级与最高级", level: "A2", grammarId: "comparative" },
        { id: "m-prep", label: "介词搭配", level: "B1", grammarId: "prepositions" },
        { id: "m-conj", label: "连词（并列/从属）", level: "B1", grammarId: "conjunctions" },
      ],
    },
    {
      id: "syntax",
      label: "句法 (Syntax)",
      children: [
        { id: "s-there-be", label: "There be 句型", level: "A1", grammarId: "there-be" },
        {
          id: "s-clauses",
          label: "从句",
          children: [
            { id: "s-relative", label: "关系从句", level: "B1", grammarId: "relative" },
            { id: "s-noun-clause", label: "名词性从句（that/what/whether）" },
            { id: "s-adverbial", label: "状语从句（时间/原因/让步）" },
          ],
        },
        { id: "s-conditionals", label: "条件句", level: "B2", grammarId: "conditionals" },
        { id: "s-inversion", label: "倒装句", level: "C1", grammarId: "inversion" },
        { id: "s-reported", label: "间接引语", level: "B1", grammarId: "reported" },
        { id: "s-subjunctive", label: "虚拟语气", level: "B2", grammarId: "subjunctive" },
        { id: "s-cleft", label: "强调句 / 分裂句", level: "C1", grammarId: "cleft" },
        { id: "s-agreement", label: "主谓一致" },
      ],
    },
    {
      id: "pragmatics",
      label: "语用与修辞 (Pragmatics)",
      children: [
        { id: "p-formal-informal", label: "正式与非正式语体" },
        { id: "p-cohesion", label: "衔接与连贯（连接词/指代）" },
        { id: "p-emphasis", label: "强调结构（cleft sentences）" },
      ],
    },
  ],
};

// Flat search over all tree nodes
function flattenTree(node: TreeNode, depth: number = 0): Array<{ node: TreeNode; depth: number; path: string }> {
  const result: Array<{ node: TreeNode; depth: number; path: string }> = [];
  const collect = (n: TreeNode, d: number, parentPath: string) => {
    const path = parentPath ? `${parentPath} > ${n.label}` : n.label;
    result.push({ node: n, depth: d, path });
    if (n.children) n.children.forEach(c => collect(c, d + 1, path));
  };
  collect(node, depth, "");
  return result;
}

function TreeLines({ depth, isLast }: { depth: number; isLast: boolean }) {
  return (
    <span className="inline-flex flex-shrink-0" style={{ width: depth * 24 }}>
      {Array.from({ length: depth }, (_, i) => (
        <span key={i} className="inline-block w-6 text-[var(--border)] text-center select-none text-xs">
          {i === depth - 1 ? (isLast ? "└" : "├") : "│"}
        </span>
      ))}
    </span>
  );
}

function getMasteryColor(score: number): string {
  if (score >= 80) return "bg-[var(--accent-green)]";
  if (score >= 40) return "bg-[var(--primary)]";
  if (score > 0) return "bg-[var(--accent-red)]";
  return "bg-[var(--border)]";
}

function TreeNodeRow({
  node,
  depth,
  isLast,
  onSelect,
  expandedIds,
  toggleExpand,
  mastery,
  highlightId,
}: {
  node: TreeNode;
  depth: number;
  isLast: boolean;
  onSelect: (grammarId: string) => void;
  expandedIds: Set<string>;
  toggleExpand: (id: string) => void;
  mastery: Record<string, number>;
  highlightId: string | null;
}) {
  const hasChildren = node.children && node.children.length > 0;
  const isExpanded = expandedIds.has(node.id);
  const isClickable = !!node.grammarId;
  const mScore = node.grammarId ? (mastery[node.grammarId] || 0) : 0;
  const dotColor = getMasteryColor(mScore);
  const isHighlighted = highlightId === node.id;

  return (
    <>
      <div
        className={`group flex items-center py-1.5 pr-3 rounded-lg transition-colors ${
          isHighlighted ? "bg-[var(--primary)]/10 ring-1 ring-[var(--primary)]/20" : ""
        } ${isClickable ? "cursor-pointer hover:bg-[var(--surface-hover)]" : ""}`}
        onClick={() => {
          if (node.grammarId) onSelect(node.grammarId);
          else if (hasChildren) toggleExpand(node.id);
        }}
      >
        <TreeLines depth={depth} isLast={isLast} />

        {hasChildren ? (
          <button
            onClick={(e) => { e.stopPropagation(); toggleExpand(node.id); }}
            className="w-5 h-5 flex items-center justify-center rounded hover:bg-[var(--primary)]/10 flex-shrink-0 mr-1 transition-colors"
          >
            <ChevronRight
              size={12}
              className={`text-[var(--muted)] transition-transform duration-200 ${isExpanded ? "rotate-90" : ""}`}
            />
          </button>
        ) : (
          <span className="w-5 flex items-center justify-center flex-shrink-0 mr-1">
            <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
          </span>
        )}

        <span
          className={`text-sm ${
            isClickable
              ? "text-[var(--foreground)] font-medium hover:text-[var(--primary)]"
              : hasChildren
              ? "font-semibold"
              : "text-[var(--muted)]"
          } transition-colors`}
        >
          {node.label}
        </span>

        {mScore >= 80 && (
          <CheckCircle2 size={12} className="ml-1.5 text-[var(--accent-green)] flex-shrink-0" />
        )}

        {node.level && (
          <span
            className={`ml-1.5 text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
              node.level === "C1" || node.level === "C2"
                ? "bg-[var(--accent-red)]/10 text-[var(--accent-red)]"
                : node.level === "B2" || node.level === "B1"
                ? "bg-[var(--primary)]/10 text-[var(--primary-light)]"
                : "bg-[var(--accent-green)]/10 text-[var(--accent-green)]"
            }`}
          >
            {node.level}
          </span>
        )}

        {node.grammarId && (
          <span className="ml-auto text-[10px] text-[var(--muted)] opacity-0 group-hover:opacity-100 transition-opacity">
            查看 →
          </span>
        )}
      </div>

      {hasChildren && isExpanded && node.children!.map((child, idx) => (
        <TreeNodeRow
          key={child.id}
          node={child}
          depth={depth + 1}
          isLast={idx === node.children!.length - 1}
          onSelect={onSelect}
          expandedIds={expandedIds}
          toggleExpand={toggleExpand}
          mastery={mastery}
          highlightId={highlightId}
        />
      ))}
    </>
  );
}

export default function GrammarTree({
  onSelectGrammar,
  onClose,
  mastery = {},
}: {
  onSelectGrammar: (grammarId: string) => void;
  onClose: () => void;
  mastery?: Record<string, number>;
}) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    new Set(["root", "morphology", "syntax", "m-verbs", "s-clauses"])
  );
  const [searchQuery, setSearchQuery] = useState("");

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Search: flatten tree and filter by query, auto-expand matching paths
  const flatNodes = useMemo(() => flattenTree(GRAMMAR_TREE), []);
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return flatNodes.filter(
      f => f.node.label.toLowerCase().includes(q) && f.depth > 0
    );
  }, [searchQuery, flatNodes]);

  // When search has results, expand all ancestor paths
  const searchExpandedIds = useMemo(() => {
    if (!searchQuery.trim()) return expandedIds;
    const ids = new Set(expandedIds);
    // For every match, ensure all ancestors are expanded
    for (const result of searchResults) {
      const parts = result.path.split(" > ");
      let current = GRAMMAR_TREE;
      for (let i = 0; i < parts.length - 1; i++) {
        if (current.children) {
          const child = current.children.find(c => c.label === parts[i + 1]);
          if (child) {
            ids.add(child.id);
            current = child;
          }
        }
      }
    }
    return ids;
  }, [searchQuery, searchResults, expandedIds]);

  const highlightedNodeId = searchQuery.trim() && searchResults.length > 0 ? searchResults[0].node.id : null;

  // Count totals
  const totalDetailNodes = flatNodes.filter(f => f.node.grammarId).length;
  const masteredCount = flatNodes.filter(f => f.node.grammarId && (mastery[f.node.grammarId!] || 0) >= 80).length;
  const learningCount = flatNodes.filter(f => f.node.grammarId && (mastery[f.node.grammarId!] || 0) > 0).length;

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-in">
      {/* Header */}
      <div className="px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-hover)]/50">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <GitBranch size={18} className="text-[var(--primary)]" />
            <h3 className="font-bold">英语语法体系树</h3>
          </div>
          <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
            <span className="flex items-center gap-1">
              <CheckCircle2 size={11} className="text-[var(--accent-green)]" /> 已掌握 {masteredCount}/{totalDetailNodes} · 学习中 {learningCount}
            </span>
            <button onClick={onClose} className="px-3 py-1 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-colors ml-2">
              关闭
            </button>
          </div>
        </div>

        {/* Search bar */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索语法点（如：被动、倒装、时态）..."
              className="w-full bg-[var(--background)] border border-[var(--border)] rounded-lg pl-9 pr-4 py-2 text-xs outline-none focus:border-[var(--primary)] transition-colors"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--foreground)] text-xs">
                ✕
              </button>
            )}
          </div>
          <button
            onClick={() => setExpandedIds(new Set(["root", "morphology", "syntax", "m-verbs", "s-clauses"]))}
            className="text-xs text-[var(--muted)] hover:text-[var(--foreground)] transition-colors whitespace-nowrap"
          >
            收起
          </button>
          <button
            onClick={() => {
              const all = new Set<string>();
              const collect = (n: TreeNode) => {
                if (n.children) { all.add(n.id); n.children.forEach(collect); }
              };
              collect(GRAMMAR_TREE);
              setExpandedIds(all);
            }}
            className="text-xs text-[var(--primary)] hover:underline transition-colors whitespace-nowrap"
          >
            展开
          </button>
        </div>

        {/* Search results count */}
        {searchQuery && (
          <p className="text-[10px] text-[var(--muted)] mt-2">
            找到 {searchResults.length} 个匹配 ·
            {searchResults.length === 0 && " 尝试其他关键词"}
          </p>
        )}
      </div>

      {/* Tree */}
      <div className="p-5 space-y-0.5 max-h-[480px] overflow-y-auto">
        <div className="flex items-center py-1.5 mb-2">
          <span className="w-5 flex items-center justify-center flex-shrink-0 mr-1">
            <GitBranch size={14} className="text-[var(--primary)]" />
          </span>
          <span className="text-sm font-extrabold">{GRAMMAR_TREE.label}</span>
        </div>

        {GRAMMAR_TREE.children!.map((child, idx) => (
          <TreeNodeRow
            key={child.id}
            node={child}
            depth={0}
            isLast={idx === GRAMMAR_TREE.children!.length - 1}
            onSelect={onSelectGrammar}
            expandedIds={searchExpandedIds}
            toggleExpand={toggleExpand}
            mastery={mastery}
            highlightId={highlightedNodeId}
          />
        ))}
      </div>

      {/* Legend */}
      <div className="px-5 py-3 border-t border-[var(--border)] bg-[var(--surface-hover)]/30 flex flex-wrap items-center gap-4 text-[10px] text-[var(--muted)]">
        <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[var(--border)]" /> 未学</span>
        <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-red)]" /> 入门</span>
        <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[var(--primary)]" /> 学习中</span>
        <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-green)]" /> 已掌握</span>
        <span className="ml-auto">点击蓝色节点查看详解 · 搜索快速定位</span>
      </div>
    </div>
  );
}
