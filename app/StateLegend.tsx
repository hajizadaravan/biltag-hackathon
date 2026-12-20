import { mastery, type Mastery } from "./mastery";
import { Icon } from "./workspace";

// A small key of learning states: icon in the state color, label in muted text.
export function StateLegend({
  items,
  label,
  className = "",
  children,
}: {
  items: [Mastery, string][];
  label: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <ul className={("state-legend " + className).trim()} aria-label={label}>
      {items.map(([state, text]) => (
        <li key={state + text}>
          <span className="state-icon" data-tone={mastery[state].tone} aria-hidden="true">
            <Icon name={mastery[state].icon} />
          </span>
          {text}
        </li>
      ))}
      {children}
    </ul>
  );
}
