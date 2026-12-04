// ============================================================================
// OWNER: HABIBA — CLIENT: AUTH (Animated 6-Digit OTP Input)
// ============================================================================
import { useRef } from "react";

const SLOTS = [0, 1, 2, 3, 4, 5];

/** Animated 6-digit OTP input with individual boxes, paste support, and shake feedback. */
export default function OtpInput({ value = "", onChange, hasError = false, disabled = false }) {
  const refs = useRef([]);
  const digits = SLOTS.map((i) => value[i] || "");
  const filledCount = digits.filter(Boolean).length;

  function focusSlot(idx) {
    const el = refs.current[Math.max(0, Math.min(5, idx))];
    if (el) {
      el.focus();
      el.select?.();
    }
  }

  function updateAt(idx, char) {
    const clean = char.replace(/\D/g, "");
    if (!clean) {
      const next = digits.map((d, i) => (i === idx ? "" : d)).join("");
      onChange(next);
      return;
    }

    const nextDigits = [...digits];
    if (clean.length > 1) {
      clean
        .slice(0, 6)
        .split("")
        .forEach((digit, offset) => {
          if (idx + offset < 6) nextDigits[idx + offset] = digit;
        });
      onChange(nextDigits.join(""));
      focusSlot(Math.min(5, idx + clean.length));
      return;
    }

    nextDigits[idx] = clean[0];
    onChange(nextDigits.join(""));
    if (idx < 5) focusSlot(idx + 1);
  }

  function handleKeyDown(idx, e) {
    if (e.key === "Backspace") {
      if (digits[idx]) {
        updateAt(idx, "");
      } else if (idx > 0) {
        const nextDigits = [...digits];
        nextDigits[idx - 1] = "";
        onChange(nextDigits.join(""));
        focusSlot(idx - 1);
      }
      e.preventDefault();
    } else if (e.key === "ArrowLeft") {
      focusSlot(idx - 1);
      e.preventDefault();
    } else if (e.key === "ArrowRight") {
      focusSlot(idx + 1);
      e.preventDefault();
    }
  }

  function handlePaste(e) {
    const pasted = (e.clipboardData?.getData("text") || "").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted);
    focusSlot(Math.min(5, pasted.length - 1));
  }

  return (
    <div className="otp-wrapper">
      <div className={`otp-grid ${hasError ? "shake" : ""}`} dir="ltr" onPaste={handlePaste}>
        {SLOTS.map((idx) => {
          const filled = Boolean(digits[idx]);
          return (
            <div
              key={idx}
              className={`otp-slot ${filled ? "filled" : ""}`}
              style={{ animationDelay: `${idx * 55}ms` }}
            >
              <input
                ref={(el) => {
                  refs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={idx === 0 ? "one-time-code" : "off"}
                maxLength={6}
                disabled={disabled}
                aria-label={`Verification digit ${idx + 1}`}
                value={digits[idx]}
                onChange={(e) => updateAt(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                onFocus={(e) => e.target.select()}
              />
              <span className="otp-dot" aria-hidden="true" />
            </div>
          );
        })}
      </div>

      <div className="otp-progress-track" aria-hidden="true">
        <div
          className="otp-progress-fill"
          style={{ width: `${Math.round((filledCount / 6) * 100)}%` }}
        />
      </div>
    </div>
  );
}
