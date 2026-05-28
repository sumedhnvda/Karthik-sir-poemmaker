"use client";

import React, { useState } from "react";
import { Type, Sparkles } from "lucide-react";

interface PoemInputProps {
  onAddPoem: (text: string) => void;
}

const SAMPLE_POEMS = [
  "ಕನ್ನಡವೇ ಸತ್ಯ\nಕನ್ನಡವೇ ನಿತ್ಯ",
  "ಹುಟ್ಟಿದರೆ ಕನ್ನಡ ನಾಡಲ್ಲಿ ಹುಟ್ಟಬೇಕು\nಮೆಟ್ಟಿದರೆ ಕನ್ನಡ ಮಣ್ಣನ್ನು ಮೆಟ್ಟಬೇಕು",
  "ಎಲ್ಲಾದರೂ ಇರು\nಎಂತಾದರೂ ಇರು\nಎಂದೆಂದಿಗೂ ನೀ\nಕನ್ನಡವಾಗಿರು",
];

export default function PoemInput({ onAddPoem }: PoemInputProps) {
  const [poem, setPoem] = useState("");

  const handleAdd = () => {
    const text = poem.trim();
    if (!text) return;
    onAddPoem(text);
  };

  const handleSample = (sample: string) => {
    setPoem(sample);
  };

  return (
    <div className="animate-fade-in" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <textarea
        className="textarea-poem"
        value={poem}
        onChange={(e) => setPoem(e.target.value)}
        placeholder="ನಿಮ್ಮ ಕವನವನ್ನು ಇಲ್ಲಿ ಬರೆಯಿರಿ...&#10;Enter your Kannada poem here..."
        spellCheck={false}
      />

      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
        <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 500 }}>
          <Sparkles size={12} style={{ display: "inline", marginRight: 4 }} />
          Try:
        </span>
        {SAMPLE_POEMS.map((s, i) => (
          <button
            key={i}
            onClick={() => handleSample(s)}
            style={{
              fontSize: "0.7rem",
              padding: "0.25rem 0.5rem",
              background: "var(--bg-elevated)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "var(--radius-sm)",
              color: "var(--text-secondary)",
              cursor: "pointer",
              fontFamily: "'Noto Sans Kannada', sans-serif",
              transition: "all 0.15s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = "var(--border-strong)";
              e.currentTarget.style.color = "var(--text-primary)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "var(--border-subtle)";
              e.currentTarget.style.color = "var(--text-secondary)";
            }}
          >
            {s.split("\n")[0].substring(0, 20)}…
          </button>
        ))}
      </div>

      <button
        onClick={handleAdd}
        className="btn btn-primary btn-lg"
        disabled={!poem.trim()}
        style={{ width: "100%", opacity: poem.trim() ? 1 : 0.4 }}
      >
        <Type size={20} />
        Add Poem to Canvas
      </button>

      <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", lineHeight: 1.6 }}>
        Each word becomes an independent element you can drag, resize, recolor, and style individually.
      </p>
    </div>
  );
}
