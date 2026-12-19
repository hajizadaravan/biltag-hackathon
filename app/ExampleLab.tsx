"use client";
import type { Lang } from "./Languages";
import { tIn } from "./ui-i18n";

import { useId, useState } from "react";
import "./example-lab.css";

const lists = {
  "py.index": { name: "liste", values: [17, 52, 76] },
  "py.lookup": { name: "puanlar", values: [56, 84, 67, 93] },
  "sales.lookup": {
    name: "satışlar",
    values: [46, 71, 59, 82],
    labels: ["Pazartesi", "Salı", "Çarşamba", "Perşembe"],
  },
};

function ListExample({ id, language }: { id: keyof typeof lists; language: Lang }) {
  const title = useId();
  const [index, setIndex] = useState(0);
  const { values } = lists[id];
  const name = tIn(language, lists[id].name);
  const labels = id === "sales.lookup" ? lists[id].labels.map((day) => tIn(language, day)) : undefined;
  const value = values[index];

  return (
    <section lang={language} className="example-lab" aria-labelledby={title}>
      <h3 id={title}>{tIn(language, "Listedeki konumu seç")}</h3>
      <p>
        {id === "py.index"
          ? tIn(language, "Soldan başla. Her kutuda kaç adım ilerlediğine bak.")
          : tIn(language, "Bir kutuya bas ve o konumda hangi değerin okunduğuna bak.")}
      </p>
      <code className="example-lab-list">
        {name} = [{values.join(", ")}]
      </code>
      <div
        className="example-lab-choices"
        role="group"
        aria-label={tIn(language, "Liste konumları")}
        onKeyDown={(e) => {
          const digit = Number(e.key);
          const next =
            e.key === "ArrowRight" || e.key === "ArrowDown"
              ? (index + 1) % values.length
              : e.key === "ArrowLeft" || e.key === "ArrowUp"
                ? (index - 1 + values.length) % values.length
                : e.key === "Home"
                  ? 0
                  : e.key === "End"
                    ? values.length - 1
                    : digit >= 1 && digit <= values.length
                      ? digit - 1
                      : -1;
          if (next < 0) return;
          e.preventDefault();
          setIndex(next);
          const buttons =
            e.currentTarget.querySelectorAll<HTMLButtonElement>("button");
          buttons[next]?.focus();
        }}
      >
        {values.map((item, i) => (
          <button
            type="button"
            key={i}
            aria-pressed={index === i}
            tabIndex={index === i ? 0 : -1}
            aria-keyshortcuts={String(i + 1)}
            onClick={() => setIndex(i)}
          >
            {labels && <span>{labels[i]}</span>}
            <strong>{item}</strong>
            <span>{tIn(language, "İndeks")} {i}</span>
          </button>
        ))}
      </div>
      <div className="example-lab-result" role="status">
        <code>
          {name}[{index}] → {value}
        </code>
        <span>
          {id === "py.index"
            ? index === 0
              ? tIn(language, "İlk kutudasın. Henüz adım atmadın.")
              : index === 1
                ? tIn(language, "İlk kutudan sağa bir adım attın.")
                : tIn(language, "İlk kutudan sağa {0} adım attın.", index)
            : labels
              ? tIn(language, "{0} günü {1} satış yapıldı.", labels[index], value)
              : tIn(language, "Soldan {0}. kutuda {1} var.", index + 1, value)}
        </span>
      </div>
    </section>
  );
}

const days = [
  { label: "Çarşamba", sales: 35 },
  { label: "Perşembe", sales: 86 },
];
const smaller = days[0].sales;
const larger = days[1].sales;

function SalesDifference({ language }: { language: Lang }) {
  const title = useId();
  const [expanded, setExpanded] = useState(false);

  return (
    <section lang={language} className="example-lab" aria-labelledby={title}>
      <h3 id={title}>{tIn(language, "Çubuklarla satış farkını gör")}</h3>
      <p>
        {tIn(language, "Çubuklar aynı yerden başlıyor. Uzun çubuğun nerede devam ettiğine bak.")}
      </p>
      <dl className="example-lab-chart">
        {days.map(({ label, sales }) => (
          <div key={label}>
            <dt>{tIn(language, label)}</dt>
            <dd>
              <span className="example-lab-bar-track" aria-hidden="true">
                <span
                  className="example-lab-bar"
                  style={{ width: `${sales}%` }}
                >
                  {expanded && sales === larger && (
                    <span
                      className="example-lab-bar-gap"
                      style={{
                        width: `${((larger - smaller) / larger) * 100}%`,
                      }}
                    />
                  )}
                </span>
              </span>
              <strong>{sales} {tIn(language, "satış")}</strong>
            </dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        className="example-lab-toggle"
        aria-pressed={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        {tIn(language, "Farkı vurgula")}
      </button>
      <div
        className="example-lab-result example-lab-sales-result"
        role="status"
      >
        {expanded && (
          <>
            <code>
              {larger} − {smaller} = {larger - smaller}
            </code>
            <span>
              {tIn(language, "Taralı bölüm, Perşembe günü yapılan {0} ek satışı gösterir.", larger - smaller)}
            </span>
          </>
        )}
      </div>
    </section>
  );
}

export function ExampleLab({ id, language }: { id: string; language: Lang }) {
  switch (id) {
    case "py.index":
    case "py.lookup":
    case "sales.lookup":
      return <ListExample language={language} key={id} id={id} />;
    case "sales.difference":
      return <SalesDifference language={language} />;
    default:
      return null;
  }
}
