/** Local illustrations for the three built-in projects, indexed by lesson. */
export function Diagram({
  craft,
  lesson,
  part,
  title,
}: {
  craft: number;
  lesson: number;
  part: number;
  title: string;
}) {
  if (craft < 0 || lesson < 0 || lesson > 2) return null;
  const ink = "#165244",
    thread = "#ac4020",
    gold = "#f0b95c";
  return (
    <svg
      className="diagram"
      viewBox="0 0 320 130"
      role="img"
      aria-label={title}
      stroke={ink}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      {craft === 0 && (
        <>
          <rect
            x="23"
            y="10"
            width="274"
            height="110"
            rx="10"
            fill="#fff9eb"
            stroke="#c9ad79"
          />
          <rect
            x="31"
            y="18"
            width="258"
            height="94"
            rx="6"
            stroke="#d8bc81"
            strokeDasharray="4 6"
            strokeWidth="1.5"
          />
          {lesson === 0 &&
            (part === 0 ? (
              <g>
                <path
                  d="M64 37 L225 55 Q258 60 233 70 Q227 72 64 37Z"
                  fill="#b3ccc7"
                  strokeWidth="2"
                />
                <ellipse cx="224" cy="62" rx="9" ry="4" fill="white" />
                <path
                  d="M225 62 C265 18 282 94 194 91 S96 54 77 86"
                  stroke={thread}
                  strokeWidth="4"
                />
                <circle cx="77" cy="86" r="5" fill={thread} stroke="none" />
              </g>
            ) : (
              <g>
                {[0, 1, 2, 3, 4].map((i) => (
                  <g key={i} transform={"translate(" + (58 + 43 * i) + " 70)"}>
                    <path d="M0 0h24" stroke={thread} strokeWidth="6" />
                    <circle r="3" fill={ink} />
                    <circle cx="24" r="3" fill={ink} />
                  </g>
                ))}
                <path d="M245 45H60l10 -8m-10 8 10 8" strokeWidth="2" />
              </g>
            ))}
          {lesson === 1 && (
            <g transform="translate(160 65)">
              {[0, 72, 144, 216, 288].map((r) => (
                <ellipse
                  key={r}
                  cy="-25"
                  ry="22"
                  rx="12"
                  transform={"rotate(" + r + ")"}
                  stroke={part ? thread : ink}
                  strokeDasharray={part ? "5 4" : "1 0"}
                  fill={part ? "#ffe1c6" : "none"}
                />
              ))}
              <circle r="8" fill={gold} />
            </g>
          )}
          {lesson === 2 && (
            <>
              <path d="M32 92L160 19 288 92Z" fill="#dcebe1" />
              <path d="M32 92h256" strokeDasharray="5 6" stroke={thread} />
              <path d="M48 88q-7 -37 32 -37" stroke={thread} />
            </>
          )}
        </>
      )}
      {craft === 1 && (
        <>
          <path d="M99 61h122l-17 57h-88z" fill="#e8a47d" stroke={thread} />
          <rect
            x="89"
            y="52"
            width="142"
            height="15"
            rx="5"
            fill="#ffdad0"
            stroke={thread}
          />
          <ellipse
            cx="160"
            cy="53"
            rx="68"
            ry="9"
            fill="#775340"
            stroke="none"
          />
          {lesson === 0 ? (
            <>
              {[132, 160, 188].map((x) => (
                <circle key={x} cx={x} cy={110} r="4" fill={ink} />
              ))}
            </>
          ) : (
            <>
              {(lesson === 1 ? [160] : [124, 160, 196]).map((x) => (
                <g key={x} transform={"translate(" + x + " 54)"}>
                  <path d="M0 35V-39" strokeDasharray="39 0" />
                  <path
                    d="M0 -15Q-25 -12 -21 -38Q0 -35 0 -15M0 -24Q0 -44 21 -42Q21 -24 0 -24"
                    fill="#91bd81"
                  />
                  <path d="M0 12l-12 6m12 6 13 5" />
                </g>
              ))}
            </>
          )}
        </>
      )}
      {craft === 2 && (
        <g transform="translate(160 65)">
          <rect
            x="-80"
            y="-59"
            width="160"
            height="118"
            rx="7"
            fill="#fff9eb"
          />
          {lesson > 0 &&
            [0, 90, 180, 270].map((a, i) => (
              <path
                key={a}
                transform={"rotate(" + a + ")"}
                d="M0 0Q-5 -53 37 -37Q49 5 0 0Z"
                fill={lesson === 2 ? (i % 2 ? gold : "#eb927b") : "none"}
              />
            ))}
          {(lesson > 0 || part > 0) &&
            [-37, 0, 37].map((x) =>
              [-37, 0, 37].map((y) => (
                <circle key={x + "," + y} cx={x} cy={y} r="3" fill={ink} />
              )),
            )}
          {lesson === 0 && !part && (
            <path d="M0 -59V59" strokeDasharray="5 5" />
          )}
        </g>
      )}
    </svg>
  );
}
