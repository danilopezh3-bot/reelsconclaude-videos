import React, {useEffect, useState} from 'react';
import {
  AbsoluteFill, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig,
  interpolate, interpolateColors, spring, Easing, delayRender, continueRender,
} from 'remotion';
import data from './anuncio1.json';
import {CLAUDE_PATH, CLAUDE_COLOR, ELEVEN_PATH} from './logos';

// Anuncio 1 de la guía «Reels in one touch»: «He creado una guía para hacer reels como este… con una sola frase».
const FPS = 30;
export const ANUNCIO1_DUR = 24.4;
export const ANUNCIO1_FRAMES = Math.round(ANUNCIO1_DUR * FPS);

const C = {blue: '#2A44F5', deep: '#0A0C14', panel: '#1A1D27', yellow: '#FFD84D', ink: '#12141B', white: '#FFFFFF', light: '#F2F4F8', red: '#E5484D', green: '#3DDC97', tg: '#229ED9', muted: '#8A8FA3', navy: '#0F1530', lav: '#8E9BFF', cream: '#F6F4EE', pink: '#FF5FA2'};
const FONT = 'Montserrat';
type W = {w: string; s: number; e: number};
const words = data.words as W[];
const rms = data.rms as number[];
const f = (t: number) => Math.round(t * FPS);
const norm = (s: string) => s.toLowerCase().replace(/[^\wáéíóúñü]/g, '');
const at = (w: string, nth = 0) => words.filter((x) => norm(x.w) === w)[nth].s;
const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};
const T = {
  guia: at('guía'), reels: at('reels'), este: at('este'), sola: at('sola'), frase: at('frase'),
  dices: at('dices'), claude: at('claude'), hazme: at('hazme'), ia: at('ia'),
  guion: at('guion'), voz: at('voz'), anim: at('animación'), sonido: at('sonido'), portada: at('portada'),
  tu: at('tú'), apruebas: at('apruebas'), guia2: at('guía', 1), instal: at('instalación'), windows: at('windows'), mac: at('mac'),
  prompts: at('prompts'), copiar: at('copiar'), link: at('link'),
};
const SCENES = [0, 4.8, 8.8, T.tu, 16.08, T.link - 0.1];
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

const Txt: React.FC<{size: number; color?: string; children: React.ReactNode; mono?: boolean}> = ({size, color = C.ink, children, mono}) => (
  <span style={{fontFamily: mono ? 'monospace' : FONT, fontSize: size, color, lineHeight: 1.1, whiteSpace: 'nowrap'}}>{children}</span>
);
const Chip: React.FC<{children: React.ReactNode; color?: string; bg?: string}> = ({children, color = C.ink, bg = C.white}) => (
  <div style={{background: bg, color, fontFamily: FONT, fontSize: 34, borderRadius: 999, padding: '12px 26px', boxShadow: '0 12px 28px -14px rgba(18,20,60,.35)', whiteSpace: 'nowrap'}}>{children}</div>
);

// ---------- piezas compartidas de los anuncios ----------
const Check: React.FC<{size?: number; color?: string}> = ({size = 34, color = C.ink}) => (
  <svg viewBox="0 0 24 24" width={size} height={size}><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke={color} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const Cross: React.FC<{size?: number}> = ({size = 34}) => (
  <svg viewBox="0 0 24 24" width={size} height={size}><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" /></svg>
);
const Vid: React.FC<{src: string; from: number; at: number}> = ({src, from, at: s}) => (
  <Sequence from={f(s)} layout="none">
    <OffthreadVideo src={staticFile(src)} muted startFrom={from} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
  </Sequence>
);
// portada de la guía (como la del PDF real)
const Cover: React.FC<{t: number; rows?: [number, string][]}> = ({t, rows}) => (
  <div style={{position: 'absolute', inset: 0, padding: 46, display: 'grid', alignContent: 'start', gap: 22}}>
    <div style={{justifySelf: 'start', border: '2px solid rgba(142,155,255,.5)', borderRadius: 999, padding: '8px 20px'}}><Txt size={24} color={C.lav} mono>GUÍA COMPLETA</Txt></div>
    <div style={{fontFamily: FONT, fontSize: 64, lineHeight: 1, color: C.white, letterSpacing: '-0.02em'}}>Reels in<br />one touch.</div>
    <div style={{fontFamily: FONT, fontSize: 40, lineHeight: 1.05, color: C.lav}}>De una idea a un reel listo para publicar.</div>
    {rows ? (
      <div style={{display: 'grid', gap: 16, marginTop: 14}}>
        {rows.map(([s, l], i) => {
          const k = easeOut(Math.min(1, Math.max(0, (t - s) / 0.35)));
          return (
            <div key={l} style={{display: 'flex', alignItems: 'center', gap: 16, opacity: k, transform: `translateX(${(1 - k) * 80}px)`}}>
              <span style={{fontFamily: 'monospace', fontSize: 30, color: C.lav}}>0{i + 1}</span>
              <span style={{fontFamily: FONT, fontSize: 38, color: C.white}}>{l}</span>
            </div>
          );
        })}
      </div>
    ) : (
      <div style={{display: 'flex', gap: 14, marginTop: 16}}>
        {['reel1.mp4', 'reel2.mp4', 'reel3.mp4'].map((v, i) => (
          <div key={v} style={{position: 'relative', width: 130, height: 231, borderRadius: 16, overflow: 'hidden', background: '#000', transform: `translateY(${i === 1 ? -14 : 0}px)`, boxShadow: '0 14px 30px -12px rgba(0,0,0,.7)'}}>
            <Vid src={v} from={150 + i * 90} at={0} />
          </div>
        ))}
      </div>
    )}
  </div>
);
// píldora final + estallido de puntos
const LinkPill: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
    <Txt size={76} color={C.white}>LINK EN MI BIO</Txt>
  </div>
);
const Burst: React.FC<{s: number; y: number}> = ({s, y}) => {
  const frame = useCurrentFrame(); const t = frame / FPS - s;
  if (t < 0 || t > 1.1) return null;
  const k = easeOut(Math.min(1, t / 0.9));
  const cols = [C.yellow, C.pink, C.blue, C.green];
  return (
    <>
      {Array.from({length: 18}).map((_, i) => {
        const a = (i / 18) * Math.PI * 2; const r = 160 + k * (260 + (i % 3) * 70);
        return <i key={i} style={{position: 'absolute', left: 540 + Math.cos(a) * r * 1.25 - 9, top: y + Math.sin(a) * r * 0.7 - 9, width: 18, height: 18,
          borderRadius: i % 2 ? 4 : 9, background: cols[i % 4], opacity: 1 - k, transform: `rotate(${k * 200}deg) scale(${1 - k * 0.4})`}} />;
      })}
    </>
  );
};
const Arrow: React.FC<{s: number}> = ({s}) => {
  const frame = useCurrentFrame(); const bob = Math.sin((frame - f(s)) / 4) * 14;
  return <Pop s={s + 0.15}><svg viewBox="0 0 24 24" width="120" height="120" style={{transform: `translateY(${bob}px)`}}><path d="M12 4v15M5 12l7 7 7-7" fill="none" stroke={C.blue} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg></Pop>;
};
const Head: React.FC<{y?: number; s: number; size: number; color?: string; children: React.ReactNode}> = ({y = 320, s, size, color, children}) => (
  <Row y={y}><Reveal s={s}><Big size={size} color={color}>{children}</Big></Reveal></Row>
);

const Ask: React.FC<{t: number}> = ({t}) => {
  const text = 'Hazme un vídeo sobre por qué el cielo es azul';
  const n = Math.max(0, Math.min(text.length, Math.floor((t - T.hazme) / 0.04)));
  return (
    <div style={{position: 'absolute', inset: '30px 34px', display: 'flex', alignItems: 'flex-end', gap: 22}}>
      <div style={{flex: 1, fontFamily: FONT, fontSize: 50, lineHeight: 1.15, color: C.ink}}>{n === 0 ? <span style={{color: '#9AA0B4'}}>Escribe aquí…</span> : text.slice(0, n)}<span style={{color: C.blue, opacity: Math.floor(t * 3.5) % 2 ? 1 : 0}}>|</span></div>
      <div style={{width: 84, height: 84, borderRadius: 42, background: CLAUDE_COLOR, display: 'grid', placeItems: 'center'}}>
        <svg viewBox="0 0 24 24" width="40" height="40"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
    </div>
  );
};
const Jobs: React.FC<{t: number}> = ({t}) => {
  const rows: [number, string, string][] = [[T.guion, 'Guion', C.yellow], [T.voz, 'Voz', C.pink], [T.anim, 'Animación', C.blue], [T.sonido, 'Sonido', C.green], [T.portada, 'Portada', C.yellow]];
  return (
    <div style={{position: 'absolute', inset: 50, display: 'grid', alignContent: 'center', gap: 24}}>
      {rows.map(([s, l, c]) => {
        const k = easeOut(Math.min(1, Math.max(0, (t - s) / 0.35)));
        return (
          <div key={l} style={{display: 'flex', alignItems: 'center', gap: 24, opacity: 0.2 + k * 0.8}}>
            <div style={{width: 76, height: 76, borderRadius: 22, background: c, display: 'grid', placeItems: 'center', transform: `scale(${0.6 + 0.4 * back(k)}) rotate(${(1 - k) * -30}deg)`}}><Check size={40} color={c === C.blue ? '#fff' : C.ink} /></div>
            <Txt size={62}>{l}</Txt>
          </div>
        );
      })}
    </div>
  );
};
const Page: React.FC<{t: number}> = ({t}) => {
  const copied = t > T.copiar;
  return (
    <div style={{position: 'absolute', inset: 44, display: 'grid', alignContent: 'start', gap: 20}}>
      <Txt size={24} color={C.blue} mono>03 · INSTALACIÓN</Txt>
      <div style={{fontFamily: FONT, fontSize: 48, lineHeight: 1.02, color: C.ink}}>Instalación<br />paso a paso</div>
      <div style={{display: 'flex', gap: 12}}>
        <Pop s={T.windows}><Chip>Windows</Chip></Pop><Pop s={T.mac}><Chip>Mac</Chip></Pop>
      </div>
      {[0.92, 0.8, 0.86, 0.6].map((w, i) => <i key={i} style={{height: 12, width: `${w * 100}%`, borderRadius: 6, background: '#DCD9D0'}} />)}
      <div style={{marginTop: 8, opacity: t > T.prompts - 0.1 ? 1 : 0, transform: `translateY(${t > T.prompts - 0.1 ? 0 : 30}px)`, background: C.navy, borderRadius: 18, padding: '20px 22px', display: 'grid', gap: 14}}>
        <Txt size={30} color="#6EC6FF" mono>Hazme un vídeo sobre…</Txt>
        <div style={{justifySelf: 'end', background: copied ? C.green : C.white, borderRadius: 12, padding: '8px 20px', transform: `scale(${copied && t < T.copiar + 0.2 ? 0.92 : 1})`}}><Txt size={28}>{copied ? 'Copiado ✓' : 'Copiar'}</Txt></div>
      </div>
    </div>
  );
};

// ---------- la forma que se transforma ----------
type K = [number, number, number, number, number, number, string];
const MORPH: K[] = [
  [0, 540, 900, 600, 760, 30, C.navy],
  [4.8, 540, 930, 940, 250, 40, C.white],
  [8.8, 540, 960, 760, 760, 36, C.white],
  [T.tu, 540, 940, 430, 764, 44, '#000000'],
  [16.08, 540, 960, 600, 820, 20, C.cream],
  [T.link - 0.1, 540, 1150, 780, 190, 95, C.blue],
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


const Morph: React.FC = () => {
  const frame = useCurrentFrame(); const t = frame / FPS;
  const m = morphAt(t);
  const stages = [<Cover t={t} />, <Ask t={t} />, <Jobs t={t} />, <Vid src='reel3.mp4' from={90} at={T.tu} />, <Page t={t} />, <LinkPill />];
  return (
    <div style={{position: 'absolute', left: m.cx - m.w / 2, top: m.cy - m.h / 2, width: m.w, height: m.h, borderRadius: m.r, background: m.color,
      overflow: 'hidden', boxShadow: '0 40px 80px -30px rgba(18,20,60,.35)', transform: m.i === 0 ? `scale(${0.6 + 0.4 * back(easeOut(Math.min(1, t / 0.7)))}) rotate(${(1 - easeOut(Math.min(1, t / 0.7))) * -8}deg)` : undefined}}>
      {stages.map((el, i) => <div key={i} style={{position: 'absolute', inset: 0, opacity: stageVis(t, i)}}>{el}</div>)}
    </div>
  );
};

const World: React.FC = () => {
  const S = (i: number, el: React.ReactNode) => <div style={{position: 'absolute', left: 0, right: 0, top: i * H, height: H}}>{el}</div>;
  return (<>
      {S(0, <>
        <Head y={290} s={0} size={92}>HE CREADO</Head>
        <Head y={400} s={0.45} size={120} color={C.blue}>UNA GUÍA</Head>
        <Head y={1360} s={T.sola - 0.3} size={70} color={C.blue}>CON UNA SOLA FRASE</Head>
      </>)}
      {S(1, <>
        <Head s={4.8} size={96}>TÚ ESCRIBES</Head>
        <Row y={560}><Pop s={T.claude} rot={-10}><ClaudeMark size={96} /></Pop></Row>
      </>)}
      {S(2, <Head s={8.8} size={88}>LA IA HACE TODO</Head>)}
      {S(3, <>
        <Head s={T.tu} size={78}>TÚ SOLO APRUEBAS</Head>
        <Row y={1400}><Pop s={T.apruebas}><Chip color={C.ink} bg={C.yellow}>Guion aprobado ✓</Chip></Pop></Row>
      </>)}
      {S(4, <Head s={T.guia2} size={100}>EN LA GUÍA</Head>)}
      {S(5, <Row y={1330}><Arrow s={T.link} /></Row>)}
</>);
};

const CAM_S: [number, number][] = [[0, 1.0], [T.sola, 1.04], [4.8, 1.0], [T.hazme, 1.1], [8.8, 0.98], [T.anim, 1.04], [T.tu, 1.0], [T.apruebas, 1.06], [16.08, 1.0], [T.prompts, 1.08], [T.link - 0.1, 1.0], [T.link, 1.06]];
const CAM_Y: [number, number][] = [[0, 800], [T.sola, 1100], [4.8, 820], [T.hazme, 930], [8.8, 900], [T.anim, 960], [T.tu, 900], [T.apruebas, 1180], [16.08, 860], [T.prompts, 1150], [T.link - 0.1, 1000], [T.link, 1200]];
const CAM_X: [number, number][] = [[0, 540]];

export const Anuncio1: React.FC = () => {
  const frame = useCurrentFrame(); const t = frame / FPS;
  const [handle] = useState(() => delayRender('fuente'));
  useEffect(() => {
    const fonts = [new FontFace('Montserrat', `url(${staticFile('Montserrat-800.woff2')})`, {weight: '800'})];
    Promise.all(fonts.map((x) => x.load())).then((xs) => { xs.forEach((x) => document.fonts.add(x)); continueRender(handle); });
  }, [handle]);
  const pan = keyed(t, SCENES.map((s, i) => [s, i * H] as [number, number]), 0.6, Easing.bezier(0.7, 0, 0.2, 1));
  const s = keyed(t, CAM_S, 0.7); const fy = keyed(t, CAM_Y, 0.7); const fx = keyed(t, CAM_X, 0.7);
  const dx = (540 - fx) * s * 0.9; const dy = (960 - fy) * s * 0.55;
  const hits = [T.frase, T.portada, T.apruebas, T.link];
  const k = Math.max(0, ...hits.map((h) => (frame >= f(h) && frame < f(h) + 9 ? (9 - (frame - f(h))) / 9 : 0)));
  const shake = `translate(${Math.sin(frame * 2.7) * 10 * k}px, ${Math.cos(frame * 3.1) * 8 * k}px)`;
  const black = interpolate(frame, [ANUNCIO1_FRAMES - 18, ANUNCIO1_FRAMES - 1], [0, 1], clamp);
  return (
    <AbsoluteFill style={{background: C.light, fontWeight: 800}}>
      <Backdrop cam={pan} />
      <AbsoluteFill style={{transform: `${shake} translate(${dx}px, ${dy}px) scale(${s})`, transformOrigin: '540px 960px'}}>
        <AbsoluteFill style={{transform: `translateY(${-pan}px)`}}><World /></AbsoluteFill>
        <Morph />
        <Burst s={T.link} y={1150} />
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
