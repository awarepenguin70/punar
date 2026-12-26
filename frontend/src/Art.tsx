const leaf = "M0 0Q-32 -14 0 -52Q27 -20 0 0";
function Bloom({
  x,
  y,
  r = 0,
  s = 1,
  c = "#c55233",
}: {
  x: number;
  y: number;
  r?: number;
  s?: number;
  c?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <g key={a} transform={"rotate(" + a + ")"}>
          <ellipse cy="-23" rx="13" ry="23" fill={c} />
          <path
            d="M0 -8V-39M0 -17L-8 -28M0 -23L8 -31"
            stroke="#ffeecc"
            strokeWidth="1.6"
            fill="none"
            opacity=".6"
          />
        </g>
      ))}
      <circle
        r="12"
        fill="#ffce65"
        stroke="#974b22"
        strokeDasharray="2 3"
        strokeWidth="3"
      />
    </g>
  );
}
export function Art({ i }: { i: number }) {
  return (
    <svg viewBox="0 0 360 240" aria-hidden="true">
      {!i ? (
        <>
          <path
            d="M143 15v-14h28v14"
            fill="none"
            stroke="#a87b3e"
            strokeWidth="7"
          />
          <circle
            cx="157"
            cy="121"
            r="107"
            fill="#fff6dc"
            stroke="#a96032"
            strokeWidth="12"
          />
          <circle
            cx="157"
            cy="121"
            r="107"
            fill="none"
            stroke="#efb46c"
            strokeWidth="5"
          />
          <circle
            cx="157"
            cy="121"
            r="94"
            fill="none"
            stroke="#ad764c"
            strokeDasharray="4 4"
          />
          <g fill="none" stroke="#28634c" strokeWidth="4">
            <path d="M157 211Q125 152 155 93M148 187Q180 141 207 129M144 170Q107 158 98 126M165 166Q192 130 197 76" />
          </g>
          {[
            [143, 164, -15],
            [144, 140, -49],
            [150, 191, 65],
            [175, 154, 8],
            [186, 142, 85],
            [193, 113, 57],
            [115, 152, -75],
            [139, 186, -69],
          ].map(([x, y, r], n) => (
            <path
              key={x + y}
              transform={`translate(${x} ${y}) rotate(${r}) scale(.73)`}
              d={leaf}
              fill={n % 2 ? "#67874d" : "#21644e"}
              stroke="#f7dc91"
              strokeDasharray="2 3"
            />
          ))}
          <Bloom x={154} y={85} s={0.95} />
          <Bloom x={98} y={120} s={0.49} c="#e59a27" />
          <Bloom x={213} y={123} s={0.56} c="#ae3951" />
          <Bloom x={201} y={70} s={0.33} c="#e49c26" />
          <path
            d="M282 208C188 168 228 251 322 228S304 142 330 96"
            fill="none"
            stroke="#b8442a"
            strokeWidth="3"
          />
          <g transform="translate(265 150) rotate(-12)">
            <rect width="56" height="74" rx="9" fill="#b87945" />
            <rect x="5" y="9" width="46" height="56" fill="#c8492c" />
            {Array.from({ length: 12 }, (_, n) => (
              <path
                key={n}
                d={`M5 ${11 + n * 4}l46 ${(n % 3) + 3}`}
                stroke="#fc9571"
                strokeWidth="2"
              />
            ))}
          </g>
          <path d="M287 163L316 66" stroke="#60675e" strokeWidth="3" />
        </>
      ) : i === 1 ? (
        <>
          <g stroke="#275a40" strokeWidth="6">
            {[0, 1, 2, 3, 4, 5, 6].map((n) => (
              <g
                key={n}
                transform={`translate(180 165) rotate(${n * 24 - 72})`}
              >
                <path d="M0 0V-75" />
                <path
                  d={leaf}
                  transform="translate(0 -65) scale(1.8 1.45)"
                  fill={n % 2 ? "#799954" : "#367755"}
                />
              </g>
            ))}
          </g>
          <path d="M105 135H255L232 232H128Z" fill="#cb6744" />
          <path d="M100 143H260" stroke="#a5492b" strokeWidth="19" />
          <path
            d="M122 177l16 20 17-20 17 20 17-20 17 20 17-20 14 18"
            fill="none"
            stroke="#ffce88"
            strokeWidth="6"
          />
        </>
      ) : (
        <g transform="translate(180 120)">
          {Array.from({ length: 12 }, (_, n) => (
            <g key={n} transform={"rotate(" + 30 * n + ")"}>
              <path
                d={leaf}
                transform="translate(0 -36) scale(1.3)"
                fill={n % 2 ? "#af4249" : "#de772a"}
                stroke="#fff4d6"
                strokeWidth="3"
              />
              <circle cy="-110" r="6" fill="#246453" />
            </g>
          ))}
          <Bloom x={0} y={0} c="#22604c" />
        </g>
      )}
    </svg>
  );
}
