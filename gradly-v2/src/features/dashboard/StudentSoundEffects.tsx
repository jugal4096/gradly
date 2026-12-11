import { useEffect, useState } from "react";

const STORAGE_KEY = "gradly_student_ui_sound";

function playTone(kind: "tap" | "enabled") {
  try {
    const AudioContextClass = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const notes = kind === "enabled" ? [523.25, 659.25, 783.99] : [660, 880];
    notes.forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = context.currentTime + index * 0.055;
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(kind === "enabled" ? 0.055 : 0.025, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.13);
    });
    window.setTimeout(() => void context.close(), 450);
  } catch {
    // Audio is an optional enhancement; it must never block a student action.
  }
}

export default function StudentSoundEffects() {
  const [soundOn, setSoundOn] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEY) === "on"; } catch { return false; }
  });

  useEffect(() => {
    if (!soundOn) return;
    const handleInteraction = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const action = event.target.closest("button, a[href], [role='button']");
      if (!action || action.hasAttribute("disabled") || action.getAttribute("aria-disabled") === "true") return;
      if (action.closest(
        ".sp-sound-control, .sp-grade-options, .sp-sgpa-planner-shell, .sp-credit-experience, .sp-credit-sound, " +
        ".gd-boost-sound, .gd-home-hero, .gd-home-metric, .gd-focus-card, .gd-tool-card, .gd-boost-footer"
      )) return;
      playTone("tap");
    };
    document.addEventListener("click", handleInteraction);
    return () => document.removeEventListener("click", handleInteraction);
  }, [soundOn]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    try { localStorage.setItem(STORAGE_KEY, next ? "on" : "off"); } catch { /* preference is optional */ }
    if (next) playTone("enabled");
  };

  return (
    <button
      type="button"
      className="sp-sound-control"
      aria-label={soundOn ? "Turn interface sound effects off" : "Turn interface sound effects on"}
      aria-pressed={soundOn}
      onClick={toggleSound}
      title="Interface sound effects"
    >
      <span aria-hidden="true">{soundOn ? "♫" : "♪"}</span>
      <span>Sounds {soundOn ? "on" : "off"}</span>
    </button>
  );
}
