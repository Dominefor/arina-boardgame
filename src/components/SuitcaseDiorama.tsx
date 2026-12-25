import { useEffect, useRef, useState } from 'react';
import { BOARD_CELLS, HERO_MAP } from '../game/data';
import { getHomeHealedCount, isPierUnlocked } from '../game/rules';
import type { ButtonColor, GameState, PlayerState } from '../game/types';

interface SuitcaseDioramaProps {
  state: GameState;
  reachableCells: number[];
  onCellClick: (cellId: number) => void;
  onOpenNotebook: () => void;
  onOpenKeyMinigame: () => void;
  onOpenBridgeMinigame: () => void;
  onOpenCheckpoint: (cellId: 4 | 10 | 11 | 16) => void;
}

// Exact coordinates for the 16 tactile sewing buttons across the handcrafted SVG suitcase (viewBox 1120 × 390)
const CELL_COORDS: Record<number, { x: number; y: number }> = {
  1: { x: 112, y: 244 },  // СТАРТ near yellow/red house
  2: { x: 192, y: 278 },  // Огород near wooden fence & garden beds
  3: { x: 256, y: 252 },  // Тропинка leading to pier
  4: { x: 320, y: 214 },  // СТОП! ПРИСТАНЬ directly on popsicle-stick pier
  5: { x: 392, y: 228 },  // Открытое море
  6: { x: 454, y: 202 },  // Морская буря
  7: { x: 516, y: 232 },  // Спина Крокодила
  8: { x: 582, y: 266 },  // Берег Разбойников
  9: { x: 642, y: 242 },  // Решётка Темницы
  10: { x: 582, y: 184 }, // СТОП! КЛЮЧ directly below castle archway
  11: { x: 758, y: 214 }, // СТОП! МОСТ directly ON the monkey rope bridge!
  12: { x: 842, y: 246 }, // Логово Льва
  13: { x: 906, y: 214 }, // Больница в Джунглях
  14: { x: 966, y: 250 }, // Поляна Вожака
  15: { x: 1020, y: 204 }, // Тянитолкай
  16: { x: 1006, y: 302 }, // ФИНИШ Корабль в бухте
};

const STOP_CELLS = new Set<number>([4, 10, 11, 16]);

const BUTTON_COLORS: Record<ButtonColor, { face: string; rim: string; hi: string; hole: string }> = {
  green: { face: '#3E8F57', rim: '#1B4B2A', hi: '#82D499', hole: '#11301B' },
  blue: { face: '#2A7EB8', rim: '#134266', hi: '#7AC4F0', hole: '#0B2A42' },
  yellow: { face: '#DFAC2B', rim: '#825B0A', hi: '#FDE48B', hole: '#523904' },
  red: { face: '#CF4436', rim: '#731E17', hi: '#F28B80', hole: '#4A120D' },
};

function buildRopePath(): string {
  const ordered = Array.from({ length: 16 }, (_, i) => CELL_COORDS[i + 1]);
  let d = `M ${ordered[0].x} ${ordered[0].y}`;
  for (let i = 1; i < ordered.length; i++) {
    const prev = ordered[i - 1];
    const curr = ordered[i];
    const mx = (prev.x + curr.x) / 2;
    const my = (prev.y + curr.y) / 2 + (i % 2 === 0 ? -8 : 8);
    d += ` Q ${mx} ${my} ${curr.x} ${curr.y}`;
  }
  return d;
}

const ROPE_PATH = buildRopePath();

const QUICK_ZONES = [
  { id: 'home', label: '🏠 Дом', scrollFrac: 0 },
  { id: 'sea', label: '🌊 Море', scrollFrac: 0.3 },
  { id: 'castle', label: '🏰 Замок', scrollFrac: 0.56 },
  { id: 'jungle', label: '🌴 Джунгли', scrollFrac: 1 },
] as const;

export function SuitcaseDiorama({
  state,
  reachableCells,
  onCellClick,
  onOpenNotebook,
  onOpenKeyMinigame,
  onOpenBridgeMinigame,
  onOpenCheckpoint,
}: SuitcaseDioramaProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [selectedInfoCell, setSelectedInfoCell] = useState<number | null>(null);
  const activePlayer = state.players[state.activePlayerIndex];
  const homeHealed = getHomeHealedCount(state);
  const pierOpen = isPierUnlocked(state);
  const finishOpen = state.hasTyanitolkay && state.players.every((p) => p.position === 16);

  // Auto-center scroll container on the active player's button on mobile/narrow viewports
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollWidth <= el.clientWidth + 4) return;

    const coord = CELL_COORDS[activePlayer.position];
    const ratio = coord.x / 1120;
    const targetLeft = ratio * el.scrollWidth - el.clientWidth / 2;
    el.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
  }, [activePlayer.position, activePlayer.id]);

  const jumpToZone = (frac: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    el.scrollTo({ left: maxScroll * frac, behavior: 'smooth' });
  };

  // Compute offset per player when multiple heroes share the same button —
  // positioned above/beside button center so button numbers stay legible!
  const occupancyGroups = new Map<number, PlayerState[]>();
  state.players.forEach((p) => {
    const list = occupancyGroups.get(p.position) || [];
    list.push(p);
    occupancyGroups.set(p.position, list);
  });

  const getPlayerSvgPos = (p: PlayerState) => {
    const base = CELL_COORDS[p.position];
    const group = occupancyGroups.get(p.position) || [p];
    const idx = group.findIndex((x) => x.id === p.id);
    const total = group.length;
    const isActive = p.id === activePlayer.id;
    if (total === 1) {
      return { x: base.x + 2, y: base.y - (isActive ? 34 : 29) };
    }
    const spread = Math.min(62, Math.max(30, total * 19));
    const offsetX = -spread / 2 + (idx * spread) / Math.max(1, total - 1);
    const offsetY = (idx % 2 === 0 ? -36 : -26) - (isActive ? 5 : 0);
    return { x: base.x + offsetX, y: base.y + offsetY };
  };

  const isCheckpointLocked = (cellId: number): boolean => {
    if (cellId === 4) return !pierOpen;
    if (cellId === 10) return !state.keyStolen;
    if (cellId === 11) return !state.bridgeCrossed;
    if (cellId === 16) return !finishOpen;
    return false;
  };

  const handleSvgButtonClick = (cellId: number) => {
    if (reachableCells.includes(cellId)) {
      setSelectedInfoCell(null);
      onCellClick(cellId);
      return;
    }
    if (STOP_CELLS.has(cellId) && isCheckpointLocked(cellId)) {
      setSelectedInfoCell(null);
      onOpenCheckpoint(cellId as 4 | 10 | 11 | 16);
      return;
    }
    setSelectedInfoCell((prev) => (prev === cellId ? null : cellId));
  };

  // Render inactive tokens first so active player token always sits on top!
  const sortedPlayers = [...state.players].sort((a, b) => {
    if (a.id === activePlayer.id) return 1;
    if (b.id === activePlayer.id) return -1;
    return a.id - b.id;
  });

  return (
    <div className="space-y-1.5">
      {/* Quick jump pills (visible on mobile/tablet where horizontal scroll is active) */}
      <div className="flex items-center justify-between gap-1.5 lg:hidden px-0.5">
        {QUICK_ZONES.map((z) => (
          <button
            key={z.id}
            type="button"
            onClick={() => jumpToZone(z.scrollFrac)}
            className="flex-1 rounded-xl bg-[#FFF8EA] border border-[#B8986B] shadow-[0_2px_0_#A38256] px-1.5 py-1.5 text-[11px] font-extrabold text-[#3B2A1A] active:translate-y-0.5 whitespace-nowrap cursor-pointer min-h-[36px]"
          >
            {z.label}
          </button>
        ))}
      </div>

      {/* Handcrafted Thick Cardboard Suitcase Frame */}
      <div className="rounded-3xl p-1.5 sm:p-2 cardboard-surface relative w-full">
        <div
          ref={scrollRef}
          className="overflow-x-auto no-scrollbar rounded-2xl suitcase-well bg-[#216D9E] p-0.5 touch-pan-x relative"
        >
          <svg
            viewBox="0 0 1120 390"
            preserveAspectRatio="xMidYMid meet"
            className="block w-full min-w-[820px] lg:min-w-0 lg:w-full max-w-[1180px] max-h-[430px] mx-auto h-auto select-none rounded-[14px]"
            role="img"
            aria-label="Игровое поле-диорама в чемоданчике с 16 пуговицами маршрута"
          >
            <defs>
              {/* Subtle kraft & felt tactile grain filter */}
              <filter id="feltGrain" x="0%" y="0%" width="100%" height="100%">
                <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="2" stitchTiles="stitch" result="noise" />
                <feColorMatrix type="saturate" values="0" in="noise" result="gray" />
                <feComponentTransfer in="gray" result="soft">
                  <feFuncA type="linear" slope="0.065" />
                </feComponentTransfer>
                <feBlend mode="multiply" in="SourceGraphic" in2="soft" />
              </filter>

              <filter id="feltShadow" x="-12%" y="-12%" width="128%" height="134%">
                <feDropShadow dx="0" dy="4" stdDeviation="3" floodColor="#1D1208" floodOpacity="0.38" />
              </filter>
              <filter id="softShadow" x="-20%" y="-20%" width="140%" height="150%">
                <feDropShadow dx="0" dy="5" stdDeviation="3.2" floodColor="#1A1006" floodOpacity="0.44" />
              </filter>
              <filter id="cardSignShadow" x="-15%" y="-15%" width="135%" height="145%">
                <feDropShadow dx="0" dy="2.5" stdDeviation="1.8" floodColor="#1F1308" floodOpacity="0.35" />
              </filter>
              <filter id="tokenDropShadow" x="-30%" y="-25%" width="160%" height="175%">
                <feDropShadow dx="0" dy="5" stdDeviation="2.6" floodColor="#140C04" floodOpacity="0.52" />
              </filter>

              {/* Subtle stitched felt dot pattern */}
              <pattern id="feltDots" width="12" height="12" patternUnits="userSpaceOnUse">
                <circle cx="3" cy="3" r="0.95" fill="#FFFFFF" opacity="0.1" />
                <circle cx="9" cy="9" r="0.85" fill="#000000" opacity="0.09" />
              </pattern>

              {/* Gradients */}
              <linearGradient id="seaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3590C9" />
                <stop offset="52%" stopColor="#216D9E" />
                <stop offset="100%" stopColor="#164E75" />
              </linearGradient>
              <linearGradient id="meadowGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#6DB34D" />
                <stop offset="100%" stopColor="#437A2F" />
              </linearGradient>
              <linearGradient id="jungleGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#529E4A" />
                <stop offset="100%" stopColor="#2A632B" />
              </linearGradient>
              <linearGradient id="riverGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#1E6699" />
                <stop offset="48%" stopColor="#5CB1E6" />
                <stop offset="100%" stopColor="#185785" />
              </linearGradient>
              <linearGradient id="sandGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#EDD29D" />
                <stop offset="100%" stopColor="#C99F61" />
              </linearGradient>
              <linearGradient id="towerGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#B8B3A8" />
                <stop offset="100%" stopColor="#7C786E" />
              </linearGradient>
              <linearGradient id="woodPlank" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#EAD0A4" />
                <stop offset="55%" stopColor="#CFA570" />
                <stop offset="100%" stopColor="#AD824F" />
              </linearGradient>
              <linearGradient id="palmGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#72C954" />
                <stop offset="100%" stopColor="#2D6E21" />
              </linearGradient>
            </defs>

            {/* ============ BASE SEA LAYER ============ */}
            <rect x="0" y="0" width="1120" height="390" fill="url(#seaGrad)" />
            <rect x="0" y="0" width="1120" height="390" fill="url(#feltDots)" />

            {/* Subtle sea wave felt appliques */}
            <g className="diorama-wave" opacity="0.68">
              <path d="M338 96 Q368 83 398 96 T458 96" fill="none" stroke="#BFE6FA" strokeWidth="7" strokeLinecap="round" />
              <path d="M396 290 Q428 276 460 290 T524 290" fill="none" stroke="#A6D9F5" strokeWidth="6.5" strokeLinecap="round" />
            </g>
            <g className="diorama-wave-alt" opacity="0.6">
              <path d="M446 156 Q476 144 506 156" fill="none" stroke="#C5E9FC" strokeWidth="6" strokeLinecap="round" />
              <path d="M352 356 Q388 342 424 356 T496 356" fill="none" stroke="#9ED3F0" strokeWidth="6.5" strokeLinecap="round" />
            </g>

            {/* ============ ZONE 1: HOME MEADOW (LEFT) WITH STITCHED EDGE ============ */}
            <g filter="url(#feltShadow)">
              <path
                d="M0 0 H298 Q268 78 308 148 Q330 212 278 278 Q248 332 288 390 H0 Z"
                fill="url(#meadowGrad)"
              />
              <path
                d="M0 0 H298 Q268 78 308 148 Q330 212 278 278 Q248 332 288 390 H0 Z"
                fill="url(#feltDots)"
              />
              {/* Stitched cream thread border along shoreline */}
              <path
                d="M291 2 Q261 78 301 148 Q323 212 271 278 Q241 332 281 388"
                fill="none"
                stroke="#F5E8C8"
                strokeWidth="2.2"
                strokeDasharray="6 6"
                opacity="0.72"
              />
              {/* Darker felt bush tufts */}
              <path d="M0 0 H108 C92 48 64 76 16 98 L0 105 Z" fill="#326324" />
              <path d="M180 0 C198 40 245 48 276 28 L298 0 Z" fill="#366B28" />
            </g>

            {/* Garden soil beds (Огород) */}
            <g transform="translate(118, 286)" filter="url(#feltShadow)">
              <rect x="0" y="0" width="96" height="48" rx="9" fill="#6F4B2B" stroke="#4A2E14" strokeWidth="2.2" />
              <line x1="12" y1="13" x2="84" y2="13" stroke="#966D42" strokeWidth="5.5" strokeLinecap="round" />
              <line x1="12" y1="24" x2="84" y2="24" stroke="#966D42" strokeWidth="5.5" strokeLinecap="round" />
              <line x1="12" y1="35" x2="84" y2="35" stroke="#966D42" strokeWidth="5.5" strokeLinecap="round" />
              {[22, 42, 62, 78].map((cx) => (
                <g key={cx}>
                  <circle cx={cx} cy="12" r="3.2" fill="#EC812D" />
                  <path d={`M${cx} 10 l-2.2 -4.2 m2.2 4.2 l2.2 -4.2`} stroke="#459436" strokeWidth="1.7" strokeLinecap="round" />
                </g>
              ))}
            </g>

            {/* Little Wooden Fence */}
            <g transform="translate(18, 272)" filter="url(#feltShadow)">
              <rect x="0" y="14" width="84" height="6" rx="2" fill="#B5834B" stroke="#6B4720" strokeWidth="1.6" />
              <rect x="0" y="29" width="84" height="6" rx="2" fill="#B5834B" stroke="#6B4720" strokeWidth="1.6" />
              {[6, 22, 38, 54, 70].map((fx) => (
                <path
                  key={fx}
                  d={`M${fx} 4 L${fx + 4.5} 0 L${fx + 9} 4 V42 H${fx} Z`}
                  fill="#D6A66E"
                  stroke="#6B4720"
                  strokeWidth="1.5"
                />
              ))}
            </g>

            {/* Aybolit's Cozy Yellow-Red Felt House */}
            <g transform="translate(46, 68)" filter="url(#softShadow)">
              {/* Chimney */}
              <rect x="92" y="12" width="16" height="32" rx="3" fill="#9E3B30" stroke="#5E2019" strokeWidth="2" />
              <circle cx="100" cy="4" r="6.5" fill="#FFF8EA" className="diorama-smoke" />
              <circle cx="102" cy="2" r="5" fill="#FFF8EA" className="diorama-smoke diorama-smoke-delay" />
              {/* House body */}
              <rect x="18" y="58" width="96" height="72" rx="6" fill="#F4CF43" stroke="#9C7814" strokeWidth="2.5" />
              {/* Subtle roof shadow on wall */}
              <rect x="18" y="58" width="96" height="8" fill="#B88914" opacity="0.28" />
              {/* Pitched felt red roof */}
              <path d="M4 66 L66 12 L128 66 Z" fill="#D14435" stroke="#751E15" strokeWidth="3" strokeLinejoin="round" />
              {/* Stitched roof trim */}
              <path d="M18 60 L66 20 L114 60" fill="none" stroke="#F9B4A8" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.65" />
              {/* Attic round window */}
              <circle cx="66" cy="47" r="10.5" fill="#78BCE6" stroke="#5C3A1B" strokeWidth="2.5" />
              <line x1="66" y1="36.5" x2="66" y2="57.5" stroke="#5C3A1B" strokeWidth="2" />
              <line x1="55.5" y1="47" x2="76.5" y2="47" stroke="#5C3A1B" strokeWidth="2" />
              {/* Door */}
              <rect x="33" y="88" width="26" height="42" rx="4" fill="#8C5A32" stroke="#4D2E14" strokeWidth="2" />
              <circle cx="53" cy="110" r="2.2" fill="#F4CE6A" />
              {/* Square window */}
              <rect x="73" y="84" width="26" height="24" rx="3" fill="#8DD0F5" stroke="#5C3A1B" strokeWidth="2" />
              <line x1="86" y1="84" x2="86" y2="108" stroke="#5C3A1B" strokeWidth="2" />
              <line x1="73" y1="96" x2="99" y2="96" stroke="#5C3A1B" strokeWidth="2" />
            </g>

            {/* Wooden Popsicle-Stick Pier (СТОП! ПРИСТАНЬ) with water drop shadow & grain */}
            <g transform="translate(274, 178)" filter="url(#softShadow)">
              {/* Soft shadow cast on blue sea water */}
              <rect x="6" y="16" width="90" height="72" rx="10" fill="#0E3859" opacity="0.34" />
              {/* Pier support posts into water */}
              <rect x="10" y="68" width="9" height="24" rx="3" fill="#6B4720" />
              <rect x="76" y="68" width="9" height="24" rx="3" fill="#6B4720" />
              <rect x="44" y="72" width="8" height="22" rx="3" fill="#6B4720" />
              {/* Crossbeams */}
              <rect x="2" y="18" width="92" height="10" rx="3" fill="#996838" stroke="#543316" strokeWidth="1.6" />
              <rect x="2" y="54" width="92" height="10" rx="3" fill="#996838" stroke="#543316" strokeWidth="1.6" />
              {/* Vertical rounded popsicle sticks with wood grain line */}
              {[4, 19, 34, 49, 64, 79].map((px) => (
                <g key={px}>
                  <rect
                    x={px}
                    y="0"
                    width="12.5"
                    height="78"
                    rx="6"
                    fill="url(#woodPlank)"
                    stroke="#75512B"
                    strokeWidth="1.5"
                  />
                  <line x1={px + 4} y1="10" x2={px + 4} y2="66" stroke="#9C7141" strokeWidth="0.9" opacity="0.45" />
                </g>
              ))}
            </g>

            {/* ============ ZONE 2: SEA — BOAT & CROCODILE STRICTLY ON WATER (CELLS 5–7) ============ */}
            {/* Little White Sailboat bobbing above cells 5–6 */}
            <g transform="translate(418, 72)">
              <g className="diorama-boat" filter="url(#softShadow)">
                <ellipse cx="29" cy="68" rx="28" ry="6" fill="#0F3E61" opacity="0.35" />
                <path d="M0 54 Q28 69 58 54 L50 68 H8 Z" fill="#8C5A32" stroke="#4D2E14" strokeWidth="2.2" />
                <line x1="29" y1="6" x2="29" y2="54" stroke="#5C3A1B" strokeWidth="3.2" />
                <path d="M27 8 L4 48 H27 Z" fill="#FFF9EE" stroke="#C9AE83" strokeWidth="1.5" />
                <path d="M31 10 L53 48 H31 Z" fill="#FFF9EE" stroke="#C9AE83" strokeWidth="1.5" />
                <path d="M31 30 L43 30 L47 38 L31 38 Z" fill="#CE4538" />
                {/* Tiny pennant flag */}
                <path d="M29 6 L39 10 L29 14 Z" fill="#CE4538" />
              </g>
            </g>

            {/* Smiling Green Felt Crocodile swimming beneath cells 5–7 */}
            <g transform="translate(342, 290)">
              <g className="diorama-croc" filter="url(#softShadow)">
                <path
                  d="M12 52 Q52 28 96 36 Q128 16 154 24 Q178 30 184 44 Q188 54 166 56 L112 56 Q62 64 12 52 Z"
                  fill="#4E9639"
                  stroke="#224D17"
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                />
                <path d="M34 40 l7 -9 l7 8 l8 -9 l7 8 l8 -8 l6 8" fill="#70C251" stroke="#224D17" strokeWidth="1.6" />
                <path d="M122 44 Q152 50 178 44" fill="none" stroke="#FFF8EA" strokeWidth="3" strokeLinecap="round" />
                <path d="M134 46 l3 4 l3 -3 l3 4 l3 -3 l3 3" fill="none" stroke="#FFF8EA" strokeWidth="2" />
                <circle cx="136" cy="24" r="6.8" fill="#4E9639" stroke="#224D17" strokeWidth="2" />
                <circle cx="137" cy="23" r="3.2" fill="#FFF8EA" />
                <circle cx="138" cy="23" r="1.5" fill="#1F2937" />
                <path d="M6 58 Q48 64 96 58 T194 57" fill="none" stroke="#B7E4FA" strokeWidth="4.2" strokeLinecap="round" opacity="0.85" />
              </g>
            </g>

            {/* Sandy Shore Island around Barmaley's Castle with stitched rim */}
            <g filter="url(#feltShadow)">
              <path
                d="M526 244 Q556 200 622 204 Q686 206 694 268 Q686 306 618 308 Q544 304 526 244 Z"
                fill="url(#sandGrad)"
              />
              <path
                d="M534 244 Q560 208 622 211 Q679 213 686 268 Q679 298 618 301 Q552 297 534 244 Z"
                fill="none"
                stroke="#FFF4DB"
                strokeWidth="1.8"
                strokeDasharray="5 5"
                opacity="0.72"
              />
            </g>

            {/* ============ ZONE 3: RIVER, MONKEY BRIDGE & JUNGLE (RIGHT) ============ */}
            {/* Green bank drawn BEFORE castle & УЛИКИ so nothing ever clips! */}
            <g filter="url(#feltShadow)">
              <path
                d="M666 0 H1120 V390 H646 Q680 330 662 246 Q650 176 680 96 Q690 48 666 0 Z"
                fill="url(#jungleGrad)"
              />
              <path
                d="M666 0 H1120 V390 H646 Q680 330 662 246 Q650 176 680 96 Q690 48 666 0 Z"
                fill="url(#feltDots)"
              />
              {/* Stitched cream border along jungle bank */}
              <path
                d="M674 4 Q696 48 687 96 Q658 176 669 246 Q686 330 654 386"
                fill="none"
                stroke="#E8F5DF"
                strokeWidth="2.1"
                strokeDasharray="6 6"
                opacity="0.6"
              />
            </g>

            {/* Blue Satin River Ribbon */}
            <g>
              <path
                d="M708 0 Q724 72 746 146 Q770 226 760 296 Q748 348 776 390 H838 Q812 344 824 288 Q834 218 804 140 Q782 72 764 0 Z"
                fill="url(#riverGrad)"
              />
              <path d="M742 30 Q756 90 774 146" fill="none" stroke="#C5E9FC" strokeWidth="4" strokeLinecap="round" opacity="0.58" />
              <path d="M786 266 Q780 326 804 374" fill="none" stroke="#C5E9FC" strokeWidth="4.2" strokeLinecap="round" opacity="0.58" />
            </g>

            {/* Felt Pebbles along riverbank */}
            <g filter="url(#feltShadow)">
              <ellipse cx="696" cy="296" rx="18" ry="12" fill="#A99E8D" stroke="#6E6658" strokeWidth="1.6" />
              <ellipse cx="722" cy="316" rx="14" ry="10" fill="#8C8375" stroke="#5E574C" strokeWidth="1.6" />
              <ellipse cx="836" cy="322" rx="16" ry="11" fill="#A99E8D" stroke="#6E6658" strokeWidth="1.6" />
            </g>

            {/* Barmaley's Cardboard Castle Tower (with battlement shadows & thick wooden bars) */}
            <g transform="translate(524, 42)" filter="url(#softShadow)">
              {/* Side turret */}
              <rect x="108" y="48" width="28" height="90" rx="3" fill="#8C877D" stroke="#4F4B44" strokeWidth="2" />
              <rect x="104" y="38" width="10" height="12" fill="#A9A59B" stroke="#4F4B44" strokeWidth="1.5" />
              <rect x="120" y="38" width="10" height="12" fill="#A9A59B" stroke="#4F4B44" strokeWidth="1.5" />
              {/* Main tower */}
              <rect x="0" y="26" width="114" height="118" rx="4" fill="url(#towerGrad)" stroke="#4F4B44" strokeWidth="2.5" />
              {/* Shadow band under battlements */}
              <rect x="2" y="26" width="110" height="9" fill="#3D3831" opacity="0.28" />
              {[0, 26, 52, 78, 98].map((bx) => (
                <rect key={bx} x={bx} y="10" width="16" height="18" rx="2" fill="#B5B0A6" stroke="#4F4B44" strokeWidth="2" />
              ))}
              {/* Prison arch doorway */}
              <path d="M24 144 V92 A33 33 0 0 1 90 92 V144 Z" fill="#30261F" stroke="#4F4B44" strokeWidth="2.2" />
              {/* Thick rounded wooden prison bars with bevel highlights */}
              {[34, 46, 58, 70, 82].map((barX) => (
                <g key={barX}>
                  <rect x={barX} y="64" width="5.5" height="80" rx="2.5" fill="#BA864C" stroke="#4F3014" strokeWidth="1.1" />
                  <line x1={barX + 1.8} y1="68" x2={barX + 1.8} y2="140" stroke="#E8C79B" strokeWidth="1" opacity="0.55" />
                </g>
              ))}
              {state.keyStolen && <circle cx="57" cy="100" r="16" fill="#FDE68A" opacity="0.45" />}
            </g>

            {/* Interactive Secret Hideout Envelope (ТАЙНИК) — unclipped, high layer */}
            <g
              transform="translate(532, 8)"
              onClick={onOpenNotebook}
              style={{ cursor: 'pointer' }}
              filter="url(#cardSignShadow)"
              role="button"
              tabIndex={0}
              aria-label="Открыть Поиск ключа и Тайники Бармалея"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenNotebook();
                }
              }}
            >
              <rect x="0" y="0" width="90" height="48" rx="6" fill="#D4AA75" stroke="#6E4A27" strokeWidth="2.2" />
              <path d="M0 4 L45 29 L90 4" fill="#E6C394" stroke="#6E4A27" strokeWidth="1.8" />
              {/* Red or Emerald Wax Seal */}
              <circle cx="45" cy="24" r="7.2" fill={state.keySolved ? '#2F7A49' : '#B8392E'} stroke="#5C1E17" strokeWidth="1.4" />
              <text x="45" y="43" textAnchor="middle" fontSize="12" fontWeight="900" fill="#3B2A1A">
                ТАЙНИК
              </text>
            </g>

            {/* Interactive Key Search Card Box (ПОДСКАЗКИ) — completely visible beside castle */}
            <g
              transform="translate(636, 32)"
              onClick={onOpenNotebook}
              style={{ cursor: 'pointer' }}
              filter="url(#cardSignShadow)"
              role="button"
              tabIndex={0}
              aria-label="Поиск ключа: Подсказки"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenNotebook();
                }
              }}
            >
              <rect x="0" y="0" width="90" height="58" rx="6" fill="#C49C6B" stroke="#5E3E1E" strokeWidth="2.2" />
              {/* Layered white cards peeking out */}
              <rect x="9" y="4" width="72" height="9" rx="2" fill="#EDE3CE" stroke="#9C7A52" strokeWidth="1" />
              <rect x="8" y="10" width="74" height="14" rx="2" fill="#FFFBF0" stroke="#9C7A52" strokeWidth="1.1" />
              <rect x="6" y="22" width="78" height="32" rx="3" fill="#B08454" stroke="#5E3E1E" strokeWidth="1.3" />
              <text x="45" y="42.5" textAnchor="middle" fontSize="10.8" fontWeight="900" fill="#FFF8EA">
                ПОДСКАЗКИ
              </text>
            </g>

            {/* Finish Bay Cove water smoothly nestled into the jungle around Button 16 */}
            <g>
              <path
                d="M936 390 Q948 286 1018 268 Q1078 256 1120 278 V390 Z"
                fill="url(#seaGrad)"
              />
              <path
                d="M944 388 Q955 294 1020 276 Q1078 264 1118 285"
                fill="none"
                stroke="#E8F5DF"
                strokeWidth="1.9"
                strokeDasharray="6 6"
                opacity="0.65"
              />
              <path
                d="M956 358 Q996 346 1038 358"
                fill="none"
                stroke="#B3E1FA"
                strokeWidth="4.2"
                strokeLinecap="round"
                opacity="0.65"
              />
              {/* Barmaley's Ship waiting right beside button 16 */}
              <g transform="translate(1056, 288)">
                <g className="diorama-boat" filter="url(#softShadow)">
                  <ellipse cx="23" cy="44" rx="23" ry="5" fill="#0F3E61" opacity="0.38" />
                  <path d="M0 32 Q22 44 46 32 L40 44 H6 Z" fill="#6E4424" stroke="#3B210D" strokeWidth="1.8" />
                  <line x1="23" y1="2" x2="23" y2="32" stroke="#3B210D" strokeWidth="2.8" />
                  <path d="M23 4 L44 26 H23 Z" fill="#FFF8EA" stroke="#B8986B" strokeWidth="1.3" />
                  <path d="M23 4 L4 22 H23 Z" fill="#D14435" />
                </g>
              </g>
            </g>

            {/* Wooden Rope Bridge spanning the river (СТОП! МОСТ) */}
            <g transform="translate(692, 180)" filter="url(#softShadow)">
              <rect x="4" y="20" width="136" height="44" rx="6" fill="#113F61" opacity="0.28" />
              <rect x="0" y="-12" width="10" height="62" rx="4" fill="#8C5A32" stroke="#4D2E14" strokeWidth="1.6" />
              <rect x="134" y="-12" width="10" height="62" rx="4" fill="#8C5A32" stroke="#4D2E14" strokeWidth="1.6" />
              <path d="M5 -6 Q72 12 139 -6" fill="none" stroke="#DEC085" strokeWidth="3.8" strokeLinecap="round" />
              <path d="M5 10 Q72 28 139 10" fill="none" stroke="#BA9256" strokeWidth="2.8" strokeLinecap="round" />
              {[10, 26, 42, 58, 74, 90, 106, 120].map((px, i) => (
                <rect
                  key={px}
                  x={px}
                  y={16 + (i === 3 || i === 4 ? 3 : 0)}
                  width="12.5"
                  height="42"
                  rx="4"
                  fill="url(#woodPlank)"
                  stroke="#6E4A27"
                  strokeWidth="1.4"
                />
              ))}
              {/* Two cute swaying felt monkeys */}
              <g transform="translate(34, -30)">
                <g className="diorama-monkey">
                  <circle cx="14" cy="18" r="10" fill="#8A5731" stroke="#4D2E14" strokeWidth="1.6" />
                  <circle cx="5" cy="16" r="4" fill="#8A5731" stroke="#4D2E14" strokeWidth="1.4" />
                  <circle cx="23" cy="16" r="4" fill="#8A5731" stroke="#4D2E14" strokeWidth="1.4" />
                  <ellipse cx="14" cy="20" rx="6.5" ry="5" fill="#E6C296" />
                  <circle cx="11.5" cy="17.5" r="1.4" fill="#2A1B0E" />
                  <circle cx="16.5" cy="17.5" r="1.4" fill="#2A1B0E" />
                  <path d="M11 22 Q14 25 17 22" fill="none" stroke="#4D2E14" strokeWidth="1.3" strokeLinecap="round" />
                  <rect x="6" y="27" width="16" height="16" rx="7" fill="#8A5731" stroke="#4D2E14" strokeWidth="1.6" />
                </g>
              </g>
              <g transform="translate(86, -26)">
                <g className="diorama-monkey-alt">
                  <circle cx="14" cy="18" r="9.5" fill="#A16A3F" stroke="#4D2E14" strokeWidth="1.6" />
                  <circle cx="5" cy="16" r="3.8" fill="#A16A3F" stroke="#4D2E14" strokeWidth="1.4" />
                  <circle cx="23" cy="16" r="3.8" fill="#A16A3F" stroke="#4D2E14" strokeWidth="1.4" />
                  <ellipse cx="14" cy="20" rx="6" ry="4.5" fill="#ECD0AA" />
                  <circle cx="11.5" cy="17.5" r="1.3" fill="#2A1B0E" />
                  <circle cx="16.5" cy="17.5" r="1.3" fill="#2A1B0E" />
                  <path d="M11.5 22 Q14 24.5 16.5 22" fill="none" stroke="#4D2E14" strokeWidth="1.2" strokeLinecap="round" />
                  <rect x="6.5" y="26.5" width="15" height="15" rx="6.5" fill="#A16A3F" stroke="#4D2E14" strokeWidth="1.6" />
                </g>
              </g>
            </g>

            {/* Felt Palm Trees with gradient fronds & shadows */}
            <g transform="translate(946, 22)" filter="url(#softShadow)">
              <path d="M40 124 Q46 72 34 26" fill="none" stroke="#7A4F2B" strokeWidth="12.5" strokeLinecap="round" />
              <path d="M34 26 Q4 6 -22 30 Q6 36 34 26 Z" fill="url(#palmGrad)" stroke="#23571A" strokeWidth="1.8" />
              <path d="M34 26 Q22 -14 -4 -10 Q14 14 34 26 Z" fill="url(#palmGrad)" stroke="#23571A" strokeWidth="1.8" />
              <path d="M34 26 Q66 -12 96 6 Q70 28 34 26 Z" fill="url(#palmGrad)" stroke="#23571A" strokeWidth="1.8" />
              <path d="M34 26 Q72 28 96 60 Q58 50 34 26 Z" fill="url(#palmGrad)" stroke="#1E4A16" strokeWidth="1.8" />
              <path d="M34 26 Q4 44 -14 70 Q18 62 34 26 Z" fill="url(#palmGrad)" stroke="#1E4A16" strokeWidth="1.8" />
            </g>
            <g transform="translate(866, 84) scale(0.75)" filter="url(#softShadow)">
              <path d="M36 96 Q30 62 38 22" fill="none" stroke="#7A4F2B" strokeWidth="11.5" strokeLinecap="round" />
              <path d="M38 22 Q4 6 -16 32 Q10 38 38 22 Z" fill="url(#palmGrad)" stroke="#23571A" strokeWidth="1.8" />
              <path d="M38 22 Q68 -8 92 16 Q66 34 38 22 Z" fill="url(#palmGrad)" stroke="#23571A" strokeWidth="1.8" />
              <path d="M38 22 Q68 38 82 64 Q52 50 38 22 Z" fill="url(#palmGrad)" stroke="#1E4A16" strokeWidth="1.8" />
            </g>

            {/* Cute Red Tropical Felt Flower */}
            <g transform="translate(1078, 226)" filter="url(#feltShadow)">
              {[0, 72, 144, 216, 288].map((deg) => (
                <circle
                  key={deg}
                  cx={Math.cos((deg * Math.PI) / 180) * 10}
                  cy={Math.sin((deg * Math.PI) / 180) * 10}
                  r="7"
                  fill="#DC4334"
                  stroke="#822219"
                  strokeWidth="1.2"
                />
              ))}
              <circle cx="0" cy="0" r="5" fill="#F4CE6A" stroke="#9C7814" strokeWidth="1.2" />
            </g>

            {/* Subtle global felt texture overlay */}
            <rect x="0" y="0" width="1120" height="390" fill="#FFF8EA" opacity="0.02" filter="url(#feltGrain)" pointerEvents="none" />

            {/* ============ UNIFIED TWINE PATH (1 → 16) ============ */}
            <path d={ROPE_PATH} fill="none" stroke="#4D2D15" strokeWidth="9.5" strokeLinecap="round" opacity="0.34" />
            <path
              d={ROPE_PATH}
              fill="none"
              stroke="#F5E2BD"
              strokeWidth="5"
              strokeDasharray="9 8"
              strokeLinecap="round"
            />

            {/* ============ HEALING ZONES (MEDICAL CROSS BADGES) ============ */}
            <HealingZoneBadge x={140} y={14} label="Лечим дома (1–4)" />
            <HealingZoneBadge x={712} y={344} label="Львёнок (12): −2 Беды" icon="🦁" />
            <HealingZoneBadge x={888} y={12} label="Больница обезьян (13–15)" />

            {/* Tyanitolkay Companion Medal on Map when unlocked */}
            {state.hasTyanitolkay && (
              <g transform="translate(1018, 128)" filter="url(#cardSignShadow)">
                <rect
                  x="-54"
                  y="-24"
                  width="108"
                  height="40"
                  rx="12"
                  fill="#E6F6EC"
                  stroke="#2F7A49"
                  strokeWidth="2.2"
                />
                <g transform="translate(-49, -20)">
                  <svg width="36" height="28" viewBox="0 0 120 90">
                    <rect x="28" y="38" width="64" height="30" rx="15" fill="#D99B58" stroke="#5E3A1B" strokeWidth="4" />
                    <ellipse cx="19" cy="24" rx="13" ry="10.5" fill="#E3AA68" stroke="#5E3A1B" strokeWidth="4" />
                    <ellipse cx="101" cy="24" rx="13" ry="10.5" fill="#E3AA68" stroke="#5E3A1B" strokeWidth="4" />
                  </svg>
                </g>
                <text x="16" y="-7" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#173A24">
                  Тянитолкай
                </text>
                <text x="16" y="6" textAnchor="middle" fontSize="9" fontWeight="800" fill="#2F7A49">
                  с нами!
                </text>
              </g>
            )}

            {/* ============ CRISP WHITE CARDSTOCK LABELS ============ */}
            <CardSign x={8} y={230} label="СТАРТ" />
            <CardSign
              x={198}
              y={88}
              label="СТОП! ПРИСТАНЬ"
              lines={[
                `Звери дома: ${homeHealed} из ${state.balance.pierPatientsRequired}`,
                `В саквояже: ${state.satchel.length} из ${state.balance.pierMedicinesRequired} ${state.balance.pierMedicinesRequired === 1 ? 'лекарства' : 'лекарств'}`,
              ]}
              highlight={pierOpen}
              onClick={() => onOpenCheckpoint(4)}
            />
            <CardSign
              x={518}
              y={114}
              label="СТОП! КЛЮЧ"
              lines={[state.keyStolen ? 'Открыто!' : 'Заперто']}
              highlight={state.keyStolen}
              onClick={
                activePlayer.position === 10 && !state.keyStolen
                  ? onOpenKeyMinigame
                  : () => onOpenCheckpoint(10)
              }
            />
            <CardSign
              x={702}
              y={246}
              label="СТОП! МОСТ"
              lines={[state.bridgeCrossed ? 'Мост готов!' : 'Река']}
              highlight={state.bridgeCrossed}
              onClick={
                activePlayer.position === 11 && !state.bridgeCrossed
                  ? onOpenBridgeMinigame
                  : () => onOpenCheckpoint(11)
              }
            />
            {/* ФИНИШ card directly attached to Button 16! */}
            <CardSign
              x={908}
              y={330}
              label="ФИНИШ"
              lines={[finishOpen ? 'клетка 16 · Блиц!' : 'клетка 16 · Корабль']}
              highlight={finishOpen}
              onClick={() => onOpenCheckpoint(16)}
            />

            {/* ============ 16 TACTILE 3D SEWING BUTTONS ============ */}
            {BOARD_CELLS.map((cell) => {
              const { x, y } = CELL_COORDS[cell.id];
              const pal = BUTTON_COLORS[cell.color];
              const isReachable = reachableCells.includes(cell.id);
              const isSelected = selectedInfoCell === cell.id;
              const isActiveCell = activePlayer.position === cell.id;

              return (
                <g
                  key={cell.id}
                  transform={`translate(${x}, ${y})`}
                  onClick={() => handleSvgButtonClick(cell.id)}
                  style={{ cursor: 'pointer' }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Клетка ${cell.id}: ${cell.title}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSvgButtonClick(cell.id);
                    }
                  }}
                >
                  {isReachable && (
                    <circle
                      cx="0"
                      cy="0"
                      r="28"
                      fill="none"
                      stroke="#FDE047"
                      strokeWidth="5.5"
                      className="diorama-pulse-ring"
                    />
                  )}
                  {(isActiveCell || isSelected) && !isReachable && (
                    <circle cx="0" cy="0" r="24.5" fill="none" stroke="#FFF8EA" strokeWidth="3.2" />
                  )}

                  {/* Deep ground drop shadow on felt */}
                  <ellipse cx="0" cy="5.5" rx="21.5" ry="19.5" fill="#180F06" opacity="0.46" />
                  {/* Thick extruded rim */}
                  <circle cx="0" cy="1.2" r="20.5" fill={pal.rim} />
                  {/* Button top bevel face */}
                  <circle cx="0" cy="-1.6" r="18.2" fill={pal.face} />
                  {/* Glossy curved top highlight */}
                  <path
                    d="M-12.5 -8.5 A14.5 14.5 0 0 1 11.5 -10.5"
                    fill="none"
                    stroke={pal.hi}
                    strokeWidth="3"
                    strokeLinecap="round"
                    opacity="0.78"
                  />
                  {/* Recessed sewing inner ring */}
                  <circle cx="0" cy="-1.6" r="13" fill="none" stroke={pal.rim} strokeWidth="1.3" opacity="0.5" />
                  {/* 4 classic thread holes */}
                  <circle cx="-5.4" cy="-6.2" r="1.8" fill={pal.hole} opacity="0.68" />
                  <circle cx="5.4" cy="-6.2" r="1.8" fill={pal.hole} opacity="0.68" />
                  <circle cx="-5.4" cy="3.6" r="1.8" fill={pal.hole} opacity="0.68" />
                  <circle cx="5.4" cy="3.6" r="1.8" fill={pal.hole} opacity="0.68" />

                  {/* High-contrast button number */}
                  <text
                    x="0"
                    y="4.8"
                    textAnchor="middle"
                    fontSize="16.5"
                    fontWeight="900"
                    fill="#FFFBF0"
                    stroke={pal.rim}
                    strokeWidth="3.2"
                    paintOrder="stroke fill"
                  >
                    {cell.id}
                  </text>

                  {/* Physical 1-time Garden token "Урожай +2" (disappears after first harvest) */}
                  {cell.id === 2 && !state.gardenFirstHarvestDone && (
                    <g transform="translate(0, 27)" pointerEvents="none">
                      <rect
                        x="-36"
                        y="-9"
                        width="72"
                        height="18"
                        rx="9"
                        fill="#FFFBF0"
                        stroke="#2F7A49"
                        strokeWidth="1.6"
                      />
                      <text
                        x="0"
                        y="3.6"
                        textAnchor="middle"
                        fontSize="9.2"
                        fontWeight="900"
                        fill="#1F5432"
                      >
                        🥕 Урожай +2
                      </text>
                    </g>
                  )}

                  {/* Physical 1-time Blue cell star token "⭐ +1 Совещание" (disappears once collected) */}
                  {[5, 7, 14].includes(cell.id) &&
                    !state.blueBonusCollectedCells.includes(cell.id) && (
                      <g
                        transform={
                          cell.id === 7
                            ? 'translate(-12, 27)'
                            : cell.id === 14
                              ? 'translate(-26, 27)'
                              : 'translate(0, 27)'
                        }
                        pointerEvents="none"
                      >
                        <rect
                          x="-43"
                          y="-9"
                          width="86"
                          height="18"
                          rx="9"
                          fill="#FEF3C7"
                          stroke="#92400E"
                          strokeWidth="1.5"
                        />
                        <text
                          x="0"
                          y="3.4"
                          textAnchor="middle"
                          fontSize="8.5"
                          fontWeight="900"
                          fill="#78350F"
                        >
                          ⭐ +1 Совещание
                        </text>
                      </g>
                    )}
                </g>
              );
            })}

            {/* ============ HIGH-CONTRAST 3D STANDEE HERO TOKENS ============ */}
            {sortedPlayers.map((p) => {
              const hero = HERO_MAP[p.heroId];
              const pos = getPlayerSvgPos(p);
              const isActive = p.id === activePlayer.id;
              const r = isActive ? 20 : 16.5;

              return (
                <g
                  key={p.id}
                  className="diorama-token-group"
                  style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }}
                  pointerEvents="none"
                >
                  {/* Golden pulsing aura + overhead pointer arrow on active hero */}
                  {isActive && (
                    <>
                      <circle
                        cx="0"
                        cy="0"
                        r="25"
                        fill="none"
                        stroke="#FDE047"
                        strokeWidth="4.2"
                        className="diorama-pulse-ring"
                      />
                      <g transform="translate(0, -33)">
                        <g className="diorama-arrow-bob">
                          <path
                            d="M-7 -6 H7 L0 3 Z"
                            fill="#FDE047"
                            stroke="#78350F"
                            strokeWidth="1.8"
                            strokeLinejoin="round"
                          />
                        </g>
                      </g>
                    </>
                  )}

                  {/* 3D standee base shadow & thick wooden edge */}
                  <g filter="url(#tokenDropShadow)">
                    <ellipse cx="0" cy={r - 1} rx={r - 1} ry="6" fill="#1C1106" opacity="0.38" />
                    <circle cx="0" cy="3.8" r={r} fill={isActive ? '#B45309' : hero.color} />
                    <circle
                      cx="0"
                      cy="0"
                      r={r}
                      fill="#FFFBF0"
                      stroke={isActive ? '#D97706' : hero.color}
                      strokeWidth={isActive ? '3.8' : '3.2'}
                    />
                    <circle
                      cx="0"
                      cy="0"
                      r={r - 3.6}
                      fill={hero.accent}
                      stroke="#FFFBF0"
                      strokeWidth="1.4"
                    />
                  </g>
                  <text
                    x="0"
                    y={isActive ? '7' : '5.8'}
                    textAnchor="middle"
                    fontSize={isActive ? '21' : '17.5'}
                  >
                    {hero.emoji}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected cell compact tooltip banner */}
        {selectedInfoCell !== null && (
          <div className="mt-2 rounded-2xl bg-[#FFF8EA] text-[#3B2A1A] px-3.5 py-2.5 border-2 border-[#C9AE83] flex items-center justify-between gap-3 animate-card-reveal">
            <div className="min-w-0">
              <p className="text-xs font-extrabold truncate">
                №{selectedInfoCell}. {BOARD_CELLS[selectedInfoCell - 1].title}
              </p>
              <p className="text-[11px] text-[#6E553B] leading-snug">
                {BOARD_CELLS[selectedInfoCell - 1].description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedInfoCell(null)}
              className="text-xs font-bold text-[#8C5A32] underline whitespace-nowrap cursor-pointer shrink-0"
            >
              Скрыть
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function HealingZoneBadge({
  x,
  y,
  label,
  icon,
}: {
  x: number;
  y: number;
  label: string;
  icon?: string;
}) {
  const prefixLen = icon ? 3 : 0;
  const width = Math.max(122, (label.length + prefixLen) * 6.5 + 32);
  return (
    <g transform={`translate(${x}, ${y})`} filter="url(#cardSignShadow)" pointerEvents="none">
      <rect
        x="0"
        y="0"
        width={width}
        height="24"
        rx="12"
        fill="#FFFBF0"
        stroke="#2F7A49"
        strokeWidth="1.8"
      />
      {/* Crisp Medical Cross Circle */}
      <circle cx="13" cy="12" r="8" fill="#E6F6EC" stroke="#2F7A49" strokeWidth="1.2" />
      <rect x="11.5" y="7.5" width="3" height="9" rx="0.8" fill="#C93F32" />
      <rect x="8.5" y="10.5" width="9" height="3" rx="0.8" fill="#C93F32" />
      <text x="26" y="15.8" fontSize="10.5" fontWeight="900" fill="#173A24">
        {icon ? `${icon} ${label}` : label}
      </text>
    </g>
  );
}

function CardSign({
  x,
  y,
  label,
  lines = [],
  highlight,
  onClick,
}: {
  x: number;
  y: number;
  label: string;
  lines?: string[];
  highlight?: boolean;
  onClick?: () => void;
}) {
  const longestChars = Math.max(label.length * 1.15, ...lines.map((l) => l.length));
  const width = Math.max(82, longestChars * 6.7 + 20);
  const height = 25 + lines.length * 13;
  return (
    <g
      transform={`translate(${x}, ${y})`}
      filter="url(#cardSignShadow)"
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      <rect
        x="0"
        y="0"
        width={width}
        height={height}
        rx="5"
        fill={highlight ? '#E6F6EC' : '#FFFBF0'}
        stroke={highlight ? '#2F7A49' : '#B89D76'}
        strokeWidth="1.8"
      />
      <text
        x={width / 2}
        y={lines.length > 0 ? 15.5 : 17}
        textAnchor="middle"
        fontSize="12.2"
        fontWeight="900"
        fill="#3B2A1A"
      >
        {label}
      </text>
      {lines.map((line, idx) => (
        <text
          key={idx}
          x={width / 2}
          y={29 + idx * 12.5}
          textAnchor="middle"
          fontSize="10"
          fontWeight="800"
          fill={highlight ? '#1F5432' : '#7A5833'}
        >
          {line}
        </text>
      ))}
    </g>
  );
}
