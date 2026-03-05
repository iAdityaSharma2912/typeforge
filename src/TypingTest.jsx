import { useState, useEffect, useRef, useCallback } from "react";

const TEXTS = {
  easy: [
    "The sun sets slowly over the calm blue sea. Birds fly home as the sky turns orange and pink. A gentle wind blows through the tall green trees.",
    "She baked fresh bread every morning for her family. The warm smell filled the whole house and made everyone smile. It was a simple but lovely daily routine.",
    "The small dog ran across the yard to greet its owner. It wagged its tail and jumped with joy. Few things match the love of a happy pet.",
  ],
  medium: [
    "Artificial intelligence is transforming how we interact with technology every day. Machine learning algorithms analyze vast amounts of data to recognize patterns and make predictions that were once impossible for computers.",
    "The Renaissance was a period of cultural and artistic rebirth in Europe that began in the 14th century. It marked the transition from the medieval period to modernity, fueled by renewed interest in classical antiquity.",
    "Climate change poses one of the greatest challenges of our generation. Rising global temperatures are causing more frequent extreme weather events, threatening ecosystems and communities around the world.",
  ],
  hard: [
    "Quantum entanglement, a phenomenon Einstein famously called 'spooky action at a distance,' occurs when two particles become correlated in such a way that the quantum state of one cannot be described independently of the other, regardless of the distance separating them.",
    "Neuroplasticity refers to the brain's remarkable ability to reorganize itself by forming new neural connections throughout life. This adaptability allows neurons in the brain to compensate for injury and adjust their activities in response to new situations or environmental changes.",
    "The Byzantine Empire's sophisticated bureaucratic infrastructure and its preservation of Greco-Roman legal and philosophical traditions profoundly influenced the development of medieval European civilization, particularly through its transmission of classical knowledge during a period of significant cultural transformation.",
  ],
};

const DIFFICULTY_CONFIG = {
  easy: { label: "Easy", time: 60, color: "#4ade80", bg: "rgba(74,222,128,0.08)" },
  medium: { label: "Medium", time: 45, color: "#fbbf24", bg: "rgba(251,191,36,0.08)" },
  hard: { label: "Hard", time: 30, color: "#f87171", bg: "rgba(248,113,113,0.08)" },
};

function getRandomText(difficulty) {
  const arr = TEXTS[difficulty];
  return arr[Math.floor(Math.random() * arr.length)];
}

function analyzeErrors(typed, target) {
  const issues = { accuracy: 0, speed: 0, consistency: 0, common: {} };
  let errors = 0;
  for (let i = 0; i < Math.min(typed.length, target.length); i++) {
    if (typed[i] !== target[i]) {
      errors++;
      const ch = target[i];
      issues.common[ch] = (issues.common[ch] || 0) + 1;
    }
  }
  issues.accuracy = typed.length > 0 ? Math.round(((typed.length - errors) / typed.length) * 100) : 0;
  return { errors, issues };
}

function getFeedback(wpm, accuracy, difficulty) {
  const tips = [];
  if (accuracy < 85) tips.push({ icon: "⚠", text: "Your accuracy needs work. Slow down and focus on hitting the right keys before building speed." });
  else if (accuracy < 95) tips.push({ icon: "◈", text: "Good accuracy! Aim for 98%+ by consciously correcting mistakes before moving on." });
  else tips.push({ icon: "✦", text: "Excellent accuracy! You have a strong foundation — now push your speed." });

  const benchmarks = { easy: [30, 50, 70], medium: [20, 40, 60], hard: [15, 30, 50] };
  const [slow, avg, fast] = benchmarks[difficulty];
  if (wpm < slow) tips.push({ icon: "⚡", text: "Your WPM is below average. Practice finger placement and avoid looking at the keyboard." });
  else if (wpm < avg) tips.push({ icon: "◈", text: "Decent speed! Try typing common words and letter combinations to build muscle memory." });
  else if (wpm < fast) tips.push({ icon: "✦", text: "Good pace! Focus on maintaining this speed without sacrificing accuracy." });
  else tips.push({ icon: "★", text: "Impressive speed! Challenge yourself with harder difficulty levels." });

  if (difficulty === "easy") tips.push({ icon: "⬆", text: "Consider leveling up to Medium difficulty to challenge your rhythm and vocabulary." });
  if (difficulty === "hard" && wpm > 50) tips.push({ icon: "★", text: "Top-tier performance on Hard mode. You're in the top tier of typists!" });

  return tips;
}

export default function TypingTest() {
  const [difficulty, setDifficulty] = useState("medium");
  const [phase, setPhase] = useState("select"); // select | test | result
  const [targetText, setTargetText] = useState("");
  const [typed, setTyped] = useState("");
  const [timeLeft, setTimeLeft] = useState(45);
  const [started, setStarted] = useState(false);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [history, setHistory] = useState([]);
  const inputRef = useRef(null);
  const timerRef = useRef(null);
  const startTimeRef = useRef(null);

  const cfg = DIFFICULTY_CONFIG[difficulty];

  const startTest = useCallback((diff = difficulty) => {
    const text = getRandomText(diff);
    setTargetText(text);
    setTyped("");
    setTimeLeft(DIFFICULTY_CONFIG[diff].time);
    setStarted(false);
    setWpm(0);
    setAccuracy(100);
    setPhase("test");
    setTimeout(() => inputRef.current?.focus(), 100);
  }, [difficulty]);

  const endTest = useCallback((finalTyped, startTime) => {
    clearInterval(timerRef.current);
    const elapsed = (Date.now() - startTime) / 60000;
    const words = finalTyped.trim().split(/\s+/).filter(Boolean).length;
    const wpmFinal = elapsed > 0 ? Math.round(words / elapsed) : 0;
    const { errors } = analyzeErrors(finalTyped, targetText);
    const accFinal = finalTyped.length > 0
      ? Math.round(((finalTyped.length - errors) / finalTyped.length) * 100)
      : 0;
    setWpm(wpmFinal);
    setAccuracy(accFinal);
    setHistory(h => [...h, { wpm: wpmFinal, accuracy: accFinal, difficulty, date: new Date() }].slice(-5));
    setPhase("result");
  }, [targetText, difficulty]);

  useEffect(() => {
    if (started) {
      startTimeRef.current = Date.now();
      timerRef.current = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) {
            endTest(typed, startTimeRef.current);
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [started]);

  const handleTyping = (e) => {
    const val = e.target.value;
    if (!started && val.length === 1) setStarted(true);
    setTyped(val);

    const { errors } = analyzeErrors(val, targetText);
    const acc = val.length > 0 ? Math.round(((val.length - errors) / val.length) * 100) : 100;
    setAccuracy(acc);

    const elapsed = startTimeRef.current ? (Date.now() - startTimeRef.current) / 60000 : 0;
    const words = val.trim().split(/\s+/).filter(Boolean).length;
    setWpm(elapsed > 0 ? Math.round(words / elapsed) : 0);

    if (val.length >= targetText.length) endTest(val, startTimeRef.current);
  };

  const renderText = () => {
    return targetText.split("").map((char, i) => {
      let cls = "char-pending";
      if (i < typed.length) cls = typed[i] === char ? "char-correct" : "char-wrong";
      if (i === typed.length) cls += " char-cursor";
      return <span key={i} className={cls}>{char}</span>;
    });
  };

  const feedback = phase === "result" ? getFeedback(wpm, accuracy, difficulty) : [];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;600;800&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        body {
          background: #080c10;
          font-family: 'Syne', sans-serif;
          color: #c9d4e0;
          min-height: 100vh;
        }

        .app {
          min-height: 100vh;
          background: #080c10;
          background-image:
            radial-gradient(ellipse 60% 40% at 50% 0%, rgba(56,189,248,0.06) 0%, transparent 70%),
            radial-gradient(ellipse 40% 30% at 80% 100%, rgba(168,85,247,0.05) 0%, transparent 60%);
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 40px 20px 60px;
        }

        .header {
          text-align: center;
          margin-bottom: 48px;
        }

        .logo {
          font-family: 'Space Mono', monospace;
          font-size: 11px;
          letter-spacing: 6px;
          text-transform: uppercase;
          color: rgba(56,189,248,0.5);
          margin-bottom: 12px;
        }

        h1 {
          font-family: 'Syne', sans-serif;
          font-size: clamp(36px, 6vw, 64px);
          font-weight: 800;
          color: #e8f4ff;
          letter-spacing: -2px;
          line-height: 1;
        }

        h1 span { color: #38bdf8; }

        .subtitle {
          font-family: 'Space Mono', monospace;
          font-size: 12px;
          color: rgba(201,212,224,0.4);
          margin-top: 10px;
          letter-spacing: 2px;
        }

        .card {
          width: 100%;
          max-width: 780px;
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 20px;
          padding: 40px;
          backdrop-filter: blur(10px);
          box-shadow: 0 40px 80px rgba(0,0,0,0.5);
        }

        /* DIFFICULTY SELECT */
        .diff-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
          margin-bottom: 40px;
        }

        .diff-btn {
          position: relative;
          padding: 28px 20px;
          border-radius: 14px;
          border: 1px solid rgba(255,255,255,0.08);
          background: rgba(255,255,255,0.03);
          cursor: pointer;
          transition: all 0.2s;
          text-align: center;
          overflow: hidden;
        }

        .diff-btn:hover { transform: translateY(-2px); border-color: rgba(255,255,255,0.15); }
        .diff-btn.active { border-color: var(--c); background: var(--bg); }
        .diff-btn.active::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, var(--c) 0%, transparent 60%);
          opacity: 0.06;
        }

        .diff-name {
          font-weight: 800;
          font-size: 22px;
          color: #e8f4ff;
          margin-bottom: 6px;
        }
        .diff-btn.active .diff-name { color: var(--c); }

        .diff-meta {
          font-family: 'Space Mono', monospace;
          font-size: 11px;
          color: rgba(201,212,224,0.4);
          letter-spacing: 1px;
        }

        .diff-dot {
          width: 8px; height: 8px;
          border-radius: 50%;
          background: var(--c);
          margin: 0 auto 12px;
          opacity: 0.4;
        }
        .diff-btn.active .diff-dot { opacity: 1; box-shadow: 0 0 12px var(--c); }

        .start-btn {
          width: 100%;
          padding: 18px;
          border-radius: 12px;
          border: none;
          background: linear-gradient(135deg, #38bdf8, #818cf8);
          color: #fff;
          font-family: 'Syne', sans-serif;
          font-size: 16px;
          font-weight: 800;
          letter-spacing: 2px;
          text-transform: uppercase;
          cursor: pointer;
          transition: all 0.2s;
          box-shadow: 0 8px 32px rgba(56,189,248,0.25);
        }
        .start-btn:hover { transform: translateY(-2px); box-shadow: 0 12px 40px rgba(56,189,248,0.35); }

        /* HISTORY */
        .history {
          margin-top: 32px;
          border-top: 1px solid rgba(255,255,255,0.06);
          padding-top: 24px;
        }
        .history-label {
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          letter-spacing: 3px;
          text-transform: uppercase;
          color: rgba(201,212,224,0.3);
          margin-bottom: 12px;
        }
        .history-list { display: flex; gap: 10px; flex-wrap: wrap; }
        .history-chip {
          padding: 6px 14px;
          border-radius: 99px;
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.07);
          font-family: 'Space Mono', monospace;
          font-size: 11px;
          color: rgba(201,212,224,0.5);
        }

        /* TEST PHASE */
        .test-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 32px;
        }

        .stat-pill {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 10px 20px;
          border-radius: 10px;
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.06);
          min-width: 90px;
        }
        .stat-val {
          font-family: 'Space Mono', monospace;
          font-size: 26px;
          font-weight: 700;
          color: #e8f4ff;
          line-height: 1;
        }
        .stat-lbl {
          font-family: 'Space Mono', monospace;
          font-size: 9px;
          letter-spacing: 2px;
          color: rgba(201,212,224,0.35);
          margin-top: 4px;
          text-transform: uppercase;
        }

        .timer-ring {
          position: relative;
          width: 72px; height: 72px;
        }
        .timer-ring svg { transform: rotate(-90deg); }
        .timer-ring .ring-val {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Space Mono', monospace;
          font-size: 18px;
          font-weight: 700;
          color: #e8f4ff;
        }

        .text-display {
          background: rgba(0,0,0,0.3);
          border: 1px solid rgba(255,255,255,0.06);
          border-radius: 14px;
          padding: 28px;
          font-family: 'Space Mono', monospace;
          font-size: 17px;
          line-height: 1.9;
          letter-spacing: 0.5px;
          margin-bottom: 20px;
          min-height: 130px;
          user-select: none;
        }

        .char-pending { color: rgba(201,212,224,0.35); }
        .char-correct { color: #e8f4ff; }
        .char-wrong { color: #f87171; background: rgba(248,113,113,0.15); border-radius: 2px; }
        .char-cursor { position: relative; }
        .char-cursor::before {
          content: '';
          position: absolute;
          left: 0; top: 2px; bottom: 2px;
          width: 2px;
          background: #38bdf8;
          border-radius: 2px;
          animation: blink 1s step-end infinite;
        }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }

        .type-input {
          width: 100%;
          padding: 16px 20px;
          border-radius: 12px;
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(56,189,248,0.3);
          color: #e8f4ff;
          font-family: 'Space Mono', monospace;
          font-size: 15px;
          outline: none;
          transition: border-color 0.2s;
          resize: none;
        }
        .type-input:focus { border-color: rgba(56,189,248,0.6); box-shadow: 0 0 0 3px rgba(56,189,248,0.08); }

        .progress-bar {
          height: 3px;
          background: rgba(255,255,255,0.06);
          border-radius: 99px;
          margin-top: 20px;
          overflow: hidden;
        }
        .progress-fill {
          height: 100%;
          border-radius: 99px;
          background: linear-gradient(90deg, #38bdf8, #818cf8);
          transition: width 0.3s;
        }

        /* RESULT PHASE */
        .result-scores {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          margin-bottom: 32px;
        }

        .score-card {
          padding: 28px;
          border-radius: 16px;
          border: 1px solid rgba(255,255,255,0.08);
          text-align: center;
          position: relative;
          overflow: hidden;
        }
        .score-card::after {
          content: '';
          position: absolute;
          inset: 0;
          background: radial-gradient(ellipse at top, var(--c) 0%, transparent 70%);
          opacity: 0.06;
        }
        .score-big {
          font-family: 'Space Mono', monospace;
          font-size: 54px;
          font-weight: 700;
          color: var(--c);
          line-height: 1;
          margin-bottom: 4px;
        }
        .score-unit {
          font-family: 'Space Mono', monospace;
          font-size: 12px;
          letter-spacing: 2px;
          color: rgba(201,212,224,0.4);
          text-transform: uppercase;
        }

        .feedback-section {
          margin-bottom: 32px;
        }
        .feedback-title {
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          letter-spacing: 4px;
          text-transform: uppercase;
          color: rgba(201,212,224,0.35);
          margin-bottom: 16px;
        }

        .tip-card {
          display: flex;
          align-items: flex-start;
          gap: 14px;
          padding: 16px 20px;
          border-radius: 10px;
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.06);
          margin-bottom: 10px;
        }
        .tip-icon {
          font-size: 16px;
          color: #38bdf8;
          margin-top: 1px;
          flex-shrink: 0;
        }
        .tip-text {
          font-size: 13px;
          line-height: 1.65;
          color: rgba(201,212,224,0.7);
        }

        .result-actions {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .btn-primary {
          padding: 16px;
          border-radius: 10px;
          border: none;
          background: linear-gradient(135deg, #38bdf8, #818cf8);
          color: #fff;
          font-family: 'Syne', sans-serif;
          font-size: 14px;
          font-weight: 800;
          letter-spacing: 1px;
          cursor: pointer;
          transition: all 0.2s;
        }
        .btn-primary:hover { opacity: 0.85; transform: translateY(-1px); }

        .btn-ghost {
          padding: 16px;
          border-radius: 10px;
          border: 1px solid rgba(255,255,255,0.1);
          background: transparent;
          color: rgba(201,212,224,0.6);
          font-family: 'Syne', sans-serif;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }
        .btn-ghost:hover { background: rgba(255,255,255,0.05); color: #e8f4ff; }

        .diff-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 12px;
          border-radius: 99px;
          border: 1px solid rgba(255,255,255,0.08);
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          letter-spacing: 2px;
          text-transform: uppercase;
          margin-bottom: 24px;
          color: var(--c);
          background: var(--bg);
        }

        .grade-bar {
          height: 6px;
          border-radius: 99px;
          background: rgba(255,255,255,0.06);
          overflow: hidden;
          margin-top: 10px;
        }
        .grade-fill {
          height: 100%;
          border-radius: 99px;
          background: var(--c);
          transition: width 1.2s cubic-bezier(0.16,1,0.3,1);
        }

        @media (max-width: 600px) {
          .card { padding: 24px; }
          .diff-grid { grid-template-columns: 1fr; }
          .result-scores { grid-template-columns: 1fr 1fr; }
          .result-actions { grid-template-columns: 1fr; }
          .test-header { flex-wrap: wrap; gap: 12px; }
        }
      `}</style>

      <div className="app">
        <div className="header">
          <div className="logo">// TypeForge</div>
          <h1>Master the <span>Keyboard</span></h1>
          <div className="subtitle">— measure · analyze · improve —</div>
        </div>

        <div className="card">

          {/* ── SELECT PHASE ── */}
          {phase === "select" && (
            <>
              <div className="diff-grid">
                {Object.entries(DIFFICULTY_CONFIG).map(([key, val]) => (
                  <button
                    key={key}
                    className={`diff-btn${difficulty === key ? " active" : ""}`}
                    style={{ "--c": val.color, "--bg": val.bg }}
                    onClick={() => setDifficulty(key)}
                  >
                    <div className="diff-dot" />
                    <div className="diff-name">{val.label}</div>
                    <div className="diff-meta">{val.time}s · {key === "easy" ? "short words" : key === "medium" ? "paragraphs" : "complex"}</div>
                  </button>
                ))}
              </div>
              <button className="start-btn" onClick={() => startTest(difficulty)}>
                Start Test →
              </button>

              {history.length > 0 && (
                <div className="history">
                  <div className="history-label">Recent Scores</div>
                  <div className="history-list">
                    {history.map((h, i) => (
                      <div key={i} className="history-chip">
                        {h.wpm} WPM · {h.accuracy}% · {h.difficulty}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ── TEST PHASE ── */}
          {phase === "test" && (() => {
            const totalTime = DIFFICULTY_CONFIG[difficulty].time;
            const pct = (timeLeft / totalTime);
            const r = 30;
            const circ = 2 * Math.PI * r;
            const strokeDash = circ * pct;
            const progress = typed.length / targetText.length;

            return (
              <>
                <div className="test-header">
                  <div className="stat-pill">
                    <div className="stat-val">{wpm}</div>
                    <div className="stat-lbl">WPM</div>
                  </div>

                  <div className="timer-ring">
                    <svg width="72" height="72" viewBox="0 0 72 72">
                      <circle cx="36" cy="36" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="4" />
                      <circle
                        cx="36" cy="36" r={r} fill="none"
                        stroke={timeLeft < 10 ? "#f87171" : "#38bdf8"}
                        strokeWidth="4"
                        strokeDasharray={`${strokeDash} ${circ}`}
                        strokeLinecap="round"
                        style={{ transition: "stroke-dasharray 1s linear" }}
                      />
                    </svg>
                    <div className="ring-val">{timeLeft}</div>
                  </div>

                  <div className="stat-pill">
                    <div className="stat-val" style={{ color: accuracy < 85 ? "#f87171" : accuracy < 95 ? "#fbbf24" : "#4ade80" }}>{accuracy}%</div>
                    <div className="stat-lbl">Accuracy</div>
                  </div>
                </div>

                <div className="text-display">{renderText()}</div>

                <textarea
                  ref={inputRef}
                  className="type-input"
                  rows={2}
                  value={typed}
                  onChange={handleTyping}
                  placeholder={started ? "" : "Start typing to begin the test…"}
                  spellCheck={false}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                />

                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${Math.min(progress * 100, 100)}%` }} />
                </div>
              </>
            );
          })()}

          {/* ── RESULT PHASE ── */}
          {phase === "result" && (
            <>
              <div
                className="diff-badge"
                style={{ "--c": cfg.color, "--bg": cfg.bg }}
              >
                <span>●</span> {cfg.label} Mode
              </div>

              <div className="result-scores">
                <div className="score-card" style={{ "--c": "#38bdf8" }}>
                  <div className="score-big">{wpm}</div>
                  <div className="score-unit">Words / Min</div>
                  <div className="grade-bar" style={{ "--c": "#38bdf8" }}>
                    <div className="grade-fill" style={{ width: `${Math.min(wpm / 100 * 100, 100)}%` }} />
                  </div>
                </div>
                <div className="score-card" style={{ "--c": accuracy >= 95 ? "#4ade80" : accuracy >= 85 ? "#fbbf24" : "#f87171" }}>
                  <div className="score-big">{accuracy}</div>
                  <div className="score-unit">% Accuracy</div>
                  <div className="grade-bar" style={{ "--c": accuracy >= 95 ? "#4ade80" : accuracy >= 85 ? "#fbbf24" : "#f87171" }}>
                    <div className="grade-fill" style={{ width: `${accuracy}%` }} />
                  </div>
                </div>
              </div>

              <div className="feedback-section">
                <div className="feedback-title">// Where to Improve</div>
                {feedback.map((tip, i) => (
                  <div key={i} className="tip-card">
                    <div className="tip-icon">{tip.icon}</div>
                    <div className="tip-text">{tip.text}</div>
                  </div>
                ))}
              </div>

              <div className="result-actions">
                <button className="btn-primary" onClick={() => startTest(difficulty)}>Retry →</button>
                <button className="btn-ghost" onClick={() => setPhase("select")}>Change Level</button>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}