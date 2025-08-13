
import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

// ------------------------------------------------------------
// "Maison de l’Entre‑Deux" — mini‑jeu d’exploration React (1 fichier)
// Ambiance dark‑fantasy/stop‑motion (inspiration originale, pas d'IP).
// Objectif: trouver 3 clés dans trois salles pour ouvrir la Porte.
// ------------------------------------------------------------

const cx = (...cls) => cls.filter(Boolean).join(" ");

function useBeep(when=false, opts={}){
  const { freq=220, type="sine", gain=0.02, dur=0.13 } = opts;
  useEffect(() => {
    if (!when) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.value = gain;
      osc.connect(g); g.connect(ctx.destination);
      const now = ctx.currentTime;
      osc.start(now); osc.stop(now + dur);
      setTimeout(() => ctx.close(), (dur + 0.05) * 1000);
    } catch {}
  }, [when, freq, type, gain, dur]);
}

function KeyBadge({ got }){
  return (
    <div
      className={cx(
        "w-8 h-8 rounded-full border flex items-center justify-center text-xs",
        got ? "bg-amber-300/80 border-amber-500 shadow" : "bg-transparent border-amber-700/40 text-amber-700/70"
      )}
      title={got ? "Clé récupérée" : "Clé manquante"}
    >
      {got ? "🔑" : "—"}
    </div>
  );
}

function RoomCard({ title, children, locked=false, onEnter }) {
  return (
    <motion.div
      layout
      className={"relative rounded-2xl p-4 sm:p-6 shadow-xl bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700/60"}
      whileHover={{ y: -2 }}
      transition={{ type: "spring", stiffness: 200, damping: 18 }}
    >
      <div className="flex items-center gap-2 mb-3">
        <span className="text-lg sm:text-xl font-semibold text-slate-100 drop-shadow">{title}</span>
        {locked && <span className="ml-2 text-xs text-slate-300/70">(puzzle)</span>}
      </div>
      <div className="min-h-28">{children}</div>
      {onEnter && (
        <div className="mt-4">
          <button
            onClick={onEnter}
            className="px-3 py-2 rounded-xl bg-emerald-500/90 hover:bg-emerald-500 text-white text-sm shadow"
          >
            Entrer
          </button>
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-white/5" />
    </motion.div>
  );
}

function Modal({ open, onClose, children, title }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 220, damping: 20 }}
            className="relative w-[92vw] max-w-2xl mx-auto rounded-2xl border border-slate-700/60 bg-gradient-to-b from-slate-900 to-slate-800 p-4 sm:p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 mb-3">
              <h3 className="text-lg sm:text-xl font-semibold text-slate-100">{title}</h3>
              <button onClick={onClose} className="text-slate-300/70 hover:text-white text-xl">×</button>
            </div>
            <div>{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// -------- P U Z Z L E 1 : Énigme (Bibliothèque) --------
function RiddlePuzzle({ onWin }){
  const [answer, setAnswer] = useState(null);
  const correct = answer === "silence";
  useBeep(!!answer, { freq: correct ? 660 : 140, type: correct ? "triangle" : "square" });
  return (
    <div className="space-y-4 text-slate-200">
      <p className="leading-relaxed">
        Sur une tranche d’ombre est gravé:
        <em className="block text-slate-300/80 mt-2"> « Je me brise si l’on me nomme. Qui suis‑je ? »</em>
      </p>
      <div className="grid grid-cols-2 gap-2">
        {[["silence","Le silence"],["miroir","Un miroir"],["promesse","Une promesse"],["songe","Un songe"]].map(([id,label]) => (
          <button key={id} onClick={() => setAnswer(id)}
            className={cx("px-3 py-2 rounded-xl border text-sm",
              answer===id ? (id==="silence"?"border-emerald-400 bg-emerald-500/20":"border-rose-400 bg-rose-500/20") : "border-slate-600/70 hover:border-slate-500")}
          >{label}</button>
        ))}
      </div>
      {answer && (
        <div className={cx("p-3 rounded-xl border", correct?"border-emerald-400 bg-emerald-500/10":"border-rose-400 bg-rose-500/10")}>
          {correct ? (
            <div className="space-y-2">
              <p>La bibliothèque soupire d’aise. Une clé tombe d’entre deux grimoires.</p>
              <button onClick={onWin} className="px-3 py-2 rounded-lg bg-emerald-500 text-white">Prendre la clé</button>
            </div>
          ) : (
            <p>Les lettres frémissent, déçues. Essaie encore…</p>
          )}
        </div>
      )}
    </div>
  );
}

// -------- P U Z Z L E 2 : Mémoire lumineuse (Atelier) --------
function MemoryPuzzle({ onWin }){
  const pads = [0,1,2,3];
  const [seq] = useState(() => Array.from({length: 3}, () => Math.floor(Math.random()*4)));
  const [step, setStep] = useState(0);
  const [showing, setShowing] = useState(true);
  const [flash, setFlash] = useState(null);

  useEffect(() => {
    let i = 0;
    setShowing(true);
    const t = setInterval(() => {
      setFlash(seq[i]);
      setTimeout(() => setFlash(null), 280);
      i++;
      if (i >= seq.length) { clearInterval(t); setShowing(false); }
    }, 520);
    return () => clearInterval(t);
  }, [seq]);

  function press(i){
    if (showing) return;
    setFlash(i);
    setTimeout(()=>setFlash(null),180);
    if (i === seq[step]) {
      useBeep(true, {freq: 520});
      if (step+1 === seq.length) onWin();
      else setStep(step+1);
    } else {
      useBeep(true, {freq: 120, type: "square"});
      setStep(0);
      setShowing(true);
      let k=0; const t=setInterval(()=>{
        setFlash(seq[k]);
        setTimeout(()=>setFlash(null),280);
        k++; if(k>=seq.length){clearInterval(t); setShowing(false);} },520);
    }
  }

  return (
    <div className="space-y-4 text-slate-200">
      <p>Observe les lueurs dans l’ordre, puis rejoue‑les.</p>
      <div className="grid grid-cols-2 gap-3">
        {pads.map(i => (
          <button key={i} onClick={()=>press(i)}
            className={cx("h-16 rounded-xl border transition",
              flash===i?"border-amber-400 bg-amber-400/30 shadow-lg":"border-slate-600/70 bg-slate-700/40")}
          />
        ))}
      </div>
      {showing && <p className="text-xs text-slate-300/70">Regarde attentivement…</p>}
    </div>
  );
}

// -------- P U Z Z L E 3 : Faisceau (Grenier) --------
function FlashlightPuzzle({ onWin }){
  const boxRef = useRef(null);
  const [pos, setPos] = useState({x: 50, y: 50});
  const [found, setFound] = useState(false);
  const target = useMemo(()=>({ x: 18 + Math.random()*64, y: 22 + Math.random()*54 }),[]);

  function onMove(e){
    const box = boxRef.current; if(!box) return;
    const rect = box.getBoundingClientRect();
    let clientX, clientY;
    if (e.touches && e.touches[0]) { clientX = e.touches[0].clientX; clientY = e.touches[0].clientY; }
    else { clientX = e.clientX; clientY = e.clientY; }
    const x = ((clientX - rect.left)/rect.width)*100;
    const y = ((clientY - rect.top)/rect.height)*100;
    setPos({x, y});
  }

  function tryPick(){
    const dx = pos.x - target.x, dy = pos.y - target.y;
    const d = Math.hypot(dx, dy);
    if (d < 8) { setFound(true); }
  }

  useBeep(found, { freq: 700, type: "triangle" });

  return (
    <div className="space-y-3 text-slate-200">
      <p>Balaye le grenier au faisceau et trouve l’éclat métallique…</p>
      <div
        ref={boxRef}
        onMouseMove={onMove}
        onTouchMove={onMove}
        onClick={tryPick}
        onTouchEnd={tryPick}
        className="relative h-56 rounded-2xl overflow-hidden border border-slate-700"
        style={{
          background: "radial-gradient(120% 120% at 20% 0%, #0b1220, #0a0f1a 60%, #070b12)",
          WebkitMaskImage: `radial-gradient(120px 120px at ${pos.x}% ${pos.y}%, black 20%, transparent 60%)`,
          maskImage: `radial-gradient(120px 120px at ${pos.x}% ${pos.y}%, black 20%, transparent 60%)`
        }}
        title="Clique près de l’étincelle quand tu la vois."
      >
        <div className="absolute inset-0 opacity-70" style={{backgroundImage:
          "repeating-linear-gradient(45deg, rgba(255,255,255,0.03) 0 2px, rgba(0,0,0,0) 2px 8px)"}} />
        <div className="absolute" style={{left:`${target.x}%`, top:`${target.y}%`, transform:"translate(-50%,-50%)"}}>
          <div className="w-3 h-3 rounded-full bg-amber-300/90 blur-[1px]" />
        </div>
      </div>
      {found && (
        <div className="p-3 rounded-xl border border-emerald-400 bg-emerald-500/10">
          Bien vu ! Tu saisis la troisième clé.
          <button onClick={onWin} className="ml-3 px-3 py-2 rounded-lg bg-emerald-500 text-white text-sm">Mettre en poche</button>
        </div>
      )}
      <p className="text-xs text-slate-400">Astuce: sur mobile, glisse ton doigt pour déplacer la lumière.</p>
    </div>
  );
}

export default function GameEntreDeux(){
  const [keys, setKeys] = useState([false,false,false]);
  const [open, setOpen] = useState(null);
  const gotAll = keys.every(Boolean);
  const [openedGate, setOpenedGate] = useState(false);

  function win(i){
    setKeys(k => k.map((v,idx)=> idx===i ? true : v));
    setOpen(null);
  }

  return (
    <div className="min-h-[100dvh] text-slate-100 bg-[radial-gradient(120%_120%_at_50%_-10%,#1b2434_20%,#0b1220_60%,#070b12_90%)]">
      <div className="max-w-5xl mx-auto px-4 py-6 sm:py-10">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight drop-shadow">Maison de l’Entre‑Deux</h1>
            <p className="text-slate-300/80 max-w-xl">Explore une demeure grinçante, résous trois épreuves et ouvre la Porte pour jeter un œil… de l’autre côté.</p>
          </div>
          <div className="flex items-center gap-2">
            {keys.map((k, i)=>(<KeyBadge key={i} got={k}/>))}
          </div>
        </header>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          <RoomCard title="Bibliothèque murmurante" locked={!keys[0]} onEnter={()=>setOpen("lib")}>
            <p className="text-sm text-slate-300/90">Des livres chuchotent. Sur le lutrin, une énigme s’illumine.</p>
          </RoomCard>

          <RoomCard title="Atelier d’horlogerie" locked={!keys[1]} onEnter={()=>setOpen("mem")}>
            <p className="text-sm text-slate-300/90">Roue, ressorts et diodes. Observe, reproduis le motif lumineux.</p>
          </RoomCard>

          <RoomCard title="Grenier aux poussières" locked={!keys[2]} onEnter={()=>setOpen("flash")}>
            <p className="text-sm text-slate-300/90">Une lampe de poche creuse l’ombre. Cherche l’éclat d’une clé.</p>
          </RoomCard>

          <motion.div layout className="lg:col-span-2 rounded-2xl border border-violet-700/40 bg-gradient-to-br from-violet-900/30 to-indigo-900/20 p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold">La Porte aux charnières bleutées</h2>
                <p className="text-slate-300/85 max-w-xl">Il faut trois clés. Une fois ouverte, elle dévoile un passage vers un ailleurs… différent.</p>
              </div>
              <div>
                <button disabled={!gotAll}
                  onClick={()=> setOpenedGate(true)}
                  className={cx("px-4 py-2 rounded-xl text-white shadow",
                    gotAll?"bg-indigo-500 hover:bg-indigo-500/90":"bg-indigo-500/30 cursor-not-allowed")}
                >Ouvrir</button>
              </div>
            </div>
            <div className="mt-4 h-32 rounded-xl border border-indigo-600/40 overflow-hidden relative">
              <AnimatePresence>
                {!openedGate ? (
                  <motion.div key="closed" className="absolute inset-0 grid place-items-center"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <div className="text-4xl">🚪</div>
                  </motion.div>
                ) : (
                  <motion.div key="open" className="absolute inset-0"
                    initial={{ clipPath: "inset(0 50% 0 50%)" }}
                    animate={{ clipPath: "inset(0 0% 0 0%)" }}
                    transition={{ duration: 1.2, ease: [0.22,0.96,0.36,1] }}
                    style={{ background: "radial-gradient(120% 200% at 50% 10%, rgba(153,196,255,0.35), rgba(20,24,40,0.95) 60%)" }}
                  >
                    <div className="absolute inset-0 grid place-items-center">
                      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y:0, opacity:1 }} transition={{ delay: 0.6 }}
                        className="text-center px-4">
                        <div className="text-2xl font-semibold">Un souffle froid s’échappe…</div>
                        <p className="text-slate-200/85 mt-2 max-w-md">Tu n’aperçois qu’un morceau d’ailleurs. À toi d’imaginer la suite — ou de l’écrire.</p>
                      </motion.div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>

        <footer className="mt-8 text-xs text-slate-400/80">
          Jeu original inspiré d’une ambiance dark‑fantasy en stop‑motion. Aucune IP spécifique n’est utilisée.
        </footer>
      </div>

      <Modal open={open==="lib"} onClose={()=>setOpen(null)} title="Bibliothèque murmurante">
        <RiddlePuzzle onWin={()=>win(0)} />
      </Modal>
      <Modal open={open==="mem"} onClose={()=>setOpen(null)} title="Atelier d’horlogerie">
        <MemoryPuzzle onWin={()=>win(1)} />
      </Modal>
      <Modal open={open==="flash"} onClose={()=>setOpen(null)} title="Grenier aux poussières">
        <FlashlightPuzzle onWin={()=>win(2)} />
      </Modal>
    </div>
  );
}
