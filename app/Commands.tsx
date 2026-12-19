import { t, searchKey } from "./ui-i18n";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./workspace";

export type Command = {
  group: string;
  name: string;
  detail?: string;
  icon: string;
  keys?: string;
  run: () => void;
};

export function Commands({
  items,
  close,
}: {
  items: Command[];
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useId();
  const [query, search] = useState("");
  const [index, highlight] = useState(0);
  const words = searchKey(query).split(/\s+/u).filter(Boolean);
  const results = items.filter((item) => {
    const text = searchKey(item.group + " " + item.name + " " + (item.detail ?? ""));
    return words.every((word) => text.includes(word));
  });
  const active = Math.min(index, Math.max(0, results.length - 1));

  useEffect(() => {
    const element = dialog.current!;
    const opener = document.activeElement as HTMLElement | null;
    element.showModal();
    element.querySelector("input")?.focus();
    return () => {
      element.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    dialog.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [active, query]);

  function pick(item: Command) {
    close();
    requestAnimationFrame(() => item.run());
  }

  return (
    <dialog
      ref={dialog}
      className="commands"
      aria-label={t("Hızlı erişim")}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="commands-field">
        <Icon name="search" size={18} />
        <input
          role="combobox"
          aria-label={t("Komut veya ders ara")}
          placeholder={t("Komut veya ders ara…")}
          aria-expanded="true"
          aria-autocomplete="list"
          aria-controls={list}
          aria-activedescendant={
            results.length ? `${list}-${active}` : undefined
          }
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => {
            search(e.target.value);
            highlight(0);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || !results.length) return;
            if (e.key === "Enter") {
              e.preventDefault();
              pick(results[active]);
            } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              const step = e.key === "ArrowDown" ? 1 : -1;
              highlight((active + step + results.length) % results.length);
            } else if (e.key === "Home" && !query) {
              e.preventDefault();
              highlight(0);
            } else if (e.key === "End" && !query) {
              e.preventDefault();
              highlight(results.length - 1);
            }
          }}
        />
        <kbd>esc</kbd>
      </div>
      <ul id={list} role="listbox" aria-label={t("Sonuçlar")}>
        {results.map((item, i) => (
          <li
            key={item.group + item.name + i}
            role="presentation"
            data-group={
              i === 0 || results[i - 1].group !== item.group
                ? item.group
                : undefined
            }
          >
            <div
              id={`${list}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseMove={() => i !== active && highlight(i)}
              onClick={() => pick(item)}
            >
              <Icon name={item.icon} />
              <span>{item.name}</span>
              {item.detail && <em>{item.detail}</em>}
              {item.keys && <kbd>{item.keys}</kbd>}
            </div>
          </li>
        ))}
      </ul>
      {!results.length && <p className="commands-empty">{t("Eşleşme bulunamadı.")}</p>}
      <footer>
        <span>
          <kbd>↑</kbd>
          <kbd>↓</kbd> {t("seç")}
        </span>
        <span>
          <kbd aria-label={t("Enter")}>
            <Icon name="corner-down-left" size={12} />
          </kbd>{" "}
          {t("aç")}
        </span>
        <span>
          <kbd>esc</kbd> {t("kapat")}
        </span>
      </footer>
    </dialog>
  );
}
