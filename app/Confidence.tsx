import { useId } from "react";
import { percent, t } from "./ui-i18n";

// The confidence slider used under every question.
export function Confidence({
  id,
  value,
  onChange,
  onKeyDown,
  disabled,
  step,
  className,
}: {
  id?: string;
  value: number;
  onChange: (v: number) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  step?: number;
  className?: string;
}) {
  const own = useId();
  const input = id ?? own;
  return (
    <div className={className ? "confidence " + className : "confidence"}>
      <label className="confidence-label" htmlFor={input}>
        {t("Eminlik")}
      </label>
      <span
        className="range"
        style={{ "--value": value / 100 } as React.CSSProperties}
      >
        <input
          id={input}
          type="range"
          min={0}
          max={100}
          step={step}
          value={value}
          disabled={disabled}
          aria-valuetext={t("Yüzde {0}", value)}
          onChange={(e) => onChange(Number(e.target.value))}
          onKeyDown={onKeyDown}
        />
      </span>
      <output htmlFor={input}>{percent(value)}</output>
    </div>
  );
}
