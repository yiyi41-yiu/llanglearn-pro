"use client";
import { useState } from "react";
import { Lightbulb, ArrowRight, Check, X, Eye, ChevronRight } from "lucide-react";

// Discovery scenarios: pairs of sentences that reveal a grammar pattern
// Student looks at examples → guesses the rule → reveals the answer
interface DiscoveryScenario {
  id: string;
  title: string;
  concept: string;
  intro: string;
  pairs: Array<{ a: string; b: string; label: string }>;
  rule: string;
  hint: string;
}

const SCENARIOS: DiscoveryScenario[] = [
  {
    id: "present-perfect-vs-past",
    title: "现在完成时 vs 一般过去时",
    concept: "什么时候用 have done，什么时候用 did？",
    intro: "观察下面两组句子，它们的区别是什么？",
    pairs: [
      { a: "I <strong>have lost</strong> my keys. (现在找不到)", b: "I <strong>lost</strong> my keys yesterday.", label: "组 A：现在的结果" },
      { a: "She <strong>has lived</strong> here for 5 years. (现在还住)", b: "She <strong>lived</strong> here for 5 years. (现在不住了)", label: "组 B：持续 vs 结束" },
      { a: "I <strong>have seen</strong> that movie. (经验)", b: "I <strong>saw</strong> that movie last night.", label: "组 C：经验 vs 时间点" },
    ],
    rule: "现在完成时 (have done) 强调动作对<strong>现在</strong>的影响或结果（与现在有关）。一般过去时 (did) 只陈述<strong>过去</strong>发生的动作（与现在无关）。如果你能加一个过去时间点（yesterday, last week），就必须用过去时。",
    hint: "注意每组中哪个句子和「现在」有关系？",
  },
  {
    id: "a-an-the",
    title: "a/an 还是 the？",
    concept: "什么时候用 a/an，什么时候用 the？",
    intro: "观察下面的对话，找规律：",
    pairs: [
      { a: "I saw <strong>a</strong> dog. <strong>The</strong> dog was brown.", b: "第一次提到 → 用 a。再次提到 → 用 the。", label: "组 A：新信息 vs 已知" },
      { a: "Close <strong>the</strong> door! (双方都知道是哪个门)", b: "I need to buy <strong>a</strong> door. (还不知道是哪个)", label: "组 B：双方已知 vs 未知" },
      { a: "<strong>The</strong> sun rises. (独一无二)", b: "I saw <strong>a</strong> star. (众多星星中的一颗)", label: "组 C：唯一 vs 之一" },
    ],
    rule: "<strong>a/an</strong> = 听众不知道你指的是哪一个（新信息/泛指）。<strong>the</strong> = 听众知道你说的是哪一个（上文提过/双方已知/独一无二）。<strong>零冠词</strong> = 泛指复数或抽象概念（Dogs are loyal. / I love music.）",
    hint: "问自己：听我说话的人，知道我在指哪一个吗？",
  },
  {
    id: "past-continuous-vs-simple",
    title: "过去进行时 vs 一般过去时",
    concept: "was doing 还是 did？",
    intro: "同一个场景，两种说法，意思完全不同：",
    pairs: [
      { a: "When she arrived, I <strong>was cooking</strong>.", b: "她到的时候，我正在做饭（做饭在她到之前就开始了）", label: "场景：背景动作" },
      { a: "When she arrived, I <strong>cooked</strong> dinner.", b: "她到了之后，我才开始做饭（做饭在她到之后）", label: "场景：先后顺序" },
      { a: "I <strong>was reading</strong> when the phone rang.", b: "电话响的时候我正在看书（被中断的动作）", label: "场景：被打断" },
    ],
    rule: "过去进行时 (was doing) 描绘一个<strong>正在进行中的背景画面</strong>。一般过去时 (did) 陈述<strong>完成了的动作</strong>。两个经常搭配使用：一个设定背景（进行时），一个插入事件（过去时）。",
    hint: "哪个动作先开始？哪个动作打断了另一个？",
  },
  {
    id: "gerund-vs-infinitive",
    title: "to do 还是 doing？",
    concept: "为什么有的动词接 to do，有的接 doing？",
    intro: "比较下面两组句子：",
    pairs: [
      { a: "I <strong>stopped smoking</strong>. (戒了，不再抽)", b: "I <strong>stopped to smoke</strong>. (停下来，去抽烟)", label: "组 A：stop 的两种意思" },
      { a: "I <strong>remember locking</strong> the door. (记得锁过了)", b: "I <strong>remember to lock</strong> the door. (记得要去锁)", label: "组 B：remember 的两种意思" },
      { a: "I <strong>enjoy swimming</strong>. (游泳让我开心)", b: "I <strong>want to swim</strong>. (想去游泳)", label: "组 C：感受 vs 意愿" },
    ],
    rule: "核心规律：<strong>doing</strong> 指事情本身（已经发生的或正在做的）。<strong>to do</strong> 指未来的目标（还没做的）。感受类动词（enjoy/mind/finish）用 doing。意愿类动词（want/decide/hope）用 to do。介词后面永远用 doing。",
    hint: "这个动作是已经发生的（用 doing），还是想要发生的（用 to do）？",
  },
  {
    id: "if-conditional-types",
    title: "条件句三种类型",
    concept: "if 后面的时态到底怎么用？",
    intro: "同样是 if 开头，三种时态 = 三种可能性：",
    pairs: [
      { a: "If it <strong>rains</strong>, I <strong>will stay</strong> home.", b: "真的可能下雨（可能性 ~50%）", label: "类型 1：可能发生" },
      { a: "If I <strong>were</strong> rich, I <strong>would travel</strong>.", b: "我其实不富（与现在相反）", label: "类型 2：与现在相反" },
      { a: "If I <strong>had studied</strong>, I <strong>would have passed</strong>.", b: "我其实没学（与过去相反）", label: "类型 3：与过去相反" },
    ],
    rule: "记法：<strong>时态越往后推，可能性越小</strong>。现在时 = 有可能。过去时 = 没可能（假设）。过去完成时 = 完全没可能（遗憾）。永远不要在 if 从句中用 will 或 would！",
    hint: "这件事真的可能发生吗？还是只是想象/后悔？",
  },
  {
    id: "passive-voice",
    title: "什么时候用被动语态？",
    concept: "主动和被动有什么区别？",
    intro: "同一件事，两种说法：",
    pairs: [
      { a: "<strong>They built</strong> this house in 1990.", b: "谁建的？（关注建房子的人）", label: "主动：关注执行者" },
      { a: "This house <strong>was built</strong> in 1990.", b: "房子什么时候建的？（关注房子）", label: "被动：关注承受者" },
      { a: "English <strong>is spoken</strong> worldwide.", b: "全世界都说英语。（谁说不重要）", label: "被动：执行者不重要" },
    ],
    rule: "当你<strong>不在乎谁做的</strong>，或者<strong>不知道谁做的</strong>，或者想<strong>强调动作的承受者</strong>时，用被动语态。公式：be + 过去分词。不同时态改 be 动词的时态即可。",
    hint: "你想强调的是「谁做的」还是「什么事被做了」？",
  },
];

export default function GrammarDiscovery({ onClose }: { onClose: () => void }) {
  const [scenario, setScenario] = useState(SCENARIOS[0]);
  const [step, setStep] = useState<"observe" | "guess" | "reveal">("observe");
  const [userGuess, setUserGuess] = useState("");

  const startScenario = (s: DiscoveryScenario) => {
    setScenario(s);
    setStep("observe");
    setUserGuess("");
  };

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-hover)]/50">
        <div className="flex items-center gap-2">
          <Lightbulb size={18} className="text-[var(--primary)]" />
          <h3 className="font-bold">🔍 语法发现式学习</h3>
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
          <span>{SCENARIOS.indexOf(scenario) + 1}/{SCENARIOS.length}</span>
          <button onClick={onClose} className="px-3 py-1 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-hover)]">关闭</button>
        </div>
      </div>

      {/* Scenario selector */}
      <div className="px-5 py-3 border-b border-[var(--border)] flex gap-2 overflow-x-auto">
        {SCENARIOS.map(s => (
          <button
            key={s.id}
            onClick={() => startScenario(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${scenario.id === s.id ? "bg-[var(--primary)]/15 text-[var(--primary-light)] border border-[var(--primary)]/30" : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"}`}
          >{s.title}</button>
        ))}
      </div>

      {/* Content */}
      <div className="p-6 max-h-[500px] overflow-y-auto space-y-6">
        {/* Intro */}
        <div className="text-center">
          <p className="text-lg font-bold mb-1">{scenario.title}</p>
          <p className="text-sm text-[var(--muted)]">{scenario.concept}</p>
        </div>

        {/* Step 1: Observe pairs */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white ${step === "observe" ? "bg-[var(--primary)]" : "bg-[var(--accent-green)]"}`}>1</span>
            <span className="text-sm font-semibold">观察发现</span>
          </div>
          <p className="text-xs text-[var(--muted)] mb-4">{scenario.intro}</p>
          <div className="space-y-3">
            {scenario.pairs.map((pair, i) => (
              <div key={i} className="bg-[var(--surface-hover)] border border-[var(--border)] rounded-xl overflow-hidden">
                <div className="text-[10px] text-[var(--muted)] px-4 pt-3 font-semibold">{pair.label}</div>
                <div className="grid grid-cols-2 gap-0">
                  <div className="p-4 border-r border-[var(--border)]">
                    <p className="text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: pair.a }} />
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-[var(--muted)]" dangerouslySetInnerHTML={{ __html: pair.b }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Step 2: User guesses the rule */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white ${step === "guess" ? "bg-[var(--primary)]" : step === "reveal" ? "bg-[var(--accent-green)]" : "bg-[var(--border)]"}`}>2</span>
            <span className="text-sm font-semibold">自己总结</span>
          </div>
          {step === "observe" ? (
            <button
              onClick={() => setStep("guess")}
              className="w-full py-3 rounded-lg text-sm font-semibold text-white hover:opacity-90 flex items-center justify-center gap-2"
              style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}
            >
              <Eye size={15} /> 我观察完了，试试总结规律
            </button>
          ) : step === "guess" ? (
            <div className="space-y-3">
              <p className="text-xs text-[var(--muted)]">用你自己的话写下来，你觉得规律是什么？</p>
              {scenario.hint && (
                <p className="text-xs text-[var(--primary-light)]">💡 提示：{scenario.hint}</p>
              )}
              <textarea
                value={userGuess}
                onChange={e => setUserGuess(e.target.value)}
                placeholder="我觉得规律是..."
                className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl p-4 text-sm resize-y outline-none focus:border-[var(--primary)]"
                rows={3}
              />
              <button
                onClick={() => setStep("reveal")}
                className="w-full py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-90 flex items-center justify-center gap-2"
                style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}
              >
                查看正确答案 <ArrowRight size={14} />
              </button>
            </div>
          ) : null}
        </div>

        {/* Step 3: Reveal the rule */}
        {step === "reveal" && (
          <div className="animate-fade-in">
            <div className="flex items-center gap-2 mb-4">
              <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white bg-[var(--accent-green)]">3</span>
              <span className="text-sm font-semibold text-[var(--accent-green)]">正确答案</span>
            </div>
            <div className="bg-[var(--accent-green)]/5 border border-[var(--accent-green)]/20 rounded-xl p-5">
              <p className="text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: scenario.rule }} />
            </div>
            {userGuess.trim() && (
              <div className="mt-3 p-4 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)]">
                <p className="text-xs text-[var(--muted)] mb-1">你的答案：</p>
                <p className="text-sm">{userGuess}</p>
              </div>
            )}
            <div className="flex gap-3 mt-4">
              <button onClick={() => { const idx = SCENARIOS.indexOf(scenario); if (idx < SCENARIOS.length - 1) startScenario(SCENARIOS[idx + 1]); }}
                className="flex-1 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-90"
                style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
                下一课 <ChevronRight size={14} className="inline ml-1" />
              </button>
              <button onClick={() => { setStep("observe"); setUserGuess(""); }}
                className="px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)]">重做</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
