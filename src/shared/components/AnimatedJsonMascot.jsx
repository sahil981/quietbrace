import { Suspense, lazy } from 'react'

const Mascot3D = lazy(() => import('./Mascot3D'))

/**
 * Minimal animated character styled dynamically with the active theme CSS variables.
 * Large logo instances (`mode="logo"` + `size="lg"`) render the interactive Three.js 3D mascot
 * with the SVG character as an instant fallback while loading or when WebGL/reduced-motion falls back.
 */
function AnimatedJsonMascot({
  mode = 'scanning',
  compact = false,
  size = 'md',
  disable3d = false,
}) {
  const isHappy = mode === 'happy'
  const isLogo = mode === 'logo'
  const width = compact ? 40 : size === 'lg' ? 176 : 88
  const height = compact ? 34 : size === 'lg' ? 144 : 72

  const svgMarkup = (
    <div
      className={`mascot-stage ${compact ? 'is-compact' : ''} ${size === 'lg' ? 'is-large' : ''}`}
      aria-hidden="true"
    >
      <svg
        className="json-mascot"
        viewBox="0 0 88 72"
        width={width}
        height={height}
        fill="none"
      >
        <ellipse
          className="mascot-shadow"
          cx="44"
          cy="66"
          rx="20"
          ry="3.5"
          fill="var(--border-hairline)"
        />

        <g className="mascot-body">
          <path
            d="M21 20C16 20 15 24 15 28V31C15 33 13 35 11 35C13 35 15 37 15 39V42C15 46 16 50 21 50"
            stroke="var(--highlight)"
            strokeWidth={compact ? '3.4' : '2.6'}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M67 20C72 20 73 24 73 28V31C73 33 75 35 77 35C75 35 73 37 73 39V42C73 46 72 50 67 50"
            stroke="var(--secondary)"
            strokeWidth={compact ? '3.4' : '2.6'}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          <rect
            x="23"
            y="14"
            width="42"
            height="42"
            rx="12"
            fill="var(--bg-surface)"
            stroke="var(--text-primary)"
            strokeWidth={compact ? '2.8' : '2.2'}
          />
          <rect
            x="26.5"
            y="17.5"
            width="35"
            height="35"
            rx="9"
            fill="var(--bg-subtle)"
          />

          <circle cx="31.5" cy="38" r="2.2" fill="var(--secondary)" opacity="0.45" />
          <circle cx="56.5" cy="38" r="2.2" fill="var(--secondary)" opacity="0.45" />

          <g className="mascot-eyes">
            <circle cx="36" cy="32" r={compact ? '3' : '2.6'} fill="var(--text-primary)" />
            <circle cx="52" cy="32" r={compact ? '3' : '2.6'} fill="var(--text-primary)" />
          </g>

          {isHappy || isLogo ? (
            <path
              d="M37 41C39.5 44.5 48.5 44.5 51 41"
              stroke="var(--highlight)"
              strokeWidth={compact ? '2.8' : '2.3'}
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M39 42H49"
              stroke="var(--text-primary)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          )}

          {isHappy && (
            <g className="mascot-badge">
              <circle cx="65" cy="15" r="8.5" fill="var(--highlight)" stroke="var(--text-primary)" strokeWidth="1.6" />
              <path
                d="M61.5 15.2L63.8 17.5L68.5 12.8"
                stroke="var(--btn-text)"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          )}

          {mode === 'scanning' && (
            <g className="mascot-loupe">
              <circle
                cx="66"
                cy="16"
                r="6.5"
                fill="var(--bg-surface)"
                stroke="var(--secondary)"
                strokeWidth="2.2"
              />
              <line
                x1="70.8"
                y1="20.8"
                x2="75"
                y2="25"
                stroke="var(--text-primary)"
                strokeWidth="2.3"
                strokeLinecap="round"
              />
            </g>
          )}
        </g>
      </svg>
    </div>
  )

  if (isLogo && size === 'lg' && !compact && !disable3d) {
    return (
      <Suspense fallback={svgMarkup}>
        <Mascot3D />
      </Suspense>
    )
  }

  return svgMarkup
}

export default AnimatedJsonMascot
