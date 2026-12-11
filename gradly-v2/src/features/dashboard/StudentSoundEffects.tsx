import { useEffect } from "react";

function playTone() {
  try {
    const AudioContextClass = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    [660, 880].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = context.currentTime + index * 0.055;
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.025, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.13);
    });
    window.setTimeout(() => void context.close(), 450);
  } catch {
    // Audio must never interrupt a student action.
  }
}

/** Always-on interface feedback. There is intentionally no user-facing off switch. */
export default function StudentSoundEffects() {
  useEffect(() => {
    const handleInteraction = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const action = event.target.closest("button, a[href], [role='button']");
      if (!action || action.hasAttribute("disabled") || action.getAttribute("aria-disabled") === "true") return;
      playTone();
    };
    document.addEventListener("click", handleInteraction);
    return () => document.removeEventListener("click", handleInteraction);
  }, []);

  return null;
}
