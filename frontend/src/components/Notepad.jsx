import { useEffect, useRef } from 'react';

const MAX_EYE_MOVE = 6;

const Eye = ({ x }) => (
  <g className="eye">
    <ellipse cx={x} cy="196" rx="19" ry="23" fill="#fff" stroke="#17131f" strokeWidth="5" />
    <circle className="pupil" cx={x} cy="198" r="10" fill="#17131f" />
  </g>
);

const ClosedEye = ({ x }) => (
  <path
    d={`M${x - 18} 196 q18 16 36 0`}
    fill="none"
    stroke="#17131f"
    strokeWidth="6"
    strokeLinecap="round"
  />
);

// The mascot. Its eyes follow the mouse, and they close when it is asleep.
export default function Notepad({ mood = 'awake', withPencil = false }) {
  const svgRef = useRef(null);

  useEffect(() => {
    if (mood === 'asleep') return undefined;
    const svg = svgRef.current;

    const followMouse = (event) => {
      const box = svg.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      const angle = Math.atan2(dy, dx);
      const move = Math.min(MAX_EYE_MOVE, Math.hypot(dx, dy) / 25);
      svg.style.setProperty('--eye-x', `${Math.cos(angle) * move}px`);
      svg.style.setProperty('--eye-y', `${Math.sin(angle) * move}px`);
    };
    window.addEventListener('pointermove', followMouse);
    return () => window.removeEventListener('pointermove', followMouse);
  }, [mood]);

  const EyeShape = mood === 'asleep' ? ClosedEye : Eye;

  return (
    <svg ref={svgRef} className="notepad" viewBox="0 0 440 440" aria-hidden="true">
      {/* Legs and shoes */}
      <g fill="none" stroke="#17131f" strokeWidth="11" strokeLinecap="round">
        <path d="M168 330 q-4 34 -10 62" />
        <path d="M242 326 q10 30 22 54" />
      </g>
      <path d="M164 384 q6 26 -20 26 h-34 q-6 -20 22 -23 q14 -2 18 -10 z" fill="#17131f" />
      <path d="M258 374 q-2 26 24 24 l34 -4 q4 -20 -24 -20 q-14 0 -20 -8 z" fill="#17131f" />

      <g transform="rotate(-6 205 210)">
        {/* Back cover, page, and the page's curled corner */}
        <rect x="98" y="76" width="226" height="268" rx="22" fill="#17131f" />
        <path
          d="M106 66 h196 q20 0 20 20 v186 l-54 60 h-162 q-20 0 -20 -20 v-226 q0 -20 20 -20 z"
          fill="#fff"
        />
        <path d="M322 272 h-36 q-18 0 -18 18 v42 z" fill="#cbb5ff" />
        <g stroke="#e6e0f2" strokeWidth="4" strokeLinecap="round">
          <path d="M112 270 h122 M112 296 h98" />
        </g>

        {/* Spiral */}
        {[122, 158, 194, 230, 266, 298].map((x) => (
          <g key={x}>
            <circle cx={x} cy="88" r="7" fill="#17131f" />
            <path
              d={`M${x} 88 q-16 -40 2 -42 q14 0 6 30`}
              fill="none"
              stroke="#17131f"
              strokeWidth="6"
              strokeLinecap="round"
            />
          </g>
        ))}

        {/* Face */}
        <EyeShape x={172} />
        <EyeShape x={236} />
        <ellipse cx="140" cy="230" rx="14" ry="9" fill="#ff9d8a" />
        <ellipse cx="270" cy="230" rx="14" ry="9" fill="#ff9d8a" />
        {mood === 'asleep' ? (
          <ellipse cx="204" cy="238" rx="8" ry="6" fill="#17131f" />
        ) : (
          <path d="M184 230 q20 26 40 0 z" fill="#17131f" />
        )}
      </g>

      {/* Arms */}
      <g fill="none" stroke="#17131f" strokeWidth="11" strokeLinecap="round">
        <path d="M94 236 q-42 10 -48 48" />
        {withPencil ? <path d="M320 226 q26 6 44 -16" /> : <path d="M320 226 q42 8 46 50" />}
      </g>

      {withPencil && (
        <g className="pencil">
          <g transform="translate(364 212) rotate(28)">
            <path d="M-17 -112 h34 v176 h-34 z" fill="#5ccbff" />
            <path d="M5 -112 h12 v176 h-12 z" fill="#249fdb" />
            <path d="M-17 -126 h34 v16 h-34 z" fill="#dfe4ea" />
            <path d="M-17 -126 v-14 q0 -14 17 -14 q17 0 17 14 v14 z" fill="#ff8a73" />
            <path d="M-17 64 h34 l-17 44 z" fill="#ffe3bd" />
            <path d="M-7 90 h14 l-7 18 z" fill="#17131f" />
          </g>
          <circle cx="364" cy="211" r="13" fill="#17131f" />
        </g>
      )}
    </svg>
  );
}
