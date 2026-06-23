"use client";

const TENSES = [
  { name: "一般现在时", en: "Simple Present", example: "I work", usage: "习惯、事实、常态", timeline: "past-present-future", position: 50 },
  { name: "现在进行时", en: "Present Continuous", example: "I am working", usage: "此刻正在发生", timeline: "present", position: 52 },
  { name: "现在完成时", en: "Present Perfect", example: "I have worked", usage: "过去对现在的影响", timeline: "past→present", position: 48 },
  { name: "现在完成进行时", en: "Pres. Perfect Cont.", example: "I have been working", usage: "从过去持续到现在且仍在进行", timeline: "past→present→future", position: 50 },
  { name: "一般过去时", en: "Simple Past", example: "I worked", usage: "过去的动作/状态", timeline: "past", position: 20 },
  { name: "过去进行时", en: "Past Continuous", example: "I was working", usage: "过去某刻正在发生", timeline: "past", position: 22 },
  { name: "过去完成时", en: "Past Perfect", example: "I had worked", usage: "过去的过去", timeline: "past→past", position: 15 },
  { name: "过去完成进行时", en: "Past Perfect Cont.", example: "I had been working", usage: "到过去某刻为止持续进行", timeline: "past→past", position: 17 },
  { name: "一般将来时", en: "Simple Future", example: "I will work", usage: "将来的动作/预测", timeline: "future", position: 80 },
  { name: "将来进行时", en: "Future Continuous", example: "I will be working", usage: "将来某刻正在发生", timeline: "future", position: 82 },
  { name: "将来完成时", en: "Future Perfect", example: "I will have worked", usage: "到将来某刻已完成的动作", timeline: "now→future", position: 85 },
  { name: "过去将来时", en: "Future in the Past", example: "I would work", usage: "从过去看将来", timeline: "past→past-future", position: 30 },
];

export default function TenseTimeline({ onClose }: { onClose: () => void }) {
  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-in">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-hover)]/50">
        <h3 className="font-bold">⏱ 英语 12 种时态时间线</h3>
        <button onClick={onClose} className="text-xs px-3 py-1 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-colors">
          关闭
        </button>
      </div>

      <div className="p-6 overflow-x-auto">
        {/* Timeline axis */}
        <div className="relative mb-8" style={{ minWidth: 600 }}>
          {/* Axis labels */}
          <div className="flex justify-between text-xs text-[var(--muted)] mb-2 px-4">
            <span>← 过去</span>
            <span className="font-bold text-[var(--primary)]">现在</span>
            <span>将来 →</span>
          </div>

          {/* Axis line */}
          <div className="relative h-2 bg-[var(--border)] rounded-full mx-4">
            <div
              className="absolute top-0 h-full rounded-full"
              style={{
                left: "25%", width: "50%",
                background: "linear-gradient(90deg, var(--primary-light), var(--primary), var(--accent-blue))",
              }}
            />
            {/* Now marker */}
            <div className="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-[var(--primary)] ring-2 ring-[var(--surface)]" />
          </div>

          {/* Tense cards */}
          <div className="relative mt-6" style={{ minHeight: 420 }}>
            {TENSES.map((t, i) => {
              const leftPct = t.position;
              const isTop = i % 2 === 0;
              return (
                <div
                  key={t.en}
                  className="absolute"
                  style={{
                    left: `${leftPct}%`,
                    top: isTop ? 0 : 220,
                    transform: "translateX(-50%)",
                    width: 180,
                  }}
                >
                  {/* Connector line */}
                  <div
                    className={`absolute left-1/2 -translate-x-1/2 w-0.5 bg-[var(--border)] ${
                      isTop ? "top-full h-6" : "bottom-full h-6"
                    }`}
                  />
                  {/* Card */}
                  <div className={`bg-[var(--surface-hover)] border border-[var(--border)] rounded-xl p-3 text-center ${
                    isTop ? "" : ""
                  }`}>
                    <p className="text-[10px] text-[var(--primary)] font-semibold uppercase tracking-wider">{t.en}</p>
                    <p className="text-xs font-bold mt-0.5">{t.name}</p>
                    <p className="text-[10px] text-[var(--muted)] mt-1">{t.example}</p>
                    <p className="text-[10px] text-[var(--muted)]/70 mt-0.5 italic">{t.usage}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
