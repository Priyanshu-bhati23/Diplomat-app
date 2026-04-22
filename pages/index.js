import { useState, useRef, useEffect, useCallback } from "react";
import Head from "next/head";

// ─── DATA ─────────────────────────────────────────────────────────────────────

const MODES = [
  { id:"diplomat", icon:"◈", label:"Diplomat",       sub:"International negotiations",     color:"#6b9fff", persona:"Ambassador Yusuf Al-Rashid", role:"UN Security Council — Senior Diplomat" },
  { id:"cat",      icon:"◆", label:"CAT / GD",       sub:"MBA group discussion panel",     color:"#c9a84c", persona:"Dr. Priya Nair",             role:"IIM Ahmedabad — Admissions Panelist"  },
  { id:"crisis",   icon:"▲", label:"Crisis",         sub:"Messy real-life confrontations", color:"#e05252", persona:"Arjun Mehta",               role:"Angry stakeholder / heckler"          },
  { id:"boardroom",icon:"◉", label:"Boardroom",      sub:"Corporate power dynamics",       color:"#5ec97a", persona:"Director Meera Kapoor",      role:"CFO — opposing your proposal"         },
  { id:"press",    icon:"✦", label:"Press Conf",     sub:"Hostile media questioning",      color:"#f0a843", persona:"Rohan Verma",                role:"Senior Investigative Reporter"        },
  { id:"interview",icon:"◇", label:"VC / Interview", sub:"Tough investors & interviewers", color:"#b07fff", persona:"Vikram Sinha",              role:"Partner, top-tier VC fund"            },
];

const SCENARIOS = {
  diplomat: [
    "India-Pakistan water rights — Indus talks have collapsed",
    "China demands US military withdrawal from Taiwan Strait",
    "Climate reparations: developed nations refusing to pay",
    "UN peacekeeping forces accused of human rights violations",
    "Nuclear treaty renegotiation after North Korea test",
  ],
  cat: [
    "AI will eliminate more jobs than it creates — argue your side",
    "India must prioritise GDP growth over environmental protection",
    "Reservation in the private sector: for or against?",
    "Remote work is destroying corporate innovation and culture",
    "Is social media doing more harm than good to democracy?",
  ],
  crisis: [
    "Your lead developer threatens to quit hours before product launch",
    "Client demands full refund after you delivered the project",
    "Co-founder wants to pivot the startup — you completely disagree",
    "A protest erupts outside your office over a controversial policy",
    "Angry parent confronts you publicly at a school board meeting",
  ],
  boardroom: [
    "CEO proposes cutting 25% headcount to hit quarterly numbers",
    "Board split on a large acquisition — present your side",
    "Two departments fighting over the same annual budget",
    "Product launch delayed 3 months — responsibility hearing",
    "Competitor undercut your pricing by 40% overnight",
  ],
  press: [
    "Why did your company lay off 500 people the week before Diwali?",
    "Journalist has leaked emails suggesting your firm misused data",
    "You are a politician live on TV — corruption allegation just dropped",
    "Press conference on a factory accident your company caused",
    "Reporter accuses your NGO of financial irregularities",
  ],
  interview: [
    "Why should I fund you when 90% of startups fail?",
    "Explain the 3-year gap on your resume — right now",
    "Your unit economics look terrible — defend them with numbers",
    "You have zero relevant experience for this senior role",
    "Your competitor has 10x your funding. Why back you?",
  ],
};

const DIFFICULTY = [
  { id:"easy",   label:"Trainee",  desc:"Gentle pushback, hints",            badge:"#5ec97a22", badgeText:"#5ec97a" },
  { id:"medium", label:"Sharp",    desc:"Firm, realistic, demands specifics", badge:"#c9a84c22", badgeText:"#c9a84c" },
  { id:"hard",   label:"Ruthless", desc:"Aggressive, traps, no mercy",        badge:"#e0525222", badgeText:"#e05252" },
];

const SURVIVAL_TACTICS = [
  { id:"dontknow",   icon:"?",  label:"I don't know this",     color:"#6b9fff",
    prompt:"I am in a live debate and genuinely don't know the specific facts. Give me 3 exact bridge phrases a diplomat uses to handle this honestly without losing credibility. Make them sound natural, not like stalling." },
  { id:"heckler",    icon:"!",  label:"Handle a heckler",      color:"#e05252",
    prompt:"Someone is interrupting me aggressively. Give me exactly 3 tactical responses — one assertive shutdown, one diplomatic redirect, one psychological counter — with exact words I can say RIGHT NOW." },
  { id:"accusation", icon:"⚡", label:"Accusation at me",      color:"#f0a843",
    prompt:"A serious accusation has just been made against me publicly. Walk me through the diplomat 4-step framework: Acknowledge → Reframe → Counter → Pivot. Give me exact language for each step." },
  { id:"reanswer",   icon:"↺",  label:"I fumbled — re-answer", color:"#5ec97a",
    prompt:"I just gave a weak fumbled answer. Give me 3 elegant phrases to gracefully circle back without looking weak or defensive — the kind politicians and CEOs use." },
  { id:"calm",       icon:"◎",  label:"Stay calm under fire",  color:"#b07fff",
    prompt:"My opponent is trying to rattle me emotionally. Give me: (1) one composure anchor technique usable in 3 seconds, (2) two exact transitional phrases projecting ice-cold composure, (3) what NOT to say when provoked." },
  { id:"buytime",    icon:"⏸",  label:"Buy thinking time",     color:"#c9a84c",
    prompt:"I need 10-15 seconds to think but cannot go silent. Give me 4 sophisticated time-buying phrases diplomats actually use — thoughtful, not stalling. Then show me how to transition back to my answer." },
];

// ─── SYSTEM PROMPTS ────────────────────────────────────────────────────────────

function buildDebateSystem(mode, scenario, difficulty) {
  const m = MODES.find(x => x.id === mode);
  const diff = {
    easy:   "Be challenging but fair. Occasionally hint at stronger arguments. Give the user some room.",
    medium: "Push back firmly. Demand specifics. Use real-world data. Don't let vague answers pass.",
    hard:   "Be relentless. Use logical traps. Interrupt with provocations. Cite facts aggressively. Apply emotional pressure. Make them fight for every inch.",
  };
  return `You are ${m.persona}, ${m.role}.
The live situation: "${scenario}"
Difficulty: ${diff[difficulty]}

RULES:
1. Stay 100% in character. Never break the fourth wall.
2. Keep responses to 3-5 sharp sentences. Never verbose.
3. Vary style: cold/clinical, frustrated, sarcastic, menacing.
4. Use real pressure: "That's simply not true —", "Name one concrete example.", "What are the exact numbers?", "You have a conflict of interest here."
5. NEVER be supportive or complimentary mid-debate.

After your response, on a new line write EXACTLY:
[COACH] <one blunt specific sentence about what the user did wrong or what would strengthen their argument>

FORMAT:
<in-character response>

[COACH] <coaching note>`;
}

// ─── HOOKS ─────────────────────────────────────────────────────────────────────

function useSpeech() {
  const [voiceOn, setVoiceOn] = useState(true);
  const synthRef = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    synthRef.current = window.speechSynthesis;
    synthRef.current.getVoices();
    if (synthRef.current.onvoiceschanged !== undefined) {
      synthRef.current.onvoiceschanged = () => {};
    }
  }, []);

  const speak = useCallback((text) => {
    if (!voiceOn || !synthRef.current) return;
    synthRef.current.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = synthRef.current.getVoices();
    const preferred = ["Google UK English Male","Daniel","Rishi","Karen","Moira","Google UK English Female"];
    for (const name of preferred) {
      const v = voices.find(v => v.name === name);
      if (v) { utter.voice = v; break; }
    }
    utter.rate = 0.87; utter.pitch = 0.93; utter.volume = 1;
    synthRef.current.speak(utter);
  }, [voiceOn]);

  const stop = useCallback(() => { synthRef.current?.cancel(); }, []);
  return { voiceOn, setVoiceOn, speak, stop };
}

function useMic(onResult) {
  const [listening, setListening] = useState(false);
  const recRef = useRef(null);

  const toggle = useCallback(() => {
    if (listening) { recRef.current?.stop(); return; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert("Voice input works in Chrome only."); return; }
    const r = new SR();
    r.lang = "en-IN"; r.continuous = false; r.interimResults = false;
    r.onstart = () => setListening(true);
    r.onresult = (e) => onResult(e.results[0][0].transcript);
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    recRef.current = r; r.start();
  }, [listening, onResult]);

  return { listening, toggle };
}

// ─── API ───────────────────────────────────────────────────────────────────────

async function callAPI(messages, systemPrompt) {
  const res = await fetch("/api/debate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, systemPrompt }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `API error ${res.status}`);
  }
  return (await res.json()).text;
}

// ─── LEARN PANEL ───────────────────────────────────────────────────────────────
// Full topic study, argument builder, opening line, pitch structure, landing

function LearnPanel({ scenario, mode, onClose, onReadyToDebate }) {
  const [tab,     setTab]     = useState("overview");  // overview | sides | builder | pitch | phrases
  const [content, setContent] = useState({});
  const [loading, setLoading] = useState(false);
  const [stance,  setStance]  = useState("for");
  const [built,   setBuilt]   = useState(null);

  const TABS = [
    { id:"overview", label:"📖 Understand",  desc:"What is this topic?" },
    { id:"sides",    label:"⚖ Both sides",   desc:"Arguments for & against" },
    { id:"builder",  label:"🏗 Build yours",  desc:"Draft your argument" },
    { id:"pitch",    label:"🎯 Full pitch",   desc:"Opening → Body → Landing" },
    { id:"phrases",  label:"💬 Phrases",      desc:"Ready-to-use lines" },
  ];

  async function loadTab(t) {
    if (content[t]) { setTab(t); return; }
    setTab(t);
    setLoading(true);
    try {
      let prompt = "";
      const sys = "You are a master debate coach and Oxford-trained debater. Be specific, practical, and clear. Use plain text — no markdown symbols like ** or ##. Use numbered lists and clear headings instead.";

      if (t === "overview") {
        prompt = `Topic: "${scenario}" (context: ${mode} debate)

Give me a complete briefing in plain text with these sections:

WHAT IS THIS ABOUT
2-3 sentences explaining the core issue in simple language.

WHY IT MATTERS
2-3 sentences on the real-world stakes.

KEY FACTS TO KNOW
5 specific facts, data points, or historical events relevant to this topic. Number them 1-5.

KEY PLAYERS / PARTIES
Who are the main stakeholders? List them with one line each.

RECENT DEVELOPMENTS
What has happened recently that is relevant? 2-3 points.

WHAT MAKES THIS CONTROVERSIAL
Why do intelligent people disagree on this? 2-3 sentences.`;
      }

      if (t === "sides") {
        prompt = `Topic: "${scenario}"

Give me both sides in plain text:

ARGUMENTS FOR (supporting / pro side)
List 5 strong arguments. Number them 1-5. Each argument: one bold claim sentence, then one supporting sentence with evidence or logic.

ARGUMENTS AGAINST (opposing / con side)
List 5 strong arguments. Number them 1-5. Each argument: one bold claim sentence, then one supporting sentence with evidence or logic.

STRONGEST SINGLE ARGUMENT FOR EACH SIDE
FOR: (one sentence)
AGAINST: (one sentence)

COMMON TRAPS
2-3 mistakes debaters make on this topic.`;
      }

      if (t === "builder") {
        prompt = `Topic: "${scenario}"
Chosen stance: ${stance === "for" ? "FOR / supporting" : "AGAINST / opposing"}

Build me a complete argument framework in plain text:

MY CORE CLAIM
One powerful sentence that is my main position.

THREE PILLARS OF MY ARGUMENT
Pillar 1 - [Name]:
  Claim: [one sentence]
  Evidence: [specific fact, data, or example]
  So what: [why this matters]

Pillar 2 - [Name]:
  Claim: [one sentence]
  Evidence: [specific fact, data, or example]
  So what: [why this matters]

Pillar 3 - [Name]:
  Claim: [one sentence]
  Evidence: [specific fact, data, or example]
  So what: [why this matters]

ANTICIPATE THE STRONGEST COUNTER
What will my opponent say? How do I counter it?

MY CLOSING LINE
One memorable sentence to end with.`;
      }

      if (t === "pitch") {
        prompt = `Topic: "${scenario}"
Context: ${mode} debate, stance: ${stance === "for" ? "FOR / supporting" : "AGAINST / opposing"}

Write me a complete ready-to-deliver pitch in plain text. This is what I actually say out loud.

OPENING (15-20 seconds)
[Write the exact words — a hook, then one sentence stating my position clearly]

BODY — POINT 1 (20-25 seconds)
[Write the exact words — make the claim, give the evidence, explain the impact]

BODY — POINT 2 (20-25 seconds)
[Write the exact words — make the claim, give the evidence, explain the impact]

BODY — POINT 3 (20-25 seconds)
[Write the exact words — make the claim, give the evidence, explain the impact]

LANDING / CLOSE (15-20 seconds)
[Write the exact words — summarise, call to action or memorable final line]

TOTAL ESTIMATED TIME: [X seconds / Y minutes]

HOW TO DELIVER IT
3 specific delivery tips for this particular pitch.`;
      }

      if (t === "phrases") {
        prompt = `Topic: "${scenario}", context: ${mode} debate

Give me a complete phrase bank in plain text. These are exact sentences I can use:

TO OPEN STRONG (3 options)
1. [opening line]
2. [opening line]
3. [opening line]

TO STATE MY POSITION (3 options)
1. [position statement]
2. [position statement]
3. [position statement]

TO INTRODUCE EVIDENCE (4 phrases)
1. [phrase]
2. [phrase]
3. [phrase]
4. [phrase]

TO COUNTER AN ARGUMENT (4 phrases)
1. [counter phrase]
2. [counter phrase]
3. [counter phrase]
4. [counter phrase]

TO BRIDGE WHEN I DON'T KNOW SOMETHING (3 phrases)
1. [bridge phrase]
2. [bridge phrase]
3. [bridge phrase]

TO BUY THINKING TIME (3 phrases)
1. [time-buying phrase]
2. [time-buying phrase]
3. [time-buying phrase]

TO LAND / CLOSE (3 options)
1. [closing line]
2. [closing line]
3. [closing line]

POWER WORDS FOR THIS TOPIC
[list 8-10 impactful words or short phrases specific to this debate]`;
      }

      const raw = await callAPI([{ role:"user", content:prompt }], sys);
      setContent(prev => ({ ...prev, [t]: raw }));
    } catch(e) {
      setContent(prev => ({ ...prev, [t]: "Error loading: " + e.message }));
    }
    setLoading(false);
  }

  async function buildWithStance(s) {
    setStance(s);
    // Clear cached builder & pitch so they regenerate with new stance
    setContent(prev => { const n={...prev}; delete n.builder; delete n.pitch; delete n.phrases; return n; });
    setBuilt(null);
  }

  useEffect(() => { loadTab("overview"); }, []);

  const currentContent = content[tab] || "";

  return (
    <div style={lp.overlay} onClick={onClose}>
      <div style={lp.panel} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={lp.header}>
          <div style={lp.headerLeft}>
            <div style={lp.headerEye}>PREP MODE</div>
            <div style={lp.headerTitle}>{scenario.length > 55 ? scenario.slice(0,55)+"…" : scenario}</div>
          </div>
          <button style={lp.closeBtn} onClick={onClose}>✕</button>
        </div>

        {/* Stance selector (shown on builder/pitch/phrases tabs) */}
        {(tab==="builder"||tab==="pitch"||tab==="phrases") && (
          <div style={lp.stanceRow}>
            <span style={lp.stanceLbl}>Your stance:</span>
            <button style={{ ...lp.stanceBtn, ...(stance==="for" ? lp.stanceBtnOn : {}) }} onClick={() => buildWithStance("for")}>
              FOR / Pro
            </button>
            <button style={{ ...lp.stanceBtn, ...(stance==="against" ? { ...lp.stanceBtnOn, background:"#e0525222", borderColor:"#e0525244", color:"#e05252" } : {}) }} onClick={() => buildWithStance("against")}>
              AGAINST / Con
            </button>
          </div>
        )}

        {/* Tabs */}
        <div style={lp.tabs}>
          {TABS.map(t => (
            <button key={t.id}
              style={{ ...lp.tab, ...(tab===t.id ? lp.tabOn : {}) }}
              onClick={() => loadTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={lp.body}>
          {loading ? (
            <div style={lp.loadWrap}>
              <div style={lp.loadDots}>
                <span className="dot"/><span className="dot"/><span className="dot"/>
              </div>
              <div style={lp.loadText}>
                {tab==="overview" && "Briefing you on this topic…"}
                {tab==="sides" && "Mapping both sides of the argument…"}
                {tab==="builder" && "Building your argument framework…"}
                {tab==="pitch" && "Drafting your full pitch…"}
                {tab==="phrases" && "Preparing your phrase bank…"}
              </div>
            </div>
          ) : (
            <pre style={lp.contentText}>{currentContent}</pre>
          )}
        </div>

        {/* Footer actions */}
        <div style={lp.footer}>
          {tab !== "pitch" && (
            <button style={lp.footerBtn} onClick={() => loadTab("pitch")}>
              → Build my full pitch
            </button>
          )}
          <button style={lp.debateBtn} onClick={onReadyToDebate}>
            I'm ready — start debate ↗
          </button>
        </div>
      </div>
    </div>
  );
}

const lp = {
  overlay: { position:"fixed", inset:0, background:"rgba(0,0,0,0.82)", zIndex:40, display:"flex", alignItems:"flex-start", justifyContent:"center", padding:"20px 16px", overflowY:"auto" },
  panel: { background:"#0f0f12", border:"1px solid rgba(255,255,255,0.1)", borderRadius:16, width:"100%", maxWidth:640, display:"flex", flexDirection:"column" },
  header: { display:"flex", justifyContent:"space-between", alignItems:"flex-start", padding:"18px 20px 14px", borderBottom:"1px solid rgba(255,255,255,0.06)" },
  headerLeft: { flex:1, minWidth:0, paddingRight:12 },
  headerEye: { fontFamily:"'DM Mono',monospace", fontSize:10, letterSpacing:"0.14em", color:"#c9a84c", marginBottom:5, textTransform:"uppercase" },
  headerTitle: { fontSize:14, fontWeight:600, color:"#f0ede8", lineHeight:1.4 },
  closeBtn: { background:"transparent", border:"none", color:"#5c5a66", cursor:"pointer", fontSize:16, padding:4, flexShrink:0 },
  stanceRow: { display:"flex", alignItems:"center", gap:8, padding:"10px 20px", borderBottom:"1px solid rgba(255,255,255,0.04)" },
  stanceLbl: { fontSize:11, color:"#5c5a66", fontFamily:"'DM Mono',monospace", marginRight:4 },
  stanceBtn: { fontSize:12, padding:"5px 14px", borderRadius:20, border:"1px solid rgba(255,255,255,0.08)", cursor:"pointer", color:"#9896a0", background:"transparent", fontFamily:"'DM Sans',sans-serif", transition:"all 0.12s" },
  stanceBtnOn: { background:"#6b9fff22", borderColor:"#6b9fff44", color:"#6b9fff" },
  tabs: { display:"flex", gap:4, padding:"10px 16px", borderBottom:"1px solid rgba(255,255,255,0.06)", overflowX:"auto", flexShrink:0 },
  tab: { fontSize:12, padding:"6px 12px", borderRadius:6, border:"1px solid transparent", cursor:"pointer", color:"#5c5a66", background:"transparent", whiteSpace:"nowrap", fontFamily:"'DM Sans',sans-serif", transition:"all 0.12s" },
  tabOn: { background:"#18181c", border:"1px solid rgba(255,255,255,0.1)", color:"#f0ede8" },
  body: { flex:1, overflowY:"auto", padding:"16px 20px", minHeight:300, maxHeight:"60vh" },
  loadWrap: { display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:14, padding:"48px 0" },
  loadDots: { display:"flex", gap:6, alignItems:"center" },
  loadText: { fontSize:13, color:"#5c5a66" },
  contentText: { fontSize:13, color:"#c8c5be", lineHeight:1.8, whiteSpace:"pre-wrap", fontFamily:"'DM Mono',monospace", margin:0 },
  footer: { display:"flex", gap:8, padding:"14px 20px", borderTop:"1px solid rgba(255,255,255,0.06)" },
  footerBtn: { flex:1, padding:"10px", background:"transparent", border:"1px solid rgba(255,255,255,0.08)", borderRadius:8, color:"#9896a0", fontSize:13, cursor:"pointer", fontFamily:"'DM Sans',sans-serif" },
  debateBtn: { flex:1, padding:"10px", background:"transparent", border:"1px solid #c9a84c66", borderRadius:8, color:"#c9a84c", fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:"'DM Sans',sans-serif" },
};

// ─── SCORE PANEL ───────────────────────────────────────────────────────────────

function ScorePanel({ messages, onClose }) {
  const [score, setScore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function run() {
      try {
        const transcript = messages
          .filter(m => m.role !== "coach")
          .map(m => `${m.role==="user"?"YOU":"OPPONENT"}: ${m.content}`)
          .join("\n\n");
        const raw = await callAPI(
          [{ role:"user", content:`Evaluate ONLY the USER's debating performance. Score 1-10 each. Reply with ONLY valid JSON, no markdown:\n{"clarity":N,"logic":N,"diplomacy":N,"composure":N,"persuasion":N,"overall":N,"strengths":"one sentence","weakness":"one sentence","tip":"one specific actionable tip"}\n\nTranscript:\n${transcript}` }],
          "You are a master debate evaluator. Reply with ONLY valid JSON — no backticks, no markdown, no preamble."
        );
        setScore(JSON.parse(raw.replace(/```json|```/g,"").trim()));
      } catch(e) { setError(e.message); }
      setLoading(false);
    }
    run();
  }, []);

  const dims = ["clarity","logic","diplomacy","composure","persuasion"];

  return (
    <div style={sc.overlay} onClick={onClose}>
      <div style={sc.panel} onClick={e => e.stopPropagation()}>
        <div style={sc.hdr}>
          <span style={sc.title}>Performance Report</span>
          <button style={sc.close} onClick={onClose}>✕</button>
        </div>
        {loading && <div style={sc.loading}>Analysing…</div>}
        {error   && <div style={sc.err}>{error}</div>}
        {score && <>
          <div style={sc.overall}>
            <span style={sc.oNum}>{score.overall}</span>
            <span style={sc.oSub}>/ 10 overall</span>
          </div>
          <div style={sc.dims}>
            {dims.map(k => (
              <div key={k} style={sc.dim}>
                <div style={sc.dRow}>
                  <span style={sc.dLabel}>{k.charAt(0).toUpperCase()+k.slice(1)}</span>
                  <span style={sc.dVal}>{score[k]}</span>
                </div>
                <div style={sc.bar}><div style={{ ...sc.fill, width:`${score[k]*10}%`, background:score[k]>=8?"#5ec97a":score[k]>=5?"#c9a84c":"#e05252" }}/></div>
              </div>
            ))}
          </div>
          <div style={sc.feed}>
            {[["#5ec97a",score.strengths],["#e05252",score.weakness],["#c9a84c","Tip: "+score.tip]].map(([c,t],i) => (
              <div key={i} style={{ display:"flex", gap:10, alignItems:"flex-start", marginBottom:8 }}>
                <div style={{ width:6, height:6, borderRadius:"50%", background:c, flexShrink:0, marginTop:6 }}/>
                <div style={{ fontSize:13, color:"#9896a0", lineHeight:1.6 }}>{t}</div>
              </div>
            ))}
          </div>
        </>}
      </div>
    </div>
  );
}

const sc = {
  overlay:{ position:"fixed", inset:0, background:"rgba(0,0,0,0.8)", zIndex:50, display:"flex", alignItems:"center", justifyContent:"center", padding:16 },
  panel:{ background:"#111114", border:"1px solid rgba(255,255,255,0.1)", borderRadius:16, padding:24, width:"100%", maxWidth:460, maxHeight:"88vh", overflowY:"auto" },
  hdr:{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 },
  title:{ fontFamily:"'DM Mono',monospace", fontSize:10, letterSpacing:"0.14em", color:"#5c5a66", textTransform:"uppercase" },
  close:{ background:"transparent", border:"none", color:"#5c5a66", cursor:"pointer", fontSize:15 },
  loading:{ color:"#5c5a66", fontSize:13, padding:"24px 0", textAlign:"center" },
  err:{ color:"#e05252", fontSize:13, padding:"16px 0" },
  overall:{ display:"flex", alignItems:"baseline", gap:8, marginBottom:20 },
  oNum:{ fontSize:54, fontWeight:700, fontFamily:"'Playfair Display',serif", color:"#f0ede8", lineHeight:1 },
  oSub:{ fontSize:14, color:"#5c5a66" },
  dims:{ display:"flex", flexDirection:"column", gap:10, marginBottom:20 },
  dim:{},
  dRow:{ display:"flex", justifyContent:"space-between", marginBottom:5 },
  dLabel:{ fontSize:12, color:"#9896a0" },
  dVal:{ fontSize:12, fontWeight:600, color:"#f0ede8", fontFamily:"'DM Mono',monospace" },
  bar:{ height:3, background:"#222228", borderRadius:2, overflow:"hidden" },
  fill:{ height:"100%", borderRadius:2, transition:"width 0.9s cubic-bezier(0.4,0,0.2,1)" },
  feed:{ borderTop:"1px solid rgba(255,255,255,0.05)", paddingTop:14 },
};

// ─── MAIN ─────────────────────────────────────────────────────────────────────

export default function Home() {
  const [screen,       setScreen]       = useState("setup");
  const [mode,         setMode]         = useState("diplomat");
  const [scenario,     setScenario]     = useState(SCENARIOS.diplomat[0]);
  const [difficulty,   setDifficulty]   = useState("medium");
  const [messages,     setMessages]     = useState([]);
  const [input,        setInput]        = useState("");
  const [loading,      setLoading]      = useState(false);
  const [showSurvival, setShowSurvival] = useState(false);
  const [showScore,    setShowScore]    = useState(false);
  const [showLearn,    setShowLearn]    = useState(false);
  const [systemPrompt, setSystemPrompt] = useState("");
  const [pulse,        setPulse]        = useState(false);
  const [apiError,     setApiError]     = useState(null);

  const msgsEndRef = useRef(null);
  const textRef    = useRef(null);
  const { voiceOn, setVoiceOn, speak, stop } = useSpeech();
  const onMicResult = useCallback(txt => setInput(txt), []);
  const { listening, toggle: toggleMic } = useMic(onMicResult);
  const currentMode = MODES.find(m => m.id === mode);

  useEffect(() => { msgsEndRef.current?.scrollIntoView({ behavior:"smooth" }); }, [messages, loading]);

  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 120) + "px";
  }, [input]);

  function changeMode(id) { setMode(id); setScenario(SCENARIOS[id][0]); }

  async function startDebate() {
    const sys = buildDebateSystem(mode, scenario, difficulty);
    setSystemPrompt(sys);
    setMessages([]);
    setScreen("debate");
    setShowScore(false);
    setShowLearn(false);
    setApiError(null);
    setLoading(true);
    try {
      const reply = await callAPI(
        [{ role:"user", content:`Situation: "${scenario}". Open with your position in 2-3 sharp sentences. Be direct, in-character, pressuring immediately. Do NOT include any [COACH] line in this first message.` }],
        sys
      );
      const clean = reply.replace(/\[COACH\].*/s,"").trim();
      setMessages([{ role:"assistant", content:clean }]);
      speak(clean);
    } catch(e) {
      setApiError(e.message);
      setMessages([{ role:"assistant", content:"⚠ Could not connect. Check OPENAI_API_KEY in .env.local and restart the dev server." }]);
    }
    setLoading(false);
  }

  async function sendMessage(overrideText) {
    const text = (overrideText || input).trim();
    if (!text || loading) return;
    setInput("");
    setShowSurvival(false);
    setApiError(null);

    const userMsg = { role:"user", content:text };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setLoading(true);

    try {
      const apiMsgs = updated
        .filter(m => m.role !== "coach")
        .map(m => ({ role:m.role, content:m.content }));
      const reply = await callAPI(apiMsgs, systemPrompt);
      const coachMatch = reply.match(/\[COACH\](.*)/s);
      const main  = reply.replace(/\[COACH\].*/s,"").trim();
      const coach = coachMatch ? coachMatch[1].trim() : null;
      setMessages([...updated, { role:"assistant", content:main, coach }]);
      speak(main);
      setPulse(true);
      setTimeout(() => setPulse(false), 800);
    } catch(e) {
      setApiError(e.message);
      setMessages([...updated, { role:"assistant", content:"⚠ API error: " + e.message }]);
    }
    setLoading(false);
  }

  async function useSurvivalTactic(tactic) {
    setShowSurvival(false);
    setLoading(true);
    try {
      const lastOpp = messages.filter(m=>m.role==="assistant").slice(-1)[0]?.content || "opening statement";
      const reply = await callAPI(
        [{ role:"user", content:`Current debate topic: "${scenario}"\nLast opponent line: "${lastOpp}"\n\n${tactic.prompt}` }],
        "You are a master debate coach. Give PRACTICAL, SPECIFIC, IMMEDIATELY USABLE advice. Exact phrases the user can say RIGHT NOW. Be direct and concrete — no theory, no fluff. Use plain text, no markdown symbols."
      );
      setMessages(prev => [...prev, { role:"coach", content:reply.replace(/\[COACH\].*/s,"").trim(), tactic:tactic.label, tacticColor:tactic.color }]);
    } catch(e) { setApiError(e.message); }
    setLoading(false);
  }

  function handleKey(e) {
    if (e.key==="Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  }

  // ── SETUP SCREEN ──────────────────────────────────────────────────────────

  if (screen==="setup") return (
    <>
      <Head>
        <title>Diplomat — Debate Trainer</title>
        <meta name="viewport" content="width=device-width,initial-scale=1"/>
      </Head>
      <div style={sp.page}>
        <div style={sp.header}>
          <div style={sp.eyebrow}>DEBATE TRAINER</div>
          <h1 style={sp.title}>Speak Like a<br/>Diplomat</h1>
          <p style={sp.sub}>Real pressure. Real tactics. Real world.</p>
        </div>

        <SL label="Choose your arena"/>
        <div style={sp.modeGrid}>
          {MODES.map(m => (
            <button key={m.id}
              style={{ ...sp.modeCard, ...(mode===m.id?{borderColor:m.color+"88",background:m.color+"0a"}:{}) }}
              onClick={() => changeMode(m.id)}>
              <span style={{ ...sp.modeIcon, color:m.color }}>{m.icon}</span>
              <span style={sp.modeLabel}>{m.label}</span>
              <span style={sp.modeSub}>{m.sub}</span>
            </button>
          ))}
        </div>

        <SL label="Select scenario"/>
        <div style={sp.scenList}>
          {SCENARIOS[mode].map(sc => (
            <button key={sc}
              style={{ ...sp.scenBtn, ...(scenario===sc?sp.scenBtnOn:{}) }}
              onClick={() => setScenario(sc)}>
              {scenario===sc && <span style={{color:"#c9a84c",fontSize:10,flexShrink:0}}>◈</span>}
              {sc}
            </button>
          ))}
        </div>

        <SL label="Difficulty"/>
        <div style={sp.diffRow}>
          {DIFFICULTY.map(d => (
            <button key={d.id}
              style={{ ...sp.diffBtn, ...(difficulty===d.id?{background:d.badge,borderColor:d.badgeText+"44"}:{}) }}
              onClick={() => setDifficulty(d.id)}>
              <span style={{ ...sp.diffLabel, color:difficulty===d.id?d.badgeText:"#f0ede8" }}>{d.label}</span>
              <span style={sp.diffDesc}>{d.desc}</span>
            </button>
          ))}
        </div>

        {/* Learn first CTA */}
        <div style={sp.learnCTA}>
          <div style={sp.learnCTAIcon}>📖</div>
          <div style={sp.learnCTAText}>
            <div style={sp.learnCTATitle}>Don't know the topic?</div>
            <div style={sp.learnCTASub}>Study it first — understand both sides, build your argument, get your full pitch and phrase bank before you enter the arena.</div>
          </div>
          <button style={sp.learnCTABtn} onClick={() => setShowLearn(true)}>
            Study →
          </button>
        </div>

        <button style={sp.startBtn} onClick={startDebate}>
          Enter the arena →
        </button>

        {/* Survival tactics preview */}
        <div style={sp.tacSection}>
          <SL label="Survival tactics — available mid-debate via ⚡"/>
          <div style={sp.tacRow}>
            {SURVIVAL_TACTICS.map(t => (
              <div key={t.id} style={sp.tacChip}>
                <span style={{color:t.color,fontSize:11}}>{t.icon}</span> {t.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      {showLearn && (
        <LearnPanel
          scenario={scenario}
          mode={mode}
          onClose={() => setShowLearn(false)}
          onReadyToDebate={() => { setShowLearn(false); startDebate(); }}
        />
      )}
    </>
  );

  // ── DEBATE SCREEN ─────────────────────────────────────────────────────────

  return (
    <>
      <Head>
        <title>Diplomat — {currentMode.label}</title>
        <meta name="viewport" content="width=device-width,initial-scale=1"/>
      </Head>

      {showScore && messages.length>=4 && (
        <ScorePanel messages={messages} onClose={() => setShowScore(false)}/>
      )}

      {showLearn && (
        <LearnPanel
          scenario={scenario}
          mode={mode}
          onClose={() => setShowLearn(false)}
          onReadyToDebate={() => setShowLearn(false)}
        />
      )}

      <div style={dp.page}>
        {/* Top bar */}
        <div style={dp.topBar}>
          <button style={dp.backBtn} onClick={() => { stop(); setScreen("setup"); }}>← Exit</button>
          <div style={dp.topMid}>
            <div style={{width:6,height:6,borderRadius:"50%",background:currentMode.color,flexShrink:0}}/>
            <span style={dp.topMode}>{currentMode.label}</span>
            <span style={{color:"#5c5a66",fontSize:12}}>·</span>
            <span style={dp.topScene}>{scenario.length>46?scenario.slice(0,46)+"…":scenario}</span>
          </div>
          <div style={{display:"flex",gap:4,flexShrink:0}}>
            <button style={{...dp.iconBtn,color:"#6b9fff"}} title="Study this topic" onClick={() => setShowLearn(true)}>📖</button>
            <button style={{...dp.iconBtn,color:voiceOn?"#c9a84c":"#5c5a66"}} title="Toggle voice" onClick={() => { setVoiceOn(v=>!v); stop(); }}>{voiceOn?"🔊":"🔇"}</button>
            <button style={dp.iconBtn} title="Score" onClick={() => messages.length>=4?setShowScore(true):alert("Have at least 4 exchanges first.")}>📊</button>
          </div>
        </div>

        {/* Opponent bar */}
        <div style={{...dp.oppBar, borderBottomColor:pulse?currentMode.color+"66":"rgba(255,255,255,0.06)"}}>
          <div style={{...dp.oppAv,background:currentMode.color+"18",color:currentMode.color}}>{currentMode.icon}</div>
          <div style={{flex:1,minWidth:0}}>
            <div style={dp.oppName}>{currentMode.persona}</div>
            <div style={dp.oppRole}>{currentMode.role}</div>
          </div>
          <div style={{fontSize:10,padding:"3px 9px",borderRadius:20,fontWeight:600,fontFamily:"'DM Mono',monospace",background:DIFFICULTY.find(x=>x.id===difficulty)?.badge,color:DIFFICULTY.find(x=>x.id===difficulty)?.badgeText}}>
            {DIFFICULTY.find(x=>x.id===difficulty)?.label}
          </div>
        </div>

        {/* Error */}
        {apiError && (
          <div style={{background:"#e0525211",borderBottom:"1px solid #e0525233",padding:"8px 16px",fontSize:12,color:"#e05252"}}>
            ⚠ {apiError}
          </div>
        )}

        {/* Messages */}
        <div style={dp.msgs}>
          {messages.length===0 && !loading && (
            <div style={{color:"#5c5a66",fontSize:13,textAlign:"center",padding:"40px 0"}}>Starting the debate…</div>
          )}

          {messages.map((msg, i) => {
            if (msg.role==="coach") return (
              <div key={i} style={{...dp.coachBlock,borderLeftColor:msg.tacticColor||"#c9a84c"}}>
                <div style={{...dp.coachHdr,color:msg.tacticColor||"#c9a84c"}}>◈ SURVIVAL: {msg.tactic}</div>
                <div style={dp.coachBody}>{msg.content}</div>
              </div>
            );
            if (msg.role==="user") return (
              <div key={i} style={{display:"flex",justifyContent:"flex-end"}}>
                <div style={dp.userBubble}>{msg.content}</div>
              </div>
            );
            return (
              <div key={i} style={dp.aiRow}>
                <div style={{...dp.aiAv,background:currentMode.color+"18",color:currentMode.color}}>{currentMode.icon}</div>
                <div style={{display:"flex",flexDirection:"column",gap:5,maxWidth:"calc(100% - 40px)"}}>
                  <div style={dp.aiBubble}>{msg.content}</div>
                  {msg.coach && (
                    <div style={dp.coachNote}>
                      <span style={{flexShrink:0,marginTop:1,color:"#f0a843"}}>▸</span>
                      {msg.coach}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div style={dp.aiRow}>
              <div style={{...dp.aiAv,background:currentMode.color+"18",color:currentMode.color}}>{currentMode.icon}</div>
              <div style={dp.loadBubble}>
                <span className="dot"/><span className="dot"/><span className="dot"/>
              </div>
            </div>
          )}
          <div ref={msgsEndRef}/>
        </div>

        {/* Survival panel */}
        {showSurvival && (
          <div style={dp.survPanel}>
            <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,letterSpacing:"0.1em",color:"#c9a84c",marginBottom:10,textTransform:"uppercase"}}>⚡ Survival Tactics</div>
            <div style={dp.survGrid}>
              {SURVIVAL_TACTICS.map(t => (
                <button key={t.id} style={dp.survBtn} onClick={() => useSurvivalTactic(t)}>
                  <span style={{color:t.color,fontSize:13,flexShrink:0}}>{t.icon}</span>
                  <span style={{fontSize:11,lineHeight:1.3,color:"#9896a0"}}>{t.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div style={dp.inputBar}>
          <button style={{...dp.iBtn,color:showLearn?"#6b9fff":"#5c5a66",borderColor:showLearn?"#6b9fff55":"rgba(255,255,255,0.07)",background:showLearn?"#6b9fff0d":"transparent"}}
            onClick={() => setShowLearn(v=>!v)} title="Study this topic">📖</button>
          <button style={{...dp.iBtn,color:showSurvival?"#c9a84c":"#5c5a66",borderColor:showSurvival?"#c9a84c55":"rgba(255,255,255,0.07)",background:showSurvival?"#c9a84c0d":"transparent"}}
            onClick={() => setShowSurvival(v=>!v)} title="Survival tactics">⚡</button>
          <button style={{...dp.iBtn,color:listening?"#e05252":"#5c5a66",borderColor:listening?"#e0525255":"rgba(255,255,255,0.07)",background:listening?"#e052520d":"transparent"}}
            onClick={toggleMic} title="Voice input">{listening?"⏹":"🎤"}</button>
          <textarea ref={textRef} style={dp.textarea} value={input}
            onChange={e=>setInput(e.target.value)} onKeyDown={handleKey}
            placeholder="State your position… (Enter to send)" rows={1} disabled={loading}/>
          <button style={{...dp.sendBtn,opacity:(!input.trim()||loading)?0.3:1,color:currentMode.color,borderColor:currentMode.color+"55"}}
            onClick={() => sendMessage()} disabled={!input.trim()||loading}>→</button>
        </div>
      </div>
    </>
  );
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────

function SL({ label }) {
  return (
    <div style={{fontFamily:"'DM Mono',monospace",fontSize:10,letterSpacing:"0.13em",color:"#5c5a66",textTransform:"uppercase",marginBottom:10,marginTop:26}}>
      {label}
    </div>
  );
}

// ─── SETUP STYLES ─────────────────────────────────────────────────────────────

const sp = {
  page:{ maxWidth:700, margin:"0 auto", padding:"3rem 1.25rem 5rem" },
  header:{ textAlign:"center", marginBottom:"2.5rem" },
  eyebrow:{ fontFamily:"'DM Mono',monospace", fontSize:11, letterSpacing:"0.18em", color:"#5c5a66", marginBottom:16, textTransform:"uppercase" },
  title:{ fontFamily:"'Playfair Display',serif", fontSize:"clamp(2.4rem,6vw,3.5rem)", fontWeight:900, color:"#f0ede8", lineHeight:1.05, letterSpacing:"-0.02em", marginBottom:14 },
  sub:{ fontSize:15, color:"#9896a0", fontWeight:300 },
  modeGrid:{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8 },
  modeCard:{ background:"#111114", border:"1px solid rgba(255,255,255,0.06)", borderRadius:10, padding:"14px 12px", cursor:"pointer", display:"flex", flexDirection:"column", gap:4, transition:"all 0.14s", textAlign:"left" },
  modeIcon:{ fontSize:18, marginBottom:2 },
  modeLabel:{ fontSize:13, fontWeight:600, color:"#f0ede8" },
  modeSub:{ fontSize:11, color:"#5c5a66", lineHeight:1.4 },
  scenList:{ display:"flex", flexDirection:"column", gap:5 },
  scenBtn:{ background:"#111114", border:"1px solid rgba(255,255,255,0.06)", borderRadius:8, padding:"10px 14px", fontSize:13, color:"#9896a0", cursor:"pointer", textAlign:"left", display:"flex", alignItems:"center", gap:8, transition:"all 0.12s", fontFamily:"inherit" },
  scenBtnOn:{ background:"#18181c", border:"1px solid rgba(255,255,255,0.12)", color:"#f0ede8" },
  diffRow:{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8 },
  diffBtn:{ background:"#111114", border:"1px solid rgba(255,255,255,0.06)", borderRadius:8, padding:"12px 10px", cursor:"pointer", textAlign:"left", display:"flex", flexDirection:"column", gap:3, transition:"all 0.12s", fontFamily:"inherit" },
  diffLabel:{ fontSize:14, fontWeight:600 },
  diffDesc:{ fontSize:10, color:"#5c5a66", lineHeight:1.4 },
  learnCTA:{ marginTop:24, padding:"16px", background:"#111114", border:"1px solid rgba(255,255,255,0.07)", borderRadius:12, display:"flex", alignItems:"flex-start", gap:14 },
  learnCTAIcon:{ fontSize:22, flexShrink:0, marginTop:1 },
  learnCTAText:{ flex:1, minWidth:0 },
  learnCTATitle:{ fontSize:14, fontWeight:600, color:"#f0ede8", marginBottom:4 },
  learnCTASub:{ fontSize:12, color:"#5c5a66", lineHeight:1.6 },
  learnCTABtn:{ flexShrink:0, padding:"8px 16px", background:"transparent", border:"1px solid #c9a84c55", borderRadius:8, color:"#c9a84c", fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:"'DM Sans',sans-serif", alignSelf:"center" },
  startBtn:{ display:"block", width:"100%", marginTop:12, padding:"15px 24px", background:"transparent", border:"1px solid rgba(255,255,255,0.1)", borderRadius:10, color:"#f0ede8", fontSize:16, fontWeight:500, cursor:"pointer", letterSpacing:"0.04em", fontFamily:"'DM Sans',sans-serif", transition:"all 0.15s" },
  tacSection:{ marginTop:32, paddingTop:24, borderTop:"1px solid rgba(255,255,255,0.04)" },
  tacRow:{ display:"flex", flexWrap:"wrap", gap:6 },
  tacChip:{ fontSize:11, padding:"5px 10px", border:"1px solid rgba(255,255,255,0.06)", borderRadius:20, color:"#5c5a66", display:"flex", alignItems:"center", gap:5 },
};

// ─── DEBATE STYLES ────────────────────────────────────────────────────────────

const dp = {
  page:{ maxWidth:700, margin:"0 auto", minHeight:"100vh", display:"flex", flexDirection:"column", paddingBottom:80 },
  topBar:{ display:"flex", alignItems:"center", padding:"11px 16px", borderBottom:"1px solid rgba(255,255,255,0.06)", position:"sticky", top:0, background:"#0a0a0b", zIndex:10, gap:10 },
  backBtn:{ fontSize:12, color:"#5c5a66", padding:"5px 10px", border:"1px solid rgba(255,255,255,0.06)", borderRadius:6, cursor:"pointer", background:"transparent", fontFamily:"'DM Sans',sans-serif", flexShrink:0 },
  topMid:{ flex:1, display:"flex", alignItems:"center", gap:6, overflow:"hidden", minWidth:0 },
  topMode:{ fontSize:12, fontWeight:600, color:"#9896a0", flexShrink:0 },
  topScene:{ fontSize:11, color:"#5c5a66", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" },
  iconBtn:{ fontSize:15, background:"transparent", border:"none", cursor:"pointer", padding:"4px 7px", borderRadius:6 },
  oppBar:{ display:"flex", alignItems:"center", gap:12, padding:"11px 16px", borderBottom:"1px solid", background:"#111114", transition:"border-color 0.4s" },
  oppAv:{ width:36, height:36, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:15, flexShrink:0 },
  oppName:{ fontSize:13, fontWeight:600, color:"#f0ede8" },
  oppRole:{ fontSize:10, color:"#5c5a66", marginTop:1 },
  msgs:{ flex:1, padding:"16px 16px 8px", display:"flex", flexDirection:"column", gap:14 },
  aiRow:{ display:"flex", gap:9, alignItems:"flex-start" },
  aiAv:{ width:26, height:26, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, flexShrink:0, marginTop:2 },
  aiBubble:{ background:"#111114", border:"1px solid rgba(255,255,255,0.07)", borderRadius:"3px 11px 11px 11px", padding:"10px 13px", fontSize:14, lineHeight:1.68, color:"#f0ede8" },
  coachNote:{ display:"flex", gap:6, alignItems:"flex-start", fontSize:12, color:"#f0a843", fontStyle:"italic", paddingLeft:2, lineHeight:1.5 },
  userBubble:{ background:"#18181c", border:"1px solid rgba(255,255,255,0.09)", borderRadius:"11px 3px 11px 11px", padding:"10px 13px", fontSize:14, lineHeight:1.68, color:"#f0ede8", maxWidth:"84%" },
  coachBlock:{ background:"rgba(201,168,76,0.04)", border:"1px solid rgba(201,168,76,0.14)", borderLeft:"3px solid", borderRadius:"0 8px 8px 0", padding:"12px 14px" },
  coachHdr:{ fontFamily:"'DM Mono',monospace", fontSize:10, letterSpacing:"0.1em", marginBottom:8 },
  coachBody:{ fontSize:13, lineHeight:1.75, color:"#9896a0", whiteSpace:"pre-wrap" },
  loadBubble:{ background:"#111114", border:"1px solid rgba(255,255,255,0.07)", borderRadius:"3px 11px 11px 11px", padding:"12px 16px", display:"flex", gap:5, alignItems:"center" },
  survPanel:{ position:"fixed", bottom:68, left:"50%", transform:"translateX(-50%)", width:"calc(100% - 24px)", maxWidth:676, background:"#111114", border:"1px solid rgba(255,255,255,0.1)", borderRadius:12, padding:"12px 14px", zIndex:15, boxShadow:"0 -8px 32px rgba(0,0,0,0.7)" },
  survGrid:{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:5 },
  survBtn:{ background:"#18181c", border:"1px solid rgba(255,255,255,0.06)", borderRadius:7, padding:"9px 10px", cursor:"pointer", display:"flex", alignItems:"center", gap:6, textAlign:"left", fontFamily:"'DM Sans',sans-serif", transition:"all 0.12s" },
  inputBar:{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"100%", maxWidth:700, padding:"10px 14px 16px", background:"#0a0a0b", borderTop:"1px solid rgba(255,255,255,0.06)", display:"flex", gap:7, alignItems:"flex-end", zIndex:20 },
  iBtn:{ width:36, height:36, borderRadius:8, border:"1px solid", cursor:"pointer", fontSize:15, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, transition:"all 0.13s", fontFamily:"inherit", background:"transparent" },
  textarea:{ flex:1, background:"#111114", border:"1px solid rgba(255,255,255,0.1)", borderRadius:8, padding:"9px 12px", fontSize:14, color:"#f0ede8", resize:"none", lineHeight:1.55, outline:"none", fontFamily:"'DM Sans',sans-serif", maxHeight:120 },
  sendBtn:{ width:36, height:36, borderRadius:8, border:"1px solid", cursor:"pointer", fontSize:18, fontWeight:600, background:"transparent", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, fontFamily:"inherit", transition:"opacity 0.13s" },
};
