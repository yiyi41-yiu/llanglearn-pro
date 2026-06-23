"use client";
import { useEffect, useState, useRef } from "react";
import { useStore } from "@/lib/store";
import { X } from "lucide-react";

export default function AchievementModal() {
  const { achievements, checkAchievements } = useStore();
  const [show, setShow] = useState(false);
  const [newAchievement, setNewAchievement] = useState<typeof achievements[0] | null>(null);
  const [animating, setAnimating] = useState(false);
  const prevRef = useRef(achievements.map(a => a.earned));

  useEffect(() => {
    checkAchievements();
  }, []);

  useEffect(() => {
    const prev = prevRef.current;
    const current = achievements.map(a => a.earned);
    for (let i = 0; i < current.length; i++) {
      if (current[i] && !prev[i]) {
        setNewAchievement(achievements[i]);
        setShow(true);
        setAnimating(false);
        setTimeout(() => setAnimating(true), 100);
        setTimeout(() => { setShow(false); setNewAchievement(null); }, 4000);
        break;
      }
    }
    prevRef.current = current;
  }, [achievements]);

  if (!show || !newAchievement) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center pointer-events-none">
      <div className={`pointer-events-auto transition-all duration-500 ${animating ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}>
        <div className="relative bg-[var(--surface)] border-2 rounded-2xl p-8 text-center shadow-2xl max-w-sm mx-4"
          style={{ borderColor: "var(--primary)", boxShadow: "0 0 60px rgba(83,153,160,0.3), 0 20px 60px rgba(0,0,0,0.5)" }}>
          {/* Particle effects */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} className="absolute w-1.5 h-1.5 rounded-full bg-[var(--primary)]"
                style={{
                  left: `${10 + Math.random() * 80}%`,
                  top: `${10 + Math.random() * 80}%`,
                  animation: `fadeInUp ${1 + Math.random()}s ease-out ${Math.random() * 0.5}s forwards`,
                  opacity: 0,
                }} />
            ))}
          </div>

          <button onClick={() => setShow(false)}
            className="absolute top-3 right-3 p-1 rounded-lg hover:bg-[var(--surface-hover)] text-[var(--muted)] transition-colors">
            <X size={16} />
          </button>

          <div className="text-5xl mb-4 animate-bounce">{newAchievement.icon}</div>
          <div className="text-xs font-semibold text-[var(--primary)] uppercase tracking-widest mb-2">成就解锁</div>
          <h2 className="text-xl font-extrabold mb-1">{newAchievement.name}</h2>
          <p className="text-sm text-[var(--muted)]">{newAchievement.desc}</p>

          <div className="mt-6 flex items-center justify-center gap-1">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="w-2 h-2 rounded-full bg-[var(--primary)]"
                style={{ animation: `fadeInUp 0.6s ease-out ${i * 0.15}s forwards`, opacity: 0 }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
