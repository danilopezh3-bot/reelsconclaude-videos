import React, {useEffect, useState} from 'react';
import {
  AbsoluteFill, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig,
  interpolate, interpolateColors, spring, Easing, delayRender, continueRender,
} from 'remotion';
import data from './proceso3.json';
import {CLAUDE_PATH, CLAUDE_COLOR, ELEVEN_PATH} from './logos';

// Reel de instalación (para compradores): 5 pasos para instalar la herramienta en Claude Desktop (pestaña Code).
// Mismo estilo que Proceso2: textos con máscara, escenas encadenadas, cámara que sigue lo importante,
// una forma que se transforma (ZIP → carpeta → ventana de Claude → panel → página de la clave → chat → reel → Telegram).
const FPS = 30;
export const P3_DUR = 33.4;
export const P3_FRAMES = Math.round(P3_DUR * FPS);

const C = {blue: '#2A44F5', deep: '#0A0C14', panel: '#1A1D27', yellow: '#FFD84D', ink: '#12141B', white: '#FFFFFF', light: '#F2F4F8', red: '#E5484D', green: '#3DDC97', tg: '#229ED9', muted: '#8A8FA3'};
const FONT = 'Montserrat';
type W = {w: string; s: number; e: number};
const words = data.words as W[];
const rms = data.rms as number[];
const f = (t: number) => Math.round(t * FPS);
const norm = (s: string) => s.toLowerCase().replace(/[^\wáéíóúñü]/g, '');
const at = (w: string, nth = 0) => words.filter((x) => norm(x.w) === w)[nth].s;
const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};

const T = {
  instala: at('instala'), uno: at('uno'), zip: at('zip'), descomp: at('descomprímelo'), escritorio: at('escritorio'),
  dos: at('dos'), claude: at('claude'), code: at('code'), elige: at('elige'), carpeta: at('carpeta'),
  tres: at('tres'), config: at('configúrame'), instala2: at('instala', 1), permitir: at('permitir'),
  cuatro: at('cuatro'), clave: at('clave'), eleven: at('elevenlabs'), pagina: at('página'), nunca: at('nunca'),
  cinco: at('cinco'), hazme: at('hazme'), apruebas: at('apruebas'), listo: at('listo'),
  tienes: at('tienes'), escribeme: at('escríbeme'),
};
const SCENES = [0, T.uno, T.dos, T.tres, T.cuatro, T.cinco, T.tienes];
const H = 1920;

// ---------- curvas ----------
const easeIO = Easing.bezier(0.65, 0, 0.35, 1);
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
// muelle con un pelín de rebote, normalizado 0→1
const back = (x: number) => { const c = 1.4; const y = x - 1; return 1 + (c + 1) * y * y * y + c * y * y; };

// interpola una lista de claves [tiempo, valor] con transición `d` segundos desde cada clave
function keyed(t: number, keys: [number, number][], d = 0.55, ease = easeIO): number {
  let v = keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [tk, vk] = keys[i];
    const p = Math.min(1, Math.max(0, (t - tk) / d));
    v = v + (vk - v) * ease(p);
  }
  return v;
}

// ---------- texto que sale de una máscara ----------
const Reveal: React.FC<{s: number; e?: number; children: React.ReactNode; style?: React.CSSProperties; from?: 'down' | 'up'}> = ({s, e, children, style, from = 'down'}) => {
  const frame = useCurrentFrame(); const t = frame / FPS;
  const pin = easeOut(Math.min(1, Math.max(0, (t - s) / 0.5)));
  const pout = e === undefined ? 0 : easeIO(Math.min(1, Math.max(0, (t - (e - 0.3)) / 0.3)));
  const dir = from === 'down' ? 1 : -1;
  const y = (1 - pin) * 110 * dir - pout * 110 * dir;
  return (
    <div style={{overflow: 'hidden', display: 'inline-block', padding: '0.06em 0.08em', margin: '-0.06em -0.08em', ...style}}>
      <div style={{transform: `translateY(${y}%) rotate(${(1 - pin) * 4 * dir}deg)`, transformOrigin: 'left bottom'}}>{children}</div>
    </div>
  );
};
const Big: React.FC<{size: number; color?: string; children: React.ReactNode}> = ({size, color = C.ink, children}) => (
  <div style={{fontFamily: FONT, fontSize: size, lineHeight: 0.98, color, letterSpacing: '-0.01em', whiteSpace: 'nowrap',
    textShadow: '0 6px 24px rgba(42,68,245,.12)'}}>{children}</div>
);
const Row: React.FC<{y: number; children: React.ReactNode; x?: number}> = ({y, children, x}) => (
  <div style={{position: 'absolute', top: y, left: x ?? 0, right: x === undefined ? 0 : undefined, display: 'flex', justifyContent: 'center', transform: 'translateY(-50%)'}}>{children}</div>
);

// ---------- marcas ----------
const ClaudeMark: React.FC<{size: number}> = ({size}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: size * 0.28, background: C.white, borderRadius: size * 0.42,
    padding: `${size * 0.26}px ${size * 0.5}px ${size * 0.26}px ${size * 0.32}px`, boxShadow: '0 18px 40px -16px rgba(5,10,40,.55)'}}>
    <svg viewBox="0 0 24 24" width={size} height={size}><path d={CLAUDE_PATH} fill={CLAUDE_COLOR} /></svg>
    <span style={{fontFamily: FONT, fontSize: size * 0.78, color: C.ink, lineHeight: 1}}>Claude</span>
  </div>
);
const ElevenMark: React.FC<{size: number}> = ({size}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: size * 0.3, background: C.white, borderRadius: size * 0.42,
    padding: `${size * 0.28}px ${size * 0.5}px ${size * 0.28}px ${size * 0.36}px`, boxShadow: '0 18px 40px -16px rgba(5,10,40,.55)'}}>
    <svg viewBox="0 0 24 24" width={size * 0.9} height={size * 0.9}><path d={ELEVEN_PATH} fill="#000" /></svg>
    <span style={{fontFamily: FONT, fontSize: size * 0.72, color: '#000', lineHeight: 1}}>ElevenLabs</span>
  </div>
);
const Pop: React.FC<{s: number; children: React.ReactNode; rot?: number}> = ({s, children, rot = 0}) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig();
  const p = spring({frame: frame - f(s), fps, config: {damping: 11, stiffness: 190, mass: 0.7}});
  return <div style={{transform: `scale(${p}) rotate(${(1 - p) * rot}deg)`, opacity: p > 0.02 ? 1 : 0}}>{children}</div>;
};
const ReelCard: React.FC<{src: string; w: number; startFrom: number; radius?: number}> = ({src, w, startFrom, radius = 34}) => (
  <div style={{width: w, height: w * 16 / 9, borderRadius: radius, overflow: 'hidden', background: '#000',
    boxShadow: '0 30px 60px -20px rgba(18,20,60,.4)', border: '6px solid #12141B'}}>
    <OffthreadVideo src={staticFile(src)} muted startFrom={startFrom} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
  </div>
);

// ---------- fondo ----------
const Backdrop: React.FC<{cam: number}> = ({cam}) => {
  const frame = useCurrentFrame();
  const e = rms[frame] ?? 0;
  return (
    <AbsoluteFill style={{background: C.light}}>
      <AbsoluteFill style={{background: `radial-gradient(${950 + e * 240}px ${820 + e * 200}px at 50% 40%, rgba(42,68,245,${0.10 + e * 0.08}), transparent 70%)`}} />
      <AbsoluteFill style={{background: `radial-gradient(700px 600px at 85% 90%, rgba(255,216,77,${0.22 + e * 0.1}), transparent 70%)`}} />
      {/* retícula que se desplaza con la cámara: da sensación de recorrido */}
      <AbsoluteFill style={{backgroundImage: 'radial-gradient(rgba(18,20,27,.09) 2px, transparent 2.6px)', backgroundSize: '48px 48px',
        backgroundPosition: `0 ${-(cam * 0.35) % 48}px`}} />
    </AbsoluteFill>
  );
};

// ---------- la forma que se transforma ----------
type K = [number, number, number, number, number, number, string];
const MORPH: K[] = [
  [0, 540, 1050, 300, 370, 34, C.yellow],          // el ZIP
  [T.descomp, 540, 1050, 520, 380, 36, C.blue],    // se abre en una carpeta
  [T.dos, 540, 1000, 940, 720, 30, C.white],       // ventana de Claude Desktop
  [T.tres, 540, 1000, 940, 760, 30, C.ink],        // el chat donde escribes «configúrame»
  [T.cuatro, 540, 960, 940, 560, 30, C.white],     // la página para pegar la clave
  [T.cinco, 540, 900, 940, 260, 40, C.white],      // el cuadro para pedir el vídeo
  [T.listo - 0.25, 540, 910, 430, 764, 44, '#000000'], // el reel terminado
  [T.tienes, 540, 1180, 780, 190, 95, C.tg],       // tu Telegram
];
const MD = 0.5; // duración de cada transformación
function morphAt(t: number) {
  let i = 0; while (i + 1 < MORPH.length && t >= MORPH[i + 1][0]) i++;
  const cur = MORPH[i]; const prev = MORPH[Math.max(0, i - 1)];
  const p = i === 0 ? 1 : Math.min(1, (t - cur[0]) / MD);
  const q = back(easeOut(p) * 0.15 + p * 0.85);
  const lerp = (a: number, b: number) => a + (b - a) * q;
  return {
    i, p, cx: lerp(prev[1], cur[1]), cy: lerp(prev[2], cur[2]), w: lerp(prev[3], cur[3]), h: lerp(prev[4], cur[4]),
    r: lerp(prev[5], cur[5]), color: interpolateColors(Math.min(1, p * 1.4), [0, 1], [prev[6], cur[6]]),
  };
}
// visibilidad del contenido de la etapa i (entra cuando la forma ya llegó, sale justo antes de la siguiente)
const stageVis = (t: number, i: number) => {
  const s = MORPH[i][0] + (i === 0 ? 0 : MD * 0.7); const e = i + 1 < MORPH.length ? MORPH[i + 1][0] : 99;
  return Math.min(1, Math.max(0, (t - s) / 0.18)) * Math.min(1, Math.max(0, (e - t) / 0.12));
};

// ---- contenidos de cada etapa ----
const Txt: React.FC<{size: number; color?: string; children: React.ReactNode; mono?: boolean}> = ({size, color = C.ink, children, mono}) => (
  <span style={{fontFamily: mono ? 'monospace' : FONT, fontSize: size, color, lineHeight: 1.1, whiteSpace: 'nowrap'}}>{children}</span>
);
const Zip: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, display: 'grid', placeItems: 'center'}}>
    <div style={{position: 'absolute', top: 0, left: '50%', width: 34, height: '62%', transform: 'translateX(-50%)',
      backgroundImage: `repeating-linear-gradient(180deg, ${C.ink} 0 18px, transparent 18px 36px)`, opacity: .85}} />
    <div style={{marginTop: 150, background: C.ink, color: C.yellow, borderRadius: 18, padding: '10px 26px'}}><Txt size={54} color={C.yellow}>ZIP</Txt></div>
  </div>
);
const Folder: React.FC<{t: number}> = ({t}) => (
  <div style={{position: 'absolute', inset: 0}}>
    <div style={{position: 'absolute', left: 0, top: 0, width: '42%', height: 60, background: '#4A62FF', borderRadius: '0 0 22px 0'}} />
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 40, display: 'grid', justifyItems: 'center', gap: 10}}>
      <Txt size={38} color={C.white}>reels-in-one-touch</Txt>
      <div style={{opacity: t > T.escritorio ? 1 : 0, background: 'rgba(255,255,255,.18)', borderRadius: 999, padding: '6px 18px'}}><Txt size={28} color={C.white}>en tu Escritorio</Txt></div>
    </div>
  </div>
);
const Win: React.FC<{t: number}> = ({t}) => {
  const codeOn = t > T.code; const press = t > T.elige && t < T.elige + 0.25;
  const chosen = t > T.carpeta;
  return (
    <div style={{position: 'absolute', inset: 0, display: 'grid', gridTemplateRows: '70px 1fr'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '0 26px', borderBottom: '2px solid #E6E8EF'}}>
        {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <i key={c} style={{width: 16, height: 16, borderRadius: 8, background: c}} />)}
        <svg viewBox="0 0 24 24" width="36" height="36" style={{marginLeft: 18}}><path d={CLAUDE_PATH} fill={CLAUDE_COLOR} /></svg>
        <Txt size={30}>Claude</Txt>
        <div style={{marginLeft: 'auto', display: 'flex', gap: 8, background: '#EEF0F5', borderRadius: 14, padding: 6}}>
          <span style={{padding: '6px 18px', borderRadius: 10}}><Txt size={26} color={C.muted}>Chat</Txt></span>
          <span style={{padding: '6px 18px', borderRadius: 10, background: codeOn ? C.blue : 'transparent', transform: `scale(${codeOn ? 1.08 : 1})`}}><Txt size={26} color={codeOn ? C.white : C.muted}>Code</Txt></span>
        </div>
      </div>
      <div style={{display: 'grid', placeItems: 'center', alignContent: 'center', gap: 34}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 16, padding: '24px 40px', borderRadius: 22, border: `3px dashed ${codeOn ? C.blue : '#CDD1DC'}`,
          transform: `scale(${press ? 0.94 : 1})`, background: press ? '#E9ECFF' : 'transparent'}}>
          <svg viewBox="0 0 24 24" width="48" height="48"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill={C.blue} /></svg>
          <Txt size={40}>Select folder</Txt>
        </div>
        <div style={{opacity: chosen ? 1 : 0, transform: `translateY(${chosen ? 0 : 30}px)`, display: 'flex', alignItems: 'center', gap: 12, background: '#EEF0F5', borderRadius: 999, padding: '12px 26px'}}>
          <svg viewBox="0 0 24 24" width="34" height="34"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke={C.blue} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <Txt size={32}>reels-in-one-touch</Txt>
        </div>
      </div>
    </div>
  );
};
const Setup: React.FC<{t: number}> = ({t}) => {
  const word = 'configúrame';
  const n = Math.max(0, Math.min(word.length, Math.floor((t - T.config) / 0.06)));
  const items = ['Node.js', 'ffmpeg', 'Navegador para renderizar'];
  const allow = t > T.permitir - 0.5; const clicked = t > T.permitir;
  return (
    <div style={{position: 'absolute', inset: 44, display: 'grid', alignContent: 'start', gap: 30}}>
      <div style={{background: 'rgba(255,255,255,.08)', borderRadius: 22, padding: '24px 28px'}}>
        <Txt size={50} color={C.white}>{word.slice(0, n)}<span style={{color: C.yellow, opacity: Math.floor(t * 3.5) % 2 ? 1 : 0}}>|</span></Txt>
      </div>
      {items.map((it, i) => {
        const s = T.instala2 + i * 0.35; const k = easeOut(Math.min(1, Math.max(0, (t - s) / 0.35)));
        return (
          <div key={it} style={{display: 'flex', alignItems: 'center', gap: 22, opacity: k, transform: `translateX(${(1 - k) * -60}px)`}}>
            <div style={{width: 60, height: 60, borderRadius: 18, background: C.green, display: 'grid', placeItems: 'center'}}>
              <svg viewBox="0 0 24 24" width="34" height="34"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke={C.ink} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
            <Txt size={46} color={C.white}>{it}</Txt>
          </div>
        );
      })}
      <div style={{justifySelf: 'center', marginTop: 10, opacity: allow ? 1 : 0, transform: `scale(${clicked ? 0.94 : allow ? 1 : 0.6})`,
        background: clicked ? C.green : C.yellow, borderRadius: 20, padding: '20px 54px', boxShadow: '0 16px 34px -14px rgba(0,0,0,.6)'}}>
        <Txt size={50} color={C.ink}>Permitir</Txt>
      </div>
    </div>
  );
};
const KeyPage: React.FC<{t: number}> = ({t}) => {
  const key = 'sk_••••••••••••••••';
  const n = Math.max(0, Math.min(key.length, Math.floor((t - T.clave - 0.2) / 0.05)));
  const saved = t > T.pagina + 0.3;
  return (
    <div style={{position: 'absolute', inset: 50, display: 'grid', alignContent: 'start', gap: 30}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
        <svg viewBox="0 0 24 24" width="44" height="44"><path d={ELEVEN_PATH} fill="#000" /></svg>
        <Txt size={44}>Pega tu clave</Txt>
      </div>
      <div style={{border: `3px solid ${n > 0 ? C.blue : '#CDD1DC'}`, borderRadius: 20, padding: '24px 26px'}}>
        <Txt size={46} mono>{n === 0 ? <span style={{color: '#B4B8C6'}}>sk_…</span> : key.slice(0, n)}</Txt>
      </div>
      <div style={{justifySelf: 'start', background: saved ? C.green : C.blue, borderRadius: 18, padding: '16px 40px'}}>
        <Txt size={40} color={saved ? C.ink : C.white}>{saved ? 'Guardada ✓' : 'Guardar'}</Txt>
      </div>
    </div>
  );
};
const Ask: React.FC<{t: number}> = ({t}) => {
  const text = 'Hazme un vídeo sobre por qué el cielo es azul';
  const n = Math.max(0, Math.min(text.length, Math.floor((t - T.hazme) / 0.04)));
  const ok = t > T.apruebas;
  return (
    <div style={{position: 'absolute', inset: '30px 34px', display: 'flex', alignItems: 'flex-end', gap: 22}}>
      <div style={{flex: 1, fontFamily: FONT, fontSize: 50, lineHeight: 1.15, color: C.ink}}>{n === 0 ? <span style={{color: '#9AA0B4'}}>Escribe aquí…</span> : text.slice(0, n)}</div>
      <div style={{width: 84, height: 84, borderRadius: 42, background: ok ? C.green : CLAUDE_COLOR, display: 'grid', placeItems: 'center'}}>
        <svg viewBox="0 0 24 24" width="40" height="40">{ok ? <path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /> : <path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}</svg>
      </div>
    </div>
  );
};
const Reel: React.FC = () => (
  <Sequence from={f(T.listo - 0.25)} layout="none">
    <OffthreadVideo src={staticFile('reel2.mp4')} muted startFrom={120} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
  </Sequence>
);
const Tg: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 24}}>
    <svg viewBox="0 0 24 24" width="92" height="92"><circle cx="12" cy="12" r="12" fill="#fff" /><path d="M5.4 11.8l11-4.3c.5-.2 1 .1.8.9l-1.9 8.8c-.1.6-.5.8-1 .5l-2.8-2.1-1.4 1.3c-.2.2-.3.3-.6.3l.2-2.9 5.3-4.8c.2-.2 0-.3-.3-.1l-6.6 4.1-2.8-.9c-.6-.2-.6-.6.1-.9z" fill={C.tg} /></svg>
    <Txt size={66} color={C.white}>@danilopezh3</Txt>
  </div>
);

const Morph: React.FC = () => {
  const frame = useCurrentFrame(); const t = frame / FPS;
  const m = morphAt(t);
  const stages = [<Zip />, <Folder t={t} />, <Win t={t} />, <Setup t={t} />, <KeyPage t={t} />, <Ask t={t} />, <Reel />, <Tg />];
  return (
    <div style={{position: 'absolute', left: m.cx - m.w / 2, top: m.cy - m.h / 2, width: m.w, height: m.h, borderRadius: m.r, background: m.color,
      overflow: 'hidden', boxShadow: '0 40px 80px -30px rgba(18,20,60,.35)'}}>
      {stages.map((el, i) => <div key={i} style={{position: 'absolute', inset: 0, opacity: stageVis(t, i)}}>{el}</div>)}
    </div>
  );
};

// ---------- el mundo: escenas apiladas ----------
const Step: React.FC<{n: number; s: number; title: string; size: number}> = ({n, s, title, size}) => (
  <>
    <Row y={300}><Pop s={s}><div style={{background: C.blue, color: C.white, fontFamily: FONT, fontSize: 44, borderRadius: 999, padding: '12px 34px'}}>PASO {n}</div></Pop></Row>
    <Row y={430}><Reveal s={s + 0.15}><Big size={size}>{title}</Big></Reveal></Row>
  </>
);
const Chip: React.FC<{children: React.ReactNode; color?: string; bg?: string}> = ({children, color = C.ink, bg = C.white}) => (
  <div style={{background: bg, color, fontFamily: FONT, fontSize: 34, borderRadius: 999, padding: '12px 26px', boxShadow: '0 12px 28px -14px rgba(18,20,60,.35)', whiteSpace: 'nowrap'}}>{children}</div>
);
const World: React.FC = () => {
  const y = (i: number) => i * H;
  const S = (i: number, el: React.ReactNode) => <div style={{position: 'absolute', left: 0, right: 0, top: y(i), height: H}}>{el}</div>;
  return (
    <>
      {S(0, <>
        <Row y={420}><Reveal s={T.instala}><Big size={62}>INSTALA LA HERRAMIENTA</Big></Reveal></Row>
        <Row y={540}><Reveal s={T.instala + 0.35}><Big size={130} color={C.blue}>EN 5 PASOS</Big></Reveal></Row>
        <Row y={1400}><Reveal s={1.4}><div style={{textAlign: 'center', fontFamily: FONT, fontSize: 32, color: C.muted, lineHeight: 1.3}}>Necesitas Claude Desktop con un plan<br />que incluya Claude Code</div></Reveal></Row>
      </>)}
      {S(1, <>
        <Step n={1} s={T.uno} title="DESCARGA EL ZIP" size={84} />
        <Row y={1420}><div style={{display: 'flex', gap: 16}}>
          <Pop s={T.escritorio}><Chip>Windows: Extraer todo</Chip></Pop><Pop s={T.escritorio + 0.12}><Chip>Mac: doble clic</Chip></Pop>
        </div></Row>
      </>)}
      {S(2, <Step n={2} s={T.dos} title="ABRE CLAUDE DESKTOP" size={66} />)}
      {S(3, <Step n={3} s={T.tres} title="ESCRIBE «CONFIGÚRAME»" size={58} />)}
      {S(4, <>
        <Step n={4} s={T.cuatro} title="PEGA TU CLAVE" size={90} />
        <Row y={1400}><Pop s={T.nunca} rot={-8}><div style={{background: C.red, color: C.white, fontFamily: FONT, fontSize: 60, borderRadius: 22, padding: '20px 40px', transform: 'rotate(-3deg)'}}>NUNCA EN EL CHAT</div></Pop></Row>
      </>)}
      {S(5, <>
        <Step n={5} s={T.cinco} title="PIDE TU VÍDEO" size={90} />
        <Row y={1200}><Pop s={T.apruebas}><Chip color={C.ink} bg={C.yellow}>Guion aprobado ✓</Chip></Pop></Row>
        <Row y={1380}><Reveal s={T.listo}><Big size={110} color={C.blue}>¡LISTO!</Big></Reveal></Row>
      </>)}
      {S(6, <>
        <Row y={760}><Reveal s={T.tienes}><Big size={96}>¿TIENES ALGUNA</Big></Reveal></Row>
        <Row y={880}><Reveal s={T.tienes + 0.3}><Big size={120} color={C.blue}>DUDA?</Big></Reveal></Row>
        <Row y={1400}><Reveal s={T.escribeme}><Big size={80}>ESCRÍBEME</Big></Reveal></Row>
      </>)}
    </>
  );
};

// ---------- cámara ----------
const CAM_S: [number, number][] = [[0, 1.0], [T.uno, 1.0], [T.zip, 1.08], [T.dos, 1.0], [T.code, 1.06], [T.carpeta, 1.1],
  [T.tres, 1.0], [T.config, 1.08], [T.permitir - 0.3, 1.1], [T.cuatro, 1.0], [T.clave, 1.08], [T.nunca, 1.04],
  [T.cinco, 1.0], [T.hazme, 1.1], [T.listo - 0.25, 1.0], [T.tienes, 1.0], [T.escribeme, 1.06]];
const CAM_Y: [number, number][] = [[0, 700], [T.uno, 900], [T.zip, 1020], [T.dos, 860], [T.code, 760], [T.carpeta, 1080],
  [T.tres, 860], [T.config, 760], [T.permitir - 0.3, 1220], [T.cuatro, 860], [T.clave, 940], [T.nunca, 1180],
  [T.cinco, 760], [T.hazme, 900], [T.listo - 0.25, 900], [T.tienes, 900], [T.escribeme, 1240]];
const CAM_X: [number, number][] = [[0, 540], [T.code, 640], [T.carpeta, 540]];

export const Proceso3: React.FC = () => {
  const frame = useCurrentFrame(); const t = frame / FPS;
  const [handle] = useState(() => delayRender('fuente'));
  useEffect(() => {
    const fonts = [new FontFace('Montserrat', `url(${staticFile('Montserrat-800.woff2')})`, {weight: '800'})];
    Promise.all(fonts.map((x) => x.load())).then((xs) => { xs.forEach((x) => document.fonts.add(x)); continueRender(handle); });
  }, [handle]);
  const pan = keyed(t, SCENES.map((s, i) => [s, i * H] as [number, number]), 0.6, Easing.bezier(0.7, 0, 0.2, 1));
  const s = keyed(t, CAM_S, 0.7);
  const fy = keyed(t, CAM_Y, 0.7); const fx = keyed(t, CAM_X, 0.7);
  const dx = (540 - fx) * s * 0.9; const dy = (960 - fy) * s * 0.55;
  const hits = [T.zip, T.permitir, T.nunca, T.listo];
  const k = Math.max(0, ...hits.map((h) => (frame >= f(h) && frame < f(h) + 9 ? (9 - (frame - f(h))) / 9 : 0)));
  const shake = `translate(${Math.sin(frame * 2.7) * 10 * k}px, ${Math.cos(frame * 3.1) * 8 * k}px)`;
  const black = interpolate(frame, [P3_FRAMES - 18, P3_FRAMES - 1], [0, 1], clamp);
  return (
    <AbsoluteFill style={{background: C.light, fontWeight: 800}}>
      <Backdrop cam={pan} />
      <AbsoluteFill style={{transform: `${shake} translate(${dx}px, ${dy}px) scale(${s})`, transformOrigin: '540px 960px'}}>
        <AbsoluteFill style={{transform: `translateY(${-pan}px)`}}><World /></AbsoluteFill>
        <Morph />
      </AbsoluteFill>
      <Captions />
      <AbsoluteFill style={{background: '#000', opacity: black}} />
    </AbsoluteFill>
  );
};

// ---------- subtítulos palabra a palabra (igual que el reel anterior) ----------
const stroke = (px: number, color = C.ink) => ({
  WebkitTextStroke: `${px}px ${color}`, paintOrder: 'stroke fill' as const, textShadow: `0 ${px * 0.6}px ${px * 1.6}px rgba(0,0,0,.35)`,
});
type G = {ws: W[]; s: number; e: number};
const groups: G[] = (() => {
  const gs: W[][] = []; let cur: W[] = [];
  words.forEach((x, i) => {
    cur.push(x); const nx = words[i + 1];
    if (cur.length === 3 || /[.,:;?»…]$/.test(x.w) || !nx || nx.s - x.e > 0.3) { gs.push(cur); cur = []; }
  });
  return gs.map((g, i) => {
    const nx = gs[i + 1]; let e = g[g.length - 1].e + 0.05; if (nx) e = Math.min(e + 0.25, nx[0].s);
    return {ws: g, s: g[0].s, e};
  });
})();
const Captions: React.FC = () => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig(); const t = frame / fps;
  const g = groups.find((x) => t >= x.s && t < x.e);
  if (!g) return null;
  const p = spring({frame: frame - f(g.s), fps, config: {damping: 14, stiffness: 220}});
  const clean = (w: string) => w.replace(/[.,:;¿?«»…]/g, '').toUpperCase();
  const chars = g.ws.reduce((a, w) => a + clean(w.w).length, 0) + g.ws.length - 1;
  const fs = Math.min(76, Math.floor(940 / (chars * 0.78)));
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 1640, display: 'flex', justifyContent: 'center', transform: 'translateY(-50%)'}}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 8, maxWidth: 1000, transform: `translateY(${(1 - p) * 24}px)`, opacity: p}}>
        {g.ws.map((w, k) => {
          const on = t >= w.s && (k + 1 < g.ws.length ? t < g.ws[k + 1].s : true);
          return <span key={k} style={{fontFamily: 'Montserrat', fontSize: fs, color: on ? C.white : C.ink, background: on ? C.blue : 'transparent', borderRadius: 16, padding: '2px 14px', display: 'inline-block', transform: `scale(${on ? 1.06 : 1})`}}>{clean(w.w)}</span>;
        })}
      </div>
    </div>
  );
};
