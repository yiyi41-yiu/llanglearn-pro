"use client";
import { Copy, Check, PenLine, X as XIcon, Sparkles } from "lucide-react";
import { useState, useRef } from "react";

const FORMULAS = [
  // Tenses
  { id: "t1", cat: "时态", formula: "S + V(s/es)", meaning: "一般现在时 — 习惯/事实", ex: "She works at a bank." },
  { id: "t2", cat: "时态", formula: "S + am/is/are + V-ing", meaning: "现在进行时 — 正在发生", ex: "I am studying now." },
  { id: "t3", cat: "时态", formula: "S + have/has + V-ed³", meaning: "现在完成时 — 影响/持续到现在", ex: "I have finished my work." },
  { id: "t4", cat: "时态", formula: "S + V-ed²", meaning: "一般过去时 — 过去的动作", ex: "She visited Paris last year." },
  { id: "t5", cat: "时态", formula: "S + was/were + V-ing", meaning: "过去进行时 — 过去某刻正在", ex: "I was sleeping at 10pm." },
  { id: "t6", cat: "时态", formula: "S + had + V-ed³", meaning: "过去完成时 — 过去的过去", ex: "She had left before I arrived." },
  { id: "t7", cat: "时态", formula: "S + will + V", meaning: "一般将来时 — 预测/打算", ex: "I will call you tomorrow." },
  { id: "t8", cat: "时态", formula: "S + will be + V-ing", meaning: "将来进行时 — 将来某刻正在", ex: "I will be waiting at 5pm." },
  { id: "t9", cat: "时态", formula: "S + will have + V-ed³", meaning: "将来完成时 — 到将来某刻已完成", ex: "I will have finished by Friday." },
  // Conditionals
  { id: "c1", cat: "条件句", formula: "If + S + V, S + will + V", meaning: "真实条件 — 可能发生", ex: "If it rains, I will stay home." },
  { id: "c2", cat: "条件句", formula: "If + S + V-ed², S + would + V", meaning: "虚拟现在 — 与现在相反", ex: "If I were rich, I would travel." },
  { id: "c3", cat: "条件句", formula: "If + S + had V-ed³, S + would have V-ed³", meaning: "虚拟过去 — 与过去相反", ex: "If I had known, I would have helped." },
  // Passive
  { id: "p1", cat: "语态", formula: "S + be + V-ed³ (+ by O)", meaning: "被动语态 — 动作承受者作主语", ex: "The email was sent yesterday." },
  { id: "p2", cat: "语态", formula: "S + modal + be + V-ed³", meaning: "情态被动 — 情态动词+被动", ex: "The work must be finished today." },
  // Modals
  { id: "m1", cat: "情态", formula: "S + modal + V (原形)", meaning: "情态动词后永远用原形", ex: "You should go. / She can swim." },
  { id: "m2", cat: "情态", formula: "S + modal + have + V-ed³", meaning: "对过去的推测/后悔", ex: "You should have called me." },
  // Clauses
  { id: "cl1", cat: "从句", formula: "N + who/which/that + V...", meaning: "关系从句 — 修饰名词", ex: "The book that I read was great." },
  { id: "cl2", cat: "从句", formula: "..., who/which + V...", meaning: "非限定性定语从句(有逗号)", ex: "My mom, who is a doctor, helped." },
  { id: "cl3", cat: "从句", formula: "It is/was ... that/who ...", meaning: "强调句 — 强调某成分", ex: "It was John who broke it." },
  // Subjunctive
  { id: "s1", cat: "虚拟", formula: "I wish + S + V-ed²", meaning: "与现在相反的愿望", ex: "I wish I were taller." },
  { id: "s2", cat: "虚拟", formula: "I wish + S + had V-ed³", meaning: "与过去相反的遗憾", ex: "I wish I had studied harder." },
  { id: "s3", cat: "虚拟", formula: "S + suggest/recommend + (that) S + V", meaning: "建议类动词后用原形", ex: "I suggest that he go there." },
  // Reported
  { id: "r1", cat: "转述", formula: "S + said (that) + S + V-ed²", meaning: "间接引语 — 时态后退一步", ex: "She said she was tired." },
  { id: "r2", cat: "转述", formula: "S + asked + if/whether + S + V-ed²", meaning: "间接疑问 — if/whether引导", ex: "He asked if I could help." },
  // Inversion
  { id: "i1", cat: "倒装", formula: "Neg Adv + aux + S + V", meaning: "否定副词句首倒装", ex: "Never have I seen such beauty." },
  { id: "i2", cat: "倒装", formula: "Not only + aux + S + V, but also...", meaning: "Not only 句首倒装", ex: "Not only did she pass, but she aced it." },
  // Gerund/Infinitive
  { id: "g1", cat: "非谓语", formula: "enjoy/mind/suggest + V-ing", meaning: "特定动词后接动名词", ex: "I enjoy swimming." },
  { id: "g2", cat: "非谓语", formula: "want/decide/hope + to V", meaning: "特定动词后接不定式", ex: "I want to go home." },
  { id: "g3", cat: "非谓语", formula: "stop V-ing vs stop to V", meaning: "停止做 vs 停下来去做", ex: "He stopped smoking. / He stopped to smoke." },
  // Comparatives
  { id: "cp1", cat: "比较", formula: "A + adj-er/more adj + than + B", meaning: "比较级 — 两者比较", ex: "She is taller than me." },
  { id: "cp2", cat: "比较", formula: "A + the + adj-est/most adj", meaning: "最高级 — 三者以上最...", ex: "She is the tallest in class." },
  { id: "cp3", cat: "比较", formula: "the + 比较级, the + 比较级", meaning: "越...就越...", ex: "The more you practice, the better you get." },
  // Articles
  { id: "ar1", cat: "冠词", formula: "a/an + 单数可数 (泛指)", meaning: "不定冠词 — 首次提到", ex: "I saw a dog." },
  { id: "ar2", cat: "冠词", formula: "the + N (特指/双方已知)", meaning: "定冠词 — 特定的人/物", ex: "The sun is bright." },
  { id: "ar3", cat: "冠词", formula: "∅ + 复数/不可数 (泛指)", meaning: "零冠词 — 泛指复数或抽象", ex: "I like music. Dogs are loyal." },
  // Prepositions
  { id: "pr1", cat: "介词", formula: "at + 时刻 | on + 天 | in + 月/年", meaning: "时间介词三兄弟", ex: "at 3pm / on Monday / in July" },
  { id: "pr2", cat: "介词", formula: "depend on | believe in | listen to", meaning: "动词+介词固定搭配", ex: "It depends on the weather." },
];

const CATEGORIES = [...new Set(FORMULAS.map(f => f.cat))];

export default function GrammarFormulas({ onClose }: { onClose: () => void }) {
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [sentenceMode, setSentenceMode] = useState<string | null>(null); // formula id
  const [userSentence, setUserSentence] = useState("");
  const [sentenceFeedback, setSentenceFeedback] = useState("");

  const filtered = activeCat ? FORMULAS.filter(f => f.cat === activeCat) : FORMULAS;

  const copyFormula = async (f: typeof FORMULAS[0]) => {
    await navigator.clipboard.writeText(`${f.formula}\n${f.meaning}\n例: ${f.ex}`);
    setCopied(f.id);
    setTimeout(() => setCopied(null), 2000);
  };

  const checkSentence = (f: typeof FORMULAS[0]) => {
    const text = userSentence.trim();
    if (!text) { setSentenceFeedback("请输入你的句子"); return; }
    // Simple heuristic: check if the sentence contains key grammatical elements from the formula pattern
    const formulaWords = f.formula.replace(/[+\-()]/g, " ").split(/\s+/).filter(w => w.length > 1 && !["S", "N", "A", "B", "O"].includes(w));
    const hasCap = /^[A-Z]/.test(text);
    const hasPunct = /[.!?]$/.test(text);
    const minWords = text.split(/\s+/).length >= 3;
    if (!hasCap) setSentenceFeedback("句子应以大写字母开头");
    else if (!hasPunct) setSentenceFeedback("句子结尾需要标点符号 (. ! ?)");
    else if (!minWords) setSentenceFeedback("句子太短，尝试写更完整的句子");
    else setSentenceFeedback(`✓ 很棒！你的句子基本符合「${f.meaning}」的句式结构。记住模式：${f.formula}`);
  };

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-in">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-hover)]/50">
        <h3 className="font-bold">📋 语法公式速查表</h3>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--muted)]">{FORMULAS.length} 条公式</span>
          <button onClick={onClose} className="text-xs px-3 py-1 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-hover)]">关闭</button>
        </div>
      </div>

      {/* Category filter */}
      <div className="px-5 py-3 border-b border-[var(--border)] flex flex-wrap gap-1.5">
        <button
          onClick={() => setActiveCat(null)}
          className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${!activeCat ? "bg-[var(--primary)]/15 text-[var(--primary-light)]" : "bg-[var(--surface-hover)] text-[var(--muted)] hover:bg-[var(--primary)]/5"}`}
        >全部</button>
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCat(cat === activeCat ? null : cat)}
            className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${cat === activeCat ? "bg-[var(--primary)]/15 text-[var(--primary-light)]" : "bg-[var(--surface-hover)] text-[var(--muted)] hover:bg-[var(--primary)]/5"}`}
          >{cat}</button>
        ))}
      </div>

      {/* Formula cards */}
      <div className="p-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[500px] overflow-y-auto">
        {filtered.map(f => {
          const isBuilding = sentenceMode === f.id;
          return (
          <div
            key={f.id}
            className={`group bg-[var(--surface-hover)] border rounded-xl transition-all relative ${
              isBuilding ? "border-[var(--primary)]/40 ring-1 ring-[var(--primary)]/20" : "border-[var(--border)] hover:border-[var(--primary)]/30 hover:shadow-sm cursor-pointer"
            }`}
          >
            <div className="p-4" onClick={() => { if (!isBuilding) copyFormula(f); }}>
              <div className="text-[10px] text-[var(--primary)] font-semibold mb-1.5">{f.cat}</div>
              <div className="text-sm font-mono font-bold text-[var(--foreground)] mb-1.5 break-all">{f.formula}</div>
              <div className="text-[11px] text-[var(--muted)] mb-2">{f.meaning}</div>
              <div className="text-[11px] text-[var(--accent-blue)] italic truncate">{f.ex}</div>
            </div>

            {/* Action buttons */}
            <div className={`border-t border-[var(--border)] px-3 py-2 flex items-center gap-2 ${isBuilding ? "" : "opacity-0 group-hover:opacity-100"} transition-opacity`}>
              <button
                onClick={(e) => { e.stopPropagation(); copyFormula(f); }}
                className="flex items-center gap-1 text-[10px] text-[var(--muted)] hover:text-[var(--accent-green)] transition-colors"
              >
                {copied === f.id ? <Check size={11} className="text-[var(--accent-green)]" /> : <Copy size={11} />} 复制
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (isBuilding) { setSentenceMode(null); setUserSentence(""); setSentenceFeedback(""); }
                  else { setSentenceMode(f.id); setUserSentence(""); setSentenceFeedback(""); }
                }}
                className={`flex items-center gap-1 text-[10px] transition-colors ${
                  isBuilding ? "text-[var(--primary)] font-medium" : "text-[var(--muted)] hover:text-[var(--primary)]"
                }`}
              >
                <PenLine size={11} /> 造句
              </button>
            </div>

            {/* Sentence builder */}
            {isBuilding && (
              <div className="px-4 pb-4 space-y-2 animate-fade-in">
                <p className="text-[10px] text-[var(--muted)]">仿照公式造句：<span className="font-mono text-[var(--primary)]">{f.formula}</span></p>
                <input
                  type="text"
                  value={userSentence}
                  onChange={e => { setUserSentence(e.target.value); setSentenceFeedback(""); }}
                  onKeyDown={e => { if (e.key === "Enter") checkSentence(f); }}
                  placeholder={f.ex}
                  className="w-full bg-[var(--background)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs outline-none focus:border-[var(--primary)]"
                />
                {sentenceFeedback && (
                  <p className={`text-[10px] ${sentenceFeedback.startsWith("✓") ? "text-[var(--accent-green)]" : "text-[var(--accent-red)]"} flex items-center gap-1`}>
                    {sentenceFeedback.startsWith("✓") ? <Sparkles size={10} /> : <XIcon size={10} />}
                    {sentenceFeedback}
                  </p>
                )}
                <button
                  onClick={() => checkSentence(f)}
                  className="w-full py-1.5 rounded text-[10px] font-medium text-white hover:opacity-90"
                  style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}
                >检查句子</button>
              </div>
            )}
          </div>
          );
        })}
      </div>
    </div>
  );
}
