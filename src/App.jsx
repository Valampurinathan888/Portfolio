import { useEffect, useRef, useState } from 'react'
import Scene from './components/Scene.jsx'
import { profile, roles, stats, skills, jobs, projects } from './data.js'

function Reveal({ children, className = '' }) {
  const r = useRef(null)
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { r.current.classList.add('in'); o.disconnect() } }, { threshold: 0.12 })
    o.observe(r.current); return () => o.disconnect()
  }, [])
  return <div ref={r} className={'reveal ' + className}>{children}</div>
}

function Tilt({ children, className = '' }) {
  const ref = useRef(null)
  const move = (e) => {
    const b = ref.current.getBoundingClientRect()
    const x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5
    ref.current.style.transform = `perspective(800px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`
  }
  return <div ref={ref} onMouseMove={move} onMouseLeave={() => (ref.current.style.transform = '')} className={'tilt ' + className}>{children}</div>
}

function Count({ n, s }) {
  const [v, setV] = useState(0), r = useRef(null)
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      o.disconnect(); const t0 = performance.now()
      const f = (t) => { const k = Math.min(1, (t - t0) / 1400); setV(Math.round(n * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(f) }
      requestAnimationFrame(f)
    })
    o.observe(r.current); return () => o.disconnect()
  }, [n])
  return <span ref={r}>{v}{s}</span>
}

function Typer() {
  const [i, setI] = useState(0), [txt, setTxt] = useState(''), [del, setDel] = useState(false)
  useEffect(() => {
    const w = roles[i]
    const id = setTimeout(() => {
      if (!del) { setTxt(w.slice(0, txt.length + 1)); if (txt.length + 1 === w.length) setTimeout(() => setDel(true), 1200) }
      else { setTxt(w.slice(0, txt.length - 1)); if (txt.length <= 1) { setDel(false); setI((i + 1) % roles.length) } }
    }, del ? 35 : 75)
    return () => clearTimeout(id)
  }, [txt, del, i])
  return <span className="text-spark">{txt}<span className="caret">|</span></span>
}

const Title = ({ children, sub }) => (
  <div className="mb-10">
    <h2 className="text-4xl md:text-6xl font-bold tracking-tight">{children}</h2>
    {sub && <p className="mt-3 text-steel max-w-xl">{sub}</p>}
  </div>
)

export default function App() {
  const [tab, setTab] = useState(Object.keys(projects)[0])
  const nav = [['about', 'Skills'], ['experience', 'Experience'], ['projects', 'Projects'], ['contact', 'Contact']]
  return (
    <>
      <Scene />
      <header className="fixed top-0 inset-x-0 z-30 flex items-center justify-between px-5 md:px-10 py-4 glass !border-x-0 !border-t-0">
        <a href="#top" className="font-mono text-sm tracking-tight">VR<span className="text-spark">/</span>rebar</a>
        <nav className="flex gap-5 text-sm text-steel">{nav.map(([h, l]) => <a key={h} href={'#' + h} className="hover:text-white transition-colors">{l}</a>)}</nav>
      </header>

      <main className="relative z-10">
        <section id="top" className="min-h-screen flex items-center px-5 md:px-10 pt-24 pb-16">
          <div className="max-w-3xl">
            <p className="font-mono text-sm text-cy mb-5">Dubai, UAE · open to UK & UAE roles</p>
            <h1 className="font-bold leading-[.95] tracking-tight text-[clamp(2.4rem,7.5vw,6.2rem)]">
              <span className="block">Valampuri&shy;nathan</span>
              <span className="block outline-text">Rajasekaran</span>
            </h1>
            <p className="mt-6 text-2xl md:text-3xl font-medium"><Typer /></p>
            <p className="mt-5 text-steel max-w-xl text-lg">Steel that fits the first time. I turn structural drawings into clash-free shop drawings, 3D rebar models and bar schedules that fabricators can cut straight from.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#projects" className="px-6 py-3 rounded-full bg-spark text-ink font-bold hover:brightness-110 transition">See my projects</a>
              <a href={'mailto:' + profile.email} className="px-6 py-3 rounded-full glass hover:border-cy transition">Email me</a>
            </div>
            <p className="mt-10 text-xs text-steel/70 font-mono">Move your mouse to tilt the cage. Scroll to orbit it.</p>
          </div>
        </section>

        <section className="px-5 md:px-10 py-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl">
            {stats.map((s) => (
              <Reveal key={s.l}><div className="glass rounded-2xl p-6"><div className="text-5xl font-bold grad"><Count n={s.n} s={s.s} /></div><div className="mt-2 text-sm text-steel">{s.l}</div></div></Reveal>
            ))}
          </div>
        </section>

        <section id="about" className="px-5 md:px-10 py-24">
          <Reveal><Title sub={profile.summary}>What I work with</Title></Reveal>
          <div className="grid md:grid-cols-2 gap-5 max-w-5xl">
            {skills.map((g) => (
              <Reveal key={g.g}>
                <Tilt className="glass rounded-2xl p-6 h-full">
                  <h3 className={'text-xl font-bold mb-4 ' + (g.c === 'cy' ? 'text-cy' : 'text-spark')}>{g.g}</h3>
                  <div className="flex flex-wrap gap-2">{g.i.map((x) => <span key={x} className="px-3 py-1 rounded-full text-sm bg-white/5 border border-white/10">{x}</span>)}</div>
                </Tilt>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="experience" className="px-5 md:px-10 py-24">
          <Reveal><Title sub="From Coimbatore to Abu Dhabi to Dubai, each step added a code, a tool and bigger structures.">Experience</Title></Reveal>
          <ol className="relative max-w-3xl border-l border-spark/40 ml-2 space-y-8">
            {jobs.map((j) => (
              <li key={j.when} className="pl-7 relative">
                <span className="absolute -left-[7px] top-2 w-3.5 h-3.5 rounded-full bg-spark shadow-[0_0_14px_#ff5a1f]" />
                <Reveal>
                  <div className="glass rounded-2xl p-6">
                    <p className="font-mono text-xs text-cy">{j.when}</p>
                    <h3 className="text-2xl font-bold mt-1">{j.role}</h3>
                    <p className="text-steel">{j.co}, {j.loc}</p>
                    <ul className="mt-4 space-y-2 text-[15px] text-slate-300 list-disc pl-5 marker:text-spark">{j.pts.map((p) => <li key={p}>{p}</li>)}</ul>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        <section id="projects" className="px-5 md:px-10 py-24">
          <Reveal><Title sub="Pick a company to see the projects I detailed there.">Projects</Title></Reveal>
          <div role="tablist" className="flex flex-wrap gap-2 mb-6">
            {Object.keys(projects).map((k) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                className={'px-5 py-2 rounded-full text-sm border transition ' + (tab === k ? 'bg-spark text-ink border-spark font-bold' : 'glass hover:border-cy')}>{k}</button>
            ))}
          </div>
          <div key={tab} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 max-w-6xl">
            {projects[tab].map((p) => (
              <Tilt key={p} className="glass rounded-xl px-5 py-4 text-sm hover:border-spark/60"><span className="text-spark mr-2">▪</span>{p}</Tilt>
            ))}
          </div>
        </section>

        <section className="px-5 md:px-10 py-16">
          <Reveal>
            <div className="glass rounded-2xl p-6 max-w-xl">
              <p className="font-mono text-xs text-cy">June 2017 – April 2020</p>
              <h3 className="text-xl font-bold mt-1">Diploma in Civil Engineering, First Class with Distinction</h3>
              <p className="text-steel">Sri Ramakrishna Polytechnic College, Coimbatore, India</p>
            </div>
          </Reveal>
        </section>

        <section id="contact" className="px-5 md:px-10 pt-24 pb-16 min-h-[80vh] flex flex-col justify-center">
          <Reveal>
            <h2 className="text-5xl md:text-8xl font-bold tracking-tight leading-none">Need drawings that <span className="grad">build clean</span>?</h2>
            <p className="mt-5 text-steel max-w-lg">Open to international relocation and UAE-wide roles. UK roles need visa sponsorship. English (professional), Tamil (native). References on request.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={'mailto:' + profile.email} className="px-6 py-3 rounded-full bg-spark text-ink font-bold hover:brightness-110 transition">{profile.email}</a>
              <a href={'tel:' + profile.phone.replace(/\s/g, '')} className="px-6 py-3 rounded-full glass hover:border-cy transition">{profile.phone}</a>

              {profile.linkedin && (
                <a
                  href={/^https?:\/\//i.test(profile.linkedin) ? profile.linkedin : 'https://' + profile.linkedin.replace(/^\/+/, '')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-3 rounded-full glass hover:border-cy transition"
                >
                  LinkedIn
                </a>
              )}            </div>
          </Reveal>
          <p className="mt-20 text-xs text-steel/60 font-mono">© {new Date().getFullYear()} {profile.name}</p>
        </section>
      </main>
    </>
  )
}
