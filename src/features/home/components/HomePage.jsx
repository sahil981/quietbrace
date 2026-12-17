import { useEffect, useRef, useState } from 'react'
import { AnimatedJsonMascot } from '../../../shared'

const DEMO_SCENES = [
  {
    id: 'compare',
    label: 'Smart Diff',
    badge: 'ID aligned',
    lines: [
      { kind: 'ctx', text: '  "id": 102,' },
      { kind: 'ctx', text: '  "code": "AUTH-GATE",' },
      { kind: 'mod', text: '~ "latencyMs": 42 → 29,' },
      { kind: 'add', text: '+ "region": "us-east"' },
    ],
  },
  {
    id: 'unescape',
    label: 'Auto-Unescape',
    badge: 'Nested JSON',
    lines: [
      { kind: 'ctx', text: '"event": "order.paid",' },
      { kind: 'key', text: '"payload": {' },
      { kind: 'str', text: '  "orderId": "ord_1092",' },
      { kind: 'str', text: '  "plan": "pro"' },
    ],
  },
  {
    id: 'curl',
    label: 'cURL {{env}}',
    badge: 'Bruno & Postman',
    lines: [
      { kind: 'kw', text: 'curl -X POST "{{baseUrl}}/orders"' },
      { kind: 'var', text: '  -H "Authorization: Bearer {{token}}"' },
      { kind: 'str', text: '  -d \'{"amount": {{amount}}}\'' },
    ],
  },
]

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Drop in messy real-world payloads',
    desc: 'Paste double-escaped CloudWatch strings, multi-line Chrome DevTools cURL commands, NDJSON streams, or mismatched API arrays — no cleanup needed first.',
    previewTitle: 'Raw Input',
    previewTag: 'Escaped + Noisy',
    lines: [
      { kind: 'ctx', text: 'curl "https://api.app.dev/v2/users/1042" \\' },
      { kind: 'mod', text: '  -H "sec-fetch-mode: cors" \\' },
      { kind: 'var', text: '  -H "Authorization: Bearer sk_live_98a7" \\' },
      { kind: 'str', text: '  -d \'{"meta":"{\\"plan\\":\\"pro\\"}"}\'' },
    ],
  },
  {
    num: '02',
    title: 'Smart extraction happens locally',
    desc: 'JsonDev aligns array objects by unique ID, recursively unescapes child attributes, strips browser noise headers, and maps tokens into {{variables}} inside your browser.',
    previewTitle: 'Client-Side Engine',
    previewTag: '0 Server Calls',
    lines: [
      { kind: 'add', text: '✓ Aligned by "id" · 47% match' },
      { kind: 'add', text: '✓ Unescaped 2 nested JSON children' },
      { kind: 'kw', text: '✓ Extracted {{baseUrl}}, {{userId}}, {{token}}' },
      { kind: 'ctx', text: '✓ Verified SHA-256 + synced split width' },
    ],
  },
  {
    num: '03',
    title: 'Copy clean output — or reload from History',
    desc: 'Export ready-to-paste Bruno/Postman cURL, TypeScript interfaces, or collapsible trees, with your last 10 formatted payloads saved right beside your output.',
    previewTitle: 'Ready to Ship',
    previewTag: 'Synced Workspace',
    lines: [
      { kind: 'kw', text: 'curl -X POST "{{baseUrl}}/v2/users/{{userId}}"' },
      { kind: 'var', text: '  -H "Authorization: Bearer {{token}}"' },
      { kind: 'key', text: '  -d \'{' },
      { kind: 'str', text: '    "meta": { "plan": "{{plan}}" }' },
    ],
  },
]

const PILLARS = [
  {
    num: '01',
    title: '100% Browser-Local',
    desc: 'JSON diffs, Web Crypto hashes, and sandboxed Web Worker scripts never leave your machine.',
  },
  {
    num: '02',
    title: 'Zero Visual Clutter',
    desc: 'Generous whitespace, calm typography, collapsible rails, and synced draggable split panes.',
  },
  {
    num: '03',
    title: '50 Curated Palettes',
    desc: 'Switch Light/Dark and pick from 50 contrast-checked palettes saved across every tool.',
  },
]

/**
 * Animated brand Home page at `/` with scroll-progress bar, layered hero parallax,
 * viewport reveal animations, and a scroll-synced workflow showcase.
 */
function HomePage({ tools, onNavigate, themeSlot }) {
  const shellRef = useRef(null)
  const stepRefs = useRef([])

  const [sceneIdx, setSceneIdx] = useState(0)
  const [workflowIdx, setWorkflowIdx] = useState(0)
  const [isScrolled, setIsScrolled] = useState(false)

  // Cycle hero preview card automatically
  useEffect(() => {
    const timer = setInterval(() => {
      setSceneIdx((prev) => (prev + 1) % DEMO_SCENES.length)
    }, 3400)
    return () => clearInterval(timer)
  }, [])

  // Smooth RAF scroll listener driving CSS scroll progress & hero parallax variables
  useEffect(() => {
    let rafId = null
    const updateScrollVars = () => {
      rafId = null
      const el = shellRef.current
      if (!el) return
      const y = window.scrollY || 0
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      )
      const progress = Math.min(1, Math.max(0, y / maxScroll))
      el.style.setProperty('--scroll-y', `${Math.min(y, 600)}px`)
      el.style.setProperty('--scroll-progress', progress.toFixed(4))
      setIsScrolled(y > 14)
    }

    const onScroll = () => {
      if (rafId !== null) return
      rafId = window.requestAnimationFrame(updateScrollVars)
    }

    updateScrollVars()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  // Viewport reveal observer for below-the-fold cards & sections
  useEffect(() => {
    const root = shellRef.current
    if (!root || typeof IntersectionObserver === 'undefined') return undefined

    const revealNodes = root.querySelectorAll('[data-reveal]')
    const revealObs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-revealed', 'true')
            revealObs.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -16px 0px' },
    )

    revealNodes.forEach((node) => revealObs.observe(node))
    return () => revealObs.disconnect()
  }, [])

  // Scroll-spy observer activating sticky workflow steps smoothly as user scrolls
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined

    const stepObs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-step-idx'))
            if (Number.isFinite(idx)) {
              setWorkflowIdx(idx)
            }
          }
        }
      },
      { threshold: 0.45, rootMargin: '-22% 0px -35% 0px' },
    )

    stepRefs.current.forEach((node) => {
      if (node) stepObs.observe(node)
    })
    return () => stepObs.disconnect()
  }, [])

  const activeScene = DEMO_SCENES[sceneIdx]
  const activeWorkflow = WORKFLOW_STEPS[workflowIdx] || WORKFLOW_STEPS[0]

  const handleLinkClick = (e, tool) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return
    }
    e.preventDefault()
    onNavigate(tool)
  }

  const primaryTool = tools[0]
  const formatterTool = tools.find((t) => t.id === 'formatter') || tools[1]
  const curlTool = tools.find((t) => t.id === 'bruno') || tools[tools.length - 1]

  return (
    <div ref={shellRef} className="home-shell">
      <div className="home-bg-backdrop" aria-hidden="true">
        <div className="home-ambient-grid" />
        <div className="home-bg-orb orb-top-right" />
        <div className="home-bg-orb orb-mid-left" />
        <div className="home-bg-orb orb-bottom-right" />
        <span className="home-bg-brace brace-left">{'{'}</span>
        <span className="home-bg-brace brace-right">{'}'}</span>
        <div className="home-bg-ring ring-right" />
        <div className="home-bg-ring ring-left" />
      </div>

      <header className={`home-topbar ${isScrolled ? 'is-scrolled' : ''}`}>
        <a
          href="/"
          className="home-brand-link"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
              return
            }
            e.preventDefault()
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        >
          <AnimatedJsonMascot mode="logo" compact />
          <span className="home-brand-name">JsonDev</span>
          <span className="home-local-pill">Browser-local suite</span>
        </a>

        <div className="home-topbar-actions">
          {themeSlot}
          <a
            href={primaryTool.path}
            className="btn-solid home-top-cta"
            onClick={(e) => handleLinkClick(e, primaryTool)}
          >
            Open Workspace →
          </a>
        </div>
        <div className="home-scroll-track" aria-hidden="true">
          <div className="home-scroll-fill" />
        </div>
      </header>

      <main className="home-main">
        <section className="home-hero" aria-labelledby="home-hero-title">
          <div className="home-hero-copy">
            <span className="home-eyebrow">
              <span className="home-live-dot" aria-hidden="true" />
              FREE · NO ADS · ZERO SERVER UPLOADS
            </span>
            <h1 id="home-hero-title" className="home-hero-title">
              Quiet, fast tools for{' '}
              <span className="home-hero-accent">everyday</span> developer craft.
            </h1>
            <p className="home-hero-lead">
              Compare API payloads by unique ID, auto-unescape nested JSON logs,
              run JavaScript in an isolated Web Worker, inspect JWTs &amp; hashes,
              and turn raw cURL into parameterized <code>{'{{env}}'}</code>{' '}
              requests — all inside one calm workspace.
            </p>

            <div className="home-cta-row">
              <a
                href={primaryTool.path}
                className="btn-solid home-cta-primary"
                onClick={(e) => handleLinkClick(e, primaryTool)}
              >
                Launch JSON Compare →
              </a>
              <a
                href={formatterTool.path}
                className="btn-ghost home-cta-secondary"
                onClick={(e) => handleLinkClick(e, formatterTool)}
              >
                JSON Formatter
              </a>
              <a
                href={curlTool.path}
                className="btn-ghost home-cta-secondary"
                onClick={(e) => handleLinkClick(e, curlTool)}
              >
                cURL {'{{env}}'}
              </a>
            </div>

            <div className="home-stats-strip">
              <span>
                <strong>{tools.length}</strong> focused tools
              </span>
              <span className="home-dot-sep" aria-hidden="true">
                ·
              </span>
              <span>
                <strong>50</strong> Light &amp; Dark palettes
              </span>
              <span className="home-dot-sep" aria-hidden="true">
                ·
              </span>
              <span>
                <strong>0</strong> tracking scripts
              </span>
            </div>
          </div>

          <div className="home-hero-stage">
            <div className="home-stage-glow" aria-hidden="true" />
            <div className="home-orbit-ring home-orbit-outer" aria-hidden="true" />
            <div className="home-orbit-ring home-orbit-inner" aria-hidden="true" />

            <span className="home-float-chip chip-tl" aria-hidden="true">
              {'{ ... }'}
            </span>
            <span className="home-float-chip chip-tr" aria-hidden="true">
              {'{{env}}'}
            </span>
            <span className="home-float-chip chip-mr" aria-hidden="true">
              SHA-256
            </span>

            <div className="home-mascot-hero">
              <AnimatedJsonMascot mode="logo" size="lg" />
            </div>

            <div className="home-preview-card" key={activeScene.id}>
              <div className="home-preview-bar">
                <span className="home-preview-title">{activeScene.label}</span>
                <span className="home-preview-badge">{activeScene.badge}</span>
              </div>
              <div className="home-preview-code">
                {activeScene.lines.map((line, i) => (
                  <div
                    key={i}
                    className={`home-preview-line is-${line.kind}`}
                  >
                    <code>{line.text}</code>
                  </div>
                ))}
              </div>
              <div className="home-preview-dots">
                {DEMO_SCENES.map((scene, idx) => (
                  <button
                    key={scene.id}
                    type="button"
                    className={`home-scene-pill ${idx === sceneIdx ? 'is-active' : ''}`}
                    onClick={() => setSceneIdx(idx)}
                  >
                    {scene.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section
          className="home-tools-section"
          aria-labelledby="home-tools-heading"
        >
          <div className="home-section-head" data-reveal>
            <span className="home-section-kicker">THE SUITE</span>
            <h2 id="home-tools-heading">
              {tools.length} everyday tools. One calm workspace.
            </h2>
            <p>
              Pick any tool below to open its full split-pane workspace. Input widths,
              local history, and theme palettes stay synced automatically.
            </p>
          </div>

          <div className="home-tool-grid">
            {tools.map((tool, index) => (
              <a
                key={tool.id}
                href={tool.path}
                data-reveal
                className="home-tool-card"
                style={{ '--card-delay': `${index * 65}ms` }}
                onClick={(e) => handleLinkClick(e, tool)}
              >
                <div className="home-tool-card-top">
                  <span className="home-tool-icon-box">{tool.icon}</span>
                  <div className="home-tool-card-meta">
                    <span className="home-tool-route">{tool.path}</span>
                    <span className="home-tool-num">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                </div>
                <h3 className="home-tool-name">{tool.name}</h3>
                <p className="home-tool-desc">{tool.homeSummary}</p>
                <div className="home-tool-footer">
                  <div className="home-tool-tags">
                    {(tool.homeTags || []).map((tag) => (
                      <span key={tag} className="home-tag-pill">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span className="home-tool-go">Open →</span>
                </div>
              </a>
            ))}
          </div>
        </section>

        <section
          className="home-workflow-section"
          aria-labelledby="home-workflow-heading"
        >
          <div className="home-section-head" data-reveal>
            <span className="home-section-kicker">BUILT FOR SPEED</span>
            <h2 id="home-workflow-heading">From messy logs to clean payloads in seconds.</h2>
            <p>
              Scroll through the flow — everything runs instantaneously in memory.
            </p>
          </div>

          <div className="home-workflow-grid">
            <div className="home-workflow-steps">
              {WORKFLOW_STEPS.map((step, idx) => {
                const isActive = idx === workflowIdx
                return (
                  <button
                    key={step.num}
                    ref={(el) => {
                      stepRefs.current[idx] = el
                    }}
                    type="button"
                    data-step-idx={idx}
                    data-reveal
                    className={`home-workflow-step ${isActive ? 'is-active' : ''}`}
                    style={{ '--card-delay': `${idx * 70}ms` }}
                    onClick={() => setWorkflowIdx(idx)}
                  >
                    <div className="home-step-top">
                      <span className="home-step-num">{step.num}</span>
                      <h3>{step.title}</h3>
                    </div>
                    <p>{step.desc}</p>
                  </button>
                )
              })}
            </div>

            <div className="home-workflow-sticky" data-reveal>
              <div className="home-workflow-monitor" key={activeWorkflow.num}>
                <div className="home-preview-bar">
                  <span className="home-preview-title">
                    Step {activeWorkflow.num} · {activeWorkflow.previewTitle}
                  </span>
                  <span className="home-preview-badge">
                    {activeWorkflow.previewTag}
                  </span>
                </div>
                <div className="home-preview-code home-workflow-code">
                  {activeWorkflow.lines.map((line, i) => (
                    <div
                      key={i}
                      className={`home-preview-line is-${line.kind}`}
                    >
                      <code>{line.text}</code>
                    </div>
                  ))}
                </div>
                <div className="home-workflow-progress">
                  {WORKFLOW_STEPS.map((s, idx) => (
                    <span
                      key={s.num}
                      className={`home-progress-seg ${idx <= workflowIdx ? 'is-filled' : ''}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="home-pillars" aria-label="Design philosophy">
          {PILLARS.map((pillar, idx) => (
            <div
              key={pillar.title}
              data-reveal
              className="home-pillar-card"
              style={{ '--card-delay': `${idx * 70}ms` }}
            >
              <span className="home-pillar-num">{pillar.num}</span>
              <h3>{pillar.title}</h3>
              <p>{pillar.desc}</p>
            </div>
          ))}
        </section>

        <section className="home-closing-band" data-reveal aria-label="Launch workspace">
          <div className="home-closing-copy">
            <AnimatedJsonMascot mode="happy" compact />
            <div>
              <h2>Ready for your next debug session?</h2>
              <p>No sign-up. No cookies. Pick a tool and start pasting immediately.</p>
            </div>
          </div>
          <div className="home-cta-row">
            <a
              href={primaryTool.path}
              className="btn-solid home-cta-primary"
              onClick={(e) => handleLinkClick(e, primaryTool)}
            >
              Open JSON Compare →
            </a>
            <a
              href={curlTool.path}
              className="btn-ghost home-cta-secondary"
              onClick={(e) => handleLinkClick(e, curlTool)}
            >
              Try cURL {'{{env}}'}
            </a>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <span>JsonDev · Built for clean everyday engineering workflows</span>
        <div className="home-footer-links">
          <a
            href="https://github.com/sahil981/quietbrace"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
          <a
            href={primaryTool.path}
            onClick={(e) => handleLinkClick(e, primaryTool)}
          >
            Open App
          </a>
        </div>
      </footer>
    </div>
  )
}

export default HomePage
