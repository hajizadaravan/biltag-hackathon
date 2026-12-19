export function LessonPath({ phase }: { phase: string }) {
  const current =
    phase === "measure"
      ? 0
      : phase === "done"
        ? 3
        : phase === "practice" || phase === "ready"
          ? 2
          : 1;
  return (
    <ol className="lesson-path" aria-label="Ders aşamaları">
      {["Ön değerlendirme", "Ders", "Alıştırma", "Özet"].map((name, index) => (
        <li
          key={name}
          aria-current={index === current ? "step" : undefined}
          className={index < current ? "passed" : ""}
        >
          <span>{index < current ? "✓" : index + 1}</span>
          {name}
        </li>
      ))}
    </ol>
  );
}

export function CourseIllustration() {
  return (
    <svg
      className="course-art"
      viewBox="0 0 440 210"
      aria-hidden="true"
      fill="none"
    >
      <defs>
        <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="7" cy="7" r="1" fill="#ead6ec" opacity=".23" />
        </pattern>
      </defs>
      <rect width="440" height="210" fill="url(#dots)" />
      <g stroke="#b793b9" strokeWidth="1.5">
        <path d="M44 155Q55 42 139 56T260 153T392 48" strokeDasharray="4 6" />
        <path
          d="M44 155Q141 202 174 117T268 62T392 48"
          stroke="#ffbe85"
          strokeWidth="2.5"
        />
        <path d="M139 56L174 117 260 153 268 62" />
      </g>
      {[
        [139, 56],
        [260, 153],
      ].map(([x, y]) => (
        <circle
          key={x}
          cx={x}
          cy={y}
          r="7"
          fill="#3b263e"
          stroke="#c2a3c5"
          strokeWidth="2"
        />
      ))}
      {[
        [44, 155],
        [174, 117],
        [268, 62],
      ].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="14" fill="#3b263e" stroke="#ffbe85" />
          <circle cx={x} cy={y} r="7" fill="#ffbe85" />
        </g>
      ))}
      <g transform="translate(392 48)" stroke="#ffdbaf">
        <circle r="35" opacity=".5" />
        <circle r="26" fill="#3b263e" />
        <path
          d="M0 -20 Q2 -2 20 0 Q2 2 0 20 Q-2 2 -20 0 Q-2 -2 0 -20"
          fill="#ffdbaf"
        />
      </g>
    </svg>
  );
}
