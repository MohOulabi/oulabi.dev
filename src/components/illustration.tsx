import { colours } from "@/lib/tournament";

export function RouteSketch({ orchard }: { orchard: boolean }) {
  return (
    <svg
      viewBox="0 0 300 70"
      className="ink-study"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M43 35 Q132 87 253 35" opacity=".45" strokeDasharray="3 5" />
      <g className="route-stroke" key={String(orchard)} stroke="#a4331b" strokeWidth="2.4">
        <path
          pathLength="1"
          d={orchard ? "M44 29 Q95 27 132 18 M169 18 Q210 18 251 30" : "M44 29 Q136 24 251 30"}
        />
        <path d="m241 24 11 6-11 5" />
      </g>
      <g transform="translate(4,9)">
        <path fill="#e4c897" d="M9 16v19h25V15L21 6Z" />
        <path fill="#305f87" d="M4 16 20 1l19 15-6 1L20 7 8 18Z" />
        <path d="M18 35v-9q4-5 8 0v9M20 16h3v4h-3zM1 38q16-2 37 0" />
        <circle cx="8" cy="29" r="8" fill="#dfab69" />
        <path d="M8 21v16M0 29h16M2 24l12 10M2 34l12-10" />
      </g>
      {orchard && (
        <g transform="translate(150,19)">
          <path d="M-4 19 0 3l4 16m-12 1 16-1" fill="#b47b4c" />
          <path
            d="M0-15Q8-16 10-9Q20-5 13 3Q12 9 4 7L0 11-5 7Q-17 10-15 0Q-19-6-11-8Q-10-15 0-15Z"
            fill="#87985a"
          />
          <path d="M0 13V0m0 8-6-6m6 3 6-5" />
          <g fill="#bd3524" stroke="#f1cd86" strokeWidth=".8">
            <circle cx="-8" cy="-2" r="3" />
            <circle cx="2" cy="-8" r="3" />
            <circle cx="10" cy="1" r="3" />
          </g>
        </g>
      )}
      <g transform="translate(256,13)">
        <path d="M5 15v20m30-20v20M4 24h32v10H4Z" fill="#dda368" />
        <path d="M0 12 6 0h28l6 12v4q-5 7-10 0-5 7-10 0-5 7-10 0-5 7-10 0Z" fill="#b74830" />
        <path d="M12 2 8 13q1 6 4 2l4-13M23 2l2 12q2 6 5 0L27 2" stroke="#ffefca" fill="#ffefca" />
        <path d="M0 35h40M1 12h38M11 26v6m8-6v6m9-6v6" />
      </g>
    </svg>
  );
}

function Banner({ team, x, y }: { team: number | undefined; x: number; y: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <path
        d="M-8-10 9-10 8 10 0 6-8 10Z"
        stroke={team === undefined ? "#aa8b63" : "#412619"}
        fill={team === undefined ? "#efdfc0" : colours[team]}
        strokeWidth="1.3"
      />
      <path d="M-11-11H11" stroke="#79512e" strokeWidth="2" />
      {team !== undefined && <path d="M0-7 4-2 0 3-4-2Z" fill="#ffe6a3" />}
    </g>
  );
}

export function BracketSketch({ winners }: { winners: readonly number[] }) {
  return (
    <svg
      viewBox="0 0 280 72"
      className="ink-study"
      aria-hidden="true"
      fill="none"
      strokeLinecap="round"
    >
      {[-1, 1].map((sign, side) => (
        <g key={sign}>
          {[0, 1].map((n) => {
            const team = side * 2 + n;
            const y = n ? 56 : 16;
            const selected = winners[side] === team;
            return (
              <g key={team} opacity={winners[side] === undefined || selected ? 1 : 0.48}>
                <path
                  d={`M${140 + sign * 112} ${y} h${-sign * 29} v${36 - y} h${-sign * 19}`}
                  stroke={selected ? colours[team] : "#826443"}
                  strokeWidth={selected ? 2.8 : 1.4}
                />
                <Banner team={team} x={140 + sign * 126} y={y} />
              </g>
            );
          })}
          <path
            d={`M${140 + sign * 44} 36h${-sign * 24}`}
            stroke={colours[winners[2]] || "#896842"}
            strokeDasharray={winners[2] !== undefined && winners[side] === winners[2] ? "" : "3 4"}
            strokeWidth="2"
          />
          <Banner team={winners[side]} x={140 + sign * 54} y={36} />
        </g>
      ))}
      <g transform="translate(140 36)" stroke="#7a4922" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M-11-12h-9q1 15 14 14m17-14h9Q19 3 6 2" />
        <path fill="#e8b554" d="M-13-16H13Q11 3 2 6v7l7 3v3H-9v-3l7-3V6Q-12 3-13-16Z" />
        <path d="M-7-12q1 9 4 11" stroke="#fff3c4" strokeWidth="3" />
        {winners.length === 3 && (
          <path d="M-19-21l-6-6m44 6 6-6M0-22v-9" stroke={colours[winners[2]]} />
        )}
      </g>
    </svg>
  );
}
