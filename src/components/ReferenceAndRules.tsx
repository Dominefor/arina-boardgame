import { useState } from 'react';
import {
  ClipboardList,
  Download,
  Music,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ALL_PATIENTS_REFERENCE,
  HEROES,
  HERO_MAP,
  MEDICINES,
  MISCHIEF_DECK,
  TASK_DECK,
  WEATHER_CARDS,
} from '../game/data';
import {
  LID_MEMO_DATA,
  PRINT_DECK_META,
  PRINT_HERO_CARDS,
  PRINT_HIDEOUT_CARDS,
  PRINT_MISCHIEF_CARDS,
  PRINT_PATIENT_CARDS,
  PRINT_TASK_DECK,
  PRINT_WEATHER_CARDS,
  chunkPrintSheets,
  formatPatientNeedsLabel,
  getPrintTaskSheets,
  type PrintDeckId,
} from '../game/printData';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { GameStats, PlaytestEntry } from '../game/types';

/* =========================================================
   Tab 1: База и Тест (48 Tasks, Print Booklet, Print Cards, Playtest Log)
   ========================================================= */
export function ReferenceView({
  sandboxMode,
  hasActiveGame,
  playtestLog,
  onClearPlaytestLog,
  onToggleSandbox,
}: {
  sandboxMode: boolean;
  hasActiveGame: boolean;
  playtestLog: PlaytestEntry[];
  onClearPlaytestLog: () => void;
  onToggleSandbox: () => void;
}) {
  const [viewMode, setViewMode] = useState<'catalog' | 'booklet' | 'print_cards' | 'playtest'>(
    'catalog'
  );
  const [section, setSection] = useState<'tasks' | 'heroes' | 'patients' | 'mischief' | 'weather'>(
    'tasks'
  );
  const [printDeck, setPrintDeck] = useState<PrintDeckId>('tasks');

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <div className="no-print max-w-5xl mx-auto px-3 sm:px-5 pt-4 pb-28 space-y-4">
        <div className="stitched-card rounded-3xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-extrabold text-[#3B2A1A]">
                База карт, Печать и Плейтест
              </h1>
              <p className="text-xs sm:text-sm text-[#6E553B] mt-0.5">
                {TASK_DECK.length} Заданий, {HEROES.length} Героев, {ALL_PATIENTS_REFERENCE.length} Пациентов, {MISCHIEF_DECK.length} Козней, {WEATHER_CARDS.length} Погод и Памятка под крышку — всё готово к печати на А4!
              </p>
            </div>
            {hasActiveGame && (
              <button
                type="button"
                onClick={onToggleSandbox}
                aria-pressed={sandboxMode}
                className={`rounded-xl px-4 py-2.5 text-xs font-extrabold flex items-center gap-2 cursor-pointer border-2 whitespace-nowrap min-h-[44px] ${
                  sandboxMode
                    ? 'bg-[#6C548E] text-white border-[#44315C]'
                    : 'btn-secondary-craft'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                Песочница: {sandboxMode ? 'ВКЛ' : 'ВЫКЛ'}
              </button>
            )}
          </div>

          {/* Primary mode selector */}
          <div className="mt-4 flex flex-wrap gap-1.5" role="tablist">
            {[
              { id: 'catalog' as const, label: 'Картотека' },
              { id: 'booklet' as const, label: 'Книжечка ответов (для печати)' },
              { id: 'print_cards' as const, label: 'Лист карточек (для печати)' },
              { id: 'playtest' as const, label: `Журнал плейтеста (${playtestLog.length})` },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={viewMode === mode.id}
                onClick={() => setViewMode(mode.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-extrabold cursor-pointer border whitespace-nowrap min-h-[40px] ${
                  viewMode === mode.id
                    ? 'bg-[#3C8D5B] text-[#FFF8EA] border-[#225735]'
                    : 'bg-[#FFFDF8] text-[#3B2A1A] border-[#C9AE83] hover:bg-[#F5ECD7]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {/* Inner filter when in Catalog mode */}
          {viewMode === 'catalog' && (
            <div className="mt-3 pt-3 border-t border-dashed border-[#C9AE83] flex flex-wrap gap-1.5">
              {[
                { id: 'tasks' as const, label: `Задания (${TASK_DECK.length})` },
                { id: 'heroes' as const, label: `Герои (${HEROES.length})` },
                { id: 'patients' as const, label: `Пациенты (${ALL_PATIENTS_REFERENCE.length})` },
                { id: 'mischief' as const, label: `Козни (${MISCHIEF_DECK.length})` },
                { id: 'weather' as const, label: `Погода (${WEATHER_CARDS.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSection(tab.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-extrabold cursor-pointer border whitespace-nowrap min-h-[36px] ${
                    section === tab.id
                      ? 'bg-[#8C5A32] text-[#FFF8EA] border-[#5A371C]'
                      : 'bg-[#F5ECD7] text-[#3B2A1A] border-[#C9AE83] hover:bg-[#EADBC0]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 1. Catalog Grid */}
        {viewMode === 'catalog' && (
          <>
            {section === 'tasks' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {PRINT_TASK_DECK.map((card) => (
                  <article key={card.id} className="stitched-card rounded-2xl p-4">
                    <p className="text-[11px] font-bold text-[#8C5A32]">
                      № {card.id} · Блок {card.block}: {card.blockTitle}
                    </p>
                    <h2 className="font-display text-base font-extrabold text-[#3B2A1A] mt-0.5">
                      {card.title}
                    </h2>
                    <p className="text-xs text-[#3B2A1A] mt-1.5 leading-relaxed">
                      {card.paperText}
                    </p>
                    <p className="text-[11px] text-[#2F7A49] font-semibold mt-2 pt-2 border-t border-dashed border-[#C9AE83]">
                      Ответ: {card.printAnswers}
                    </p>
                  </article>
                ))}
              </div>
            )}

            {section === 'heroes' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {HEROES.map((hero) => (
                  <article key={hero.id} className="stitched-card rounded-2xl p-4">
                    <div className="flex items-center gap-2.5 mb-2">
                      <span
                        className="w-11 h-11 rounded-full flex items-center justify-center text-2xl border-2"
                        style={{ backgroundColor: hero.accent, borderColor: hero.color }}
                      >
                        {hero.emoji}
                      </span>
                      <div>
                        <h2 className="font-display text-base font-extrabold text-[#3B2A1A]">
                          {hero.name}
                        </h2>
                        <p className="text-[11px] text-[#6E553B]">{hero.roleTitle}</p>
                      </div>
                    </div>
                    <p className="text-xs text-[#3B2A1A] leading-relaxed mb-1.5">
                      <strong className="text-[#2F7A49]">Постоянно ({hero.passiveTitle}):</strong>{' '}
                      {hero.passiveDesc}
                    </p>
                    <p className="text-xs text-[#3B2A1A] leading-relaxed">
                      <strong className="text-[#8C5A32]">Суперсила ({hero.superTitle}):</strong>{' '}
                      {hero.superDesc}
                    </p>
                  </article>
                ))}
              </div>
            )}

            {section === 'patients' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {ALL_PATIENTS_REFERENCE.map((p) => (
                  <article key={p.id} className="stitched-card rounded-2xl p-4">
                    <div className="text-3xl mb-1">{p.emoji}</div>
                    <h2 className="font-display text-base font-extrabold text-[#3B2A1A]">
                      {p.name}
                    </h2>
                    <p className="text-[11px] font-bold text-[#2F7A49]">
                      {p.zone === 'home'
                        ? 'Дома (клетки 1–4)'
                        : p.zone === 'lion'
                          ? 'Логово Льва (клетка 12)'
                          : 'Больница обезьян (клетки 13–15)'}
                    </p>
                    <p className="text-xs text-[#6E553B] mt-0.5">{p.ailment}</p>
                    <p className="text-xs font-bold text-[#8C5A32] mt-2">
                      {p.isWildcard
                        ? 'Любое 1 лекарство → Беда −2'
                        : `Нужно: ${p.needs.map((n) => `${MEDICINES[n].emoji} ${MEDICINES[n].name}`).join(' + ')}`}
                    </p>
                  </article>
                ))}
              </div>
            )}

            {section === 'mischief' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {MISCHIEF_DECK.map((m, i) => (
                  <article key={m.id} className="stitched-card rounded-2xl p-4 space-y-1.5">
                    <p className="text-[11px] font-bold text-[#8C5A32]">
                      Карта №{i + 1} ·{' '}
                      {m.goodEvent
                        ? m.rewardMedicine
                          ? 'Помощь (+1 лекарство)'
                          : 'Помощь (Беда −1)'
                        : m.choiceDropMedicine
                          ? `Выбор (−1 лекарство или Беда +${m.dropMedicineTroubleAlt ?? 2})`
                          : `Беда +${m.troubleDelta}`}
                    </p>
                    <h2 className="font-display text-base font-extrabold text-[#3B2A1A]">
                      {m.title}
                    </h2>
                    {m.zoneTexts ? (
                      <div className="text-xs text-[#3B2A1A] space-y-1 pt-1">
                        <p>
                          <strong>Дом (1–4):</strong> {m.zoneTexts.home}
                        </p>
                        <p>
                          <strong>Море (5–8):</strong> {m.zoneTexts.sea}
                        </p>
                        <p>
                          <strong>Африка (9–16):</strong> {m.zoneTexts.africa}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-[#3B2A1A] mt-1">{m.text}</p>
                    )}
                  </article>
                ))}
              </div>
            )}

            {section === 'weather' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {WEATHER_CARDS.map((w) => (
                  <article key={w.id} className="stitched-card rounded-2xl p-4">
                    <div className="text-3xl mb-1">{w.emoji}</div>
                    <h2 className="font-display text-base font-extrabold text-[#3B2A1A]">
                      {w.name}
                    </h2>
                    <p className="text-xs text-[#3B2A1A] mt-1 leading-relaxed">{w.effect}</p>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {/* 2. Answer Booklet View */}
        {viewMode === 'booklet' && (
          <div className="stitched-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-[#C9AE83] pb-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#3B2A1A]">
                  Книжечка ответов (Задания № 1 … № {PRINT_TASK_DECK.length})
                </h2>
                <p className="text-xs text-[#6E553B]">
                  Компактная двухколоночная чёрно-белая раскладка на 1–2 листа А4 для коробки с карточками.
                </p>
              </div>
              <button
                type="button"
                onClick={handlePrint}
                className="btn-primary-craft rounded-xl px-4 py-2.5 text-xs font-extrabold flex items-center gap-2 cursor-pointer min-h-[42px]"
              >
                <Printer className="w-4 h-4" />
                Печать книжечки
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {PRINT_TASK_DECK.map((card) => (
                <div
                  key={card.id}
                  className="rounded-xl bg-[#FFFDF8] border border-[#DFC9A4] p-2.5 text-xs"
                >
                  <p className="font-extrabold text-[#3B2A1A]">
                    № {card.id}. {card.title}{' '}
                    <span className="text-[#8C5A32] font-bold">({card.blockTitle})</span>
                  </p>
                  <p className="text-[#2F7A49] font-bold mt-1 leading-snug">
                    Ответ: {card.printAnswers}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. Printable Cut-Out Card Sheets Preview */}
        {viewMode === 'print_cards' && (
          <div className="stitched-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-[#C9AE83] pb-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#3B2A1A]">
                  Листы А4 для вырезания и рисования с детьми
                </h2>
                <p className="text-xs text-[#6E553B]">
                  Прямоугольная сетка без скруглений (резать по общим прямым линиям). Пустые окошки оставлены для ручных рисунков.
                </p>
              </div>
              <button
                type="button"
                onClick={handlePrint}
                className="btn-primary-craft rounded-xl px-4 py-2.5 text-xs font-extrabold flex items-center gap-2 cursor-pointer min-h-[42px]"
              >
                <Printer className="w-4 h-4" />
                Печать листов А4
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Колоды для печати">
              {(Object.keys(PRINT_DECK_META) as PrintDeckId[]).map((deckId) => {
                const meta = PRINT_DECK_META[deckId];
                return (
                  <button
                    key={deckId}
                    type="button"
                    role="tab"
                    aria-selected={printDeck === deckId}
                    onClick={() => setPrintDeck(deckId)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-extrabold cursor-pointer border ${
                      printDeck === deckId
                        ? 'bg-[#8C5A32] text-[#FFF8EA] border-[#5A371C]'
                        : 'bg-[#F5ECD7] text-[#3B2A1A] border-[#C9AE83]'
                    }`}
                  >
                    {meta.buttonLabel}
                  </button>
                );
              })}
            </div>

            {PRINT_DECK_META[printDeck].tip && (
              <div className="rounded-2xl bg-[#FDF3DF] border border-[#D9A74A] p-3 text-xs font-semibold text-[#3B2A1A]">
                {PRINT_DECK_META[printDeck].tip}
              </div>
            )}

            <div className="space-y-6 overflow-x-auto">
              <PrintableDeckSheets deck={printDeck} isScreenPreview={true} />
            </div>
          </div>
        )}

        {/* 4. Playtest Log */}
        {viewMode === 'playtest' && (
          <div className="stitched-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-[#8C5A32]" />
                <h2 className="font-display text-lg font-extrabold text-[#3B2A1A]">
                  Журнал плейтеста
                </h2>
              </div>
              {playtestLog.length > 0 && (
                <button
                  type="button"
                  onClick={onClearPlaytestLog}
                  className="btn-secondary-craft rounded-xl px-3 py-1.5 text-xs font-bold flex items-center gap-1 cursor-pointer text-[#7D2219]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Очистить журнал
                </button>
              )}
            </div>

            {playtestLog.length === 0 ? (
              <p className="text-xs sm:text-sm text-[#6E553B] bg-[#F5ECD7] rounded-2xl p-4 border border-[#DFC9A4]">
                Завершённых партий пока нет. После победы или поражения здесь появится запись для проверки баланса!
              </p>
            ) : (
              <div className="space-y-2">
                {playtestLog.map((entry) => (
                  <div
                    key={entry.id}
                    className={`rounded-2xl p-3.5 border-2 text-xs ${
                      entry.outcome === 'victory'
                        ? 'bg-[#E6F4EB] border-[#3C8D5B]'
                        : 'bg-[#FCEAE8] border-[#C93F32]/70'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-extrabold text-[#3B2A1A]">
                      <span>
                        {entry.outcome === 'victory' ? 'ПОБЕДА' : 'ПОРАЖЕНИЕ'} · {entry.playerCount}{' '}
                        игрока · Погода: {entry.weatherName}
                      </span>
                      <span className="text-[11px] font-bold text-[#6E553B]">
                        {new Date(entry.dateIso).toLocaleString('ru-RU', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="mt-1 text-[#3B2A1A]">
                      Беда: <strong>{entry.finalTrouble} из {entry.troubleMax}</strong> · Ходов:{' '}
                      <strong>{entry.turns}</strong> · Ошибок в заданиях:{' '}
                      <strong>{entry.wrongTaskAnswers}</strong>
                    </p>
                    <p className="mt-1 text-[11px] text-[#6E553B]">
                      Герои: {entry.heroes.map((h) => HERO_MAP[h]?.name ?? h).join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Dedicated Black & White A4 Print Container */}
      <div className="print-only-sheet" data-print-mode={viewMode} data-print-deck={printDeck}>
        {viewMode === 'print_cards' ? (
          <PrintableDeckSheets deck={printDeck} isScreenPreview={false} />
        ) : (
          <div className="print-sheet">
            <div className="print-sheet-header">
              Операция «Малакуча!» · Книжечка ответов к колоде «ЗАДАНИЯ» (№ 1 … № {PRINT_TASK_DECK.length}) · Компактная двухколоночная раскладка А4
            </div>
            <div className="print-booklet-cols">
              {PRINT_TASK_DECK.map((card) => (
                <div key={card.id} className="print-answer-row">
                  <div style={{ fontWeight: 800 }}>
                    № {card.id}. {card.title}{' '}
                    <span style={{ fontWeight: 600, color: '#475569' }}>({card.blockTitle})</span>
                  </div>
                  <div style={{ marginTop: '0.25mm' }}>
                    <strong>Ответ:</strong> {card.printAnswers}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function PrintableSheetShell({
  sheetIndex,
  totalSheets,
  deckTitle,
  rangeLabel,
  backColor,
  isScreenPreview,
  children,
}: {
  sheetIndex: number;
  totalSheets: number;
  deckTitle: string;
  rangeLabel: string;
  backColor: string;
  isScreenPreview: boolean;
  children: React.ReactNode;
}) {
  const headerText = `Операция «Малакуча!» · Лист ${sheetIndex + 1} из ${totalSheets} · Колода «${deckTitle}» (${rangeLabel}) · Рекомендованный цвет рубашки: ${backColor} · Резать по линиям`;
  if (isScreenPreview) {
    return (
      <div className="bg-white border border-[#B8986B] rounded-xl p-4 shadow-sm min-w-[660px]">
        <div className="text-[11px] font-bold text-[#334155] border-b border-[#64748B] pb-1.5 mb-2.5">
          {headerText}
        </div>
        {children}
      </div>
    );
  }
  return (
    <section className="print-sheet">
      <div className="print-sheet-header">{headerText}</div>
      {children}
    </section>
  );
}

function PrintableDeckSheets({
  deck,
  isScreenPreview,
}: {
  deck: PrintDeckId;
  isScreenPreview: boolean;
}) {
  const meta = PRINT_DECK_META[deck];

  if (deck === 'tasks') {
    const sheets = getPrintTaskSheets();
    return (
      <>
        {sheets.map((cards, sheetIdx) => {
          const rangeLabel = `№ ${cards[0].id}–${cards[cards.length - 1].id}`;
          return (
            <PrintableSheetShell
              key={sheetIdx}
              sheetIndex={sheetIdx}
              totalSheets={sheets.length}
              deckTitle={meta.deckTitle}
              rangeLabel={rangeLabel}
              backColor={meta.backColor}
              isScreenPreview={isScreenPreview}
            >
              <div className="print-cut-grid print-cut-grid--3x3">
                {cards.map((card) => (
                  <div key={card.id} className="print-cut-cell">
                    <div style={{ marginBottom: '2mm', flexShrink: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'baseline',
                          gap: '1.5mm',
                        }}
                      >
                        <span style={{ fontSize: '10.5pt', fontWeight: 900 }}>
                          {card.isBlankTemplate ? 'СВОЁ ЗАДАНИЕ' : `№ ${card.id}`}
                        </span>
                        <span
                          style={{
                            fontSize: '7pt',
                            fontWeight: 700,
                            color: '#475569',
                            textTransform: 'uppercase',
                            textAlign: 'right',
                          }}
                        >
                          {card.blockShort}
                        </span>
                      </div>
                      <p
                        style={{
                          fontSize: '10pt',
                          fontWeight: 900,
                          marginTop: '0.6mm',
                          lineHeight: 1.15,
                        }}
                      >
                        {card.title}
                      </p>
                    </div>
                    <div className="print-draw-box-clean" />
                    <p
                      style={{
                        fontSize: '10pt',
                        lineHeight: 1.18,
                        whiteSpace: 'pre-line',
                        flexShrink: 0,
                      }}
                    >
                      {card.paperText}
                    </p>
                  </div>
                ))}
              </div>
            </PrintableSheetShell>
          );
        })}
      </>
    );
  }

  if (deck === 'mischief') {
    const sheets = chunkPrintSheets(PRINT_MISCHIEF_CARDS, 9);
    return (
      <>
        {sheets.map((cards, sheetIdx) => (
          <PrintableSheetShell
            key={sheetIdx}
            sheetIndex={sheetIdx}
            totalSheets={sheets.length}
            deckTitle={meta.deckTitle}
            rangeLabel={`№ ${cards[0].index}–${cards[cards.length - 1].index}`}
            backColor={meta.backColor}
            isScreenPreview={isScreenPreview}
          >
            <div className="print-cut-grid print-cut-grid--3x3">
              {cards.map((m) => (
                <div key={m.id} className="print-cut-cell">
                  <div style={{ marginBottom: '2mm', flexShrink: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                        gap: '1.5mm',
                      }}
                    >
                      <span style={{ fontSize: '10pt', fontWeight: 900 }}>№ {m.index}</span>
                      <span
                        style={{
                          fontSize: '7pt',
                          fontWeight: 800,
                          color: '#334155',
                          textAlign: 'right',
                        }}
                      >
                        {m.badge}
                      </span>
                    </div>
                    <p
                      style={{
                        fontSize: '9.8pt',
                        fontWeight: 900,
                        marginTop: '0.6mm',
                        lineHeight: 1.15,
                      }}
                    >
                      {m.title}
                    </p>
                  </div>
                  <div className="print-draw-box-clean" />
                  <div style={{ fontSize: '8.8pt', lineHeight: 1.2, flexShrink: 0 }}>
                    <p>
                      <strong>Дом (1–4):</strong> {m.homeLine}
                    </p>
                    <p style={{ marginTop: '0.6mm' }}>
                      <strong>Море (5–8):</strong> {m.seaLine}
                    </p>
                    <p style={{ marginTop: '0.6mm' }}>
                      <strong>Африка (9–16):</strong> {m.africaLine}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </PrintableSheetShell>
        ))}
      </>
    );
  }

  if (deck === 'heroes') {
    return (
      <PrintableSheetShell
        sheetIndex={0}
        totalSheets={1}
        deckTitle={meta.deckTitle}
        rangeLabel={`№ 1–${PRINT_HERO_CARDS.length}`}
        backColor={meta.backColor}
        isScreenPreview={isScreenPreview}
      >
        <div className="print-cut-grid print-cut-grid--2x3-tall">
          {PRINT_HERO_CARDS.map((hero, idx) => (
            <div key={hero.id} className="print-cut-cell">
              <div style={{ marginBottom: '2mm', flexShrink: 0 }}>
                <span style={{ fontSize: '9pt', fontWeight: 800, color: '#475569' }}>
                  ГЕРОЙ № {idx + 1} · {hero.roleTitle.toUpperCase()}
                </span>
                <p style={{ fontSize: '11.5pt', fontWeight: 900, marginTop: '0.6mm' }}>
                  {hero.name}
                </p>
              </div>
              <div className="print-draw-box-clean" />
              <div style={{ fontSize: '9.5pt', lineHeight: 1.22, flexShrink: 0 }}>
                <p>
                  <strong>Постоянно ({hero.passiveTitle}):</strong> {hero.passiveDesc}
                </p>
                <p style={{ marginTop: '0.8mm' }}>
                  <strong>Суперсила 1 раз ({hero.superTitle}):</strong> {hero.superDesc}
                </p>
                <p style={{ marginTop: '1mm', fontStyle: 'italic', fontSize: '8pt' }}>
                  После использования Суперсилы переверни карточку!
                </p>
              </div>
            </div>
          ))}
        </div>
      </PrintableSheetShell>
    );
  }

  if (deck === 'patients') {
    return (
      <PrintableSheetShell
        sheetIndex={0}
        totalSheets={1}
        deckTitle={meta.deckTitle}
        rangeLabel={`№ 1–${PRINT_PATIENT_CARDS.length}`}
        backColor={meta.backColor}
        isScreenPreview={isScreenPreview}
      >
        <div className="print-cut-grid print-cut-grid--2x4">
          {PRINT_PATIENT_CARDS.map((p, idx) => (
            <div key={p.id} className="print-cut-cell">
              <div style={{ marginBottom: '2mm', flexShrink: 0 }}>
                <p style={{ fontSize: '8pt', fontWeight: 800, color: '#475569' }}>
                  ПАЦИЕНТ № {idx + 1} ·{' '}
                  {p.zone === 'home'
                    ? 'ДОМ (1–4)'
                    : p.zone === 'lion'
                      ? 'ЛОГОВО ЛЬВА (12)'
                      : 'БОЛЬНИЦА ОБЕЗЬЯН (13–15)'}
                </p>
                <p style={{ fontSize: '11pt', fontWeight: 900, marginTop: '0.5mm' }}>{p.name}</p>
              </div>
              <div className="print-draw-box-clean" />
              <div style={{ fontSize: '9.5pt', lineHeight: 1.2, flexShrink: 0 }}>
                <p>{p.ailment}</p>
                <p style={{ marginTop: '0.7mm', fontWeight: 800 }}>{formatPatientNeedsLabel(p)}</p>
              </div>
            </div>
          ))}
        </div>
      </PrintableSheetShell>
    );
  }

  if (deck === 'weather') {
    return (
      <PrintableSheetShell
        sheetIndex={0}
        totalSheets={1}
        deckTitle={meta.deckTitle}
        rangeLabel={`№ 1–${PRINT_WEATHER_CARDS.length}`}
        backColor={meta.backColor}
        isScreenPreview={isScreenPreview}
      >
        <div className="print-cut-grid print-cut-grid--2x3-tall">
          {PRINT_WEATHER_CARDS.map((w) => (
            <div key={w.id} className="print-cut-cell">
              <div style={{ marginBottom: '2mm', flexShrink: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '2mm',
                  }}
                >
                  <span style={{ fontSize: '8.5pt', fontWeight: 800, color: '#475569' }}>
                    ПОГОДА № {w.index}
                  </span>
                  <span
                    style={{
                      fontSize: '7.5pt',
                      fontWeight: 900,
                      border: '0.75pt solid #334155',
                      padding: '0.5mm 1.8mm',
                    }}
                  >
                    {w.category}
                  </span>
                </div>
                <p style={{ fontSize: '12pt', fontWeight: 900, marginTop: '0.8mm' }}>{w.name}</p>
              </div>
              <div className="print-draw-box-clean" />
              <p style={{ fontSize: '10pt', lineHeight: 1.25, flexShrink: 0 }}>{w.effect}</p>
            </div>
          ))}
        </div>
      </PrintableSheetShell>
    );
  }

  if (deck === 'hideouts') {
    return (
      <PrintableSheetShell
        sheetIndex={0}
        totalSheets={1}
        deckTitle={meta.deckTitle}
        rangeLabel={`№ 1–${PRINT_HIDEOUT_CARDS.length}`}
        backColor={meta.backColor}
        isScreenPreview={isScreenPreview}
      >
        <div className="print-cut-grid print-cut-grid--2x3-short">
          {PRINT_HIDEOUT_CARDS.map((h, idx) => (
            <div key={h.id} className="print-cut-cell">
              <div style={{ marginBottom: '2mm', flexShrink: 0 }}>
                <p style={{ fontSize: '8.5pt', fontWeight: 800, color: '#475569' }}>
                  ПОДСКАЗКА ПОИСКА КЛЮЧА № {idx + 1}
                </p>
                <p style={{ fontSize: '11.5pt', fontWeight: 900, marginTop: '0.6mm' }}>{h.name}</p>
              </div>
              <div className="print-draw-box-clean" />
              <p style={{ fontSize: '10pt', lineHeight: 1.24, flexShrink: 0 }}>{h.clueText}</p>
            </div>
          ))}
        </div>
      </PrintableSheetShell>
    );
  }

  // Lid Cheat Sheet (Памятка под крышку)
  return (
    <PrintableSheetShell
      sheetIndex={0}
      totalSheets={1}
      deckTitle={meta.deckTitle}
      rangeLabel="1 лист А4"
      backColor={meta.backColor}
      isScreenPreview={isScreenPreview}
    >
      <div className="print-lid-memo space-y-3 text-[#0f172a]" style={{ fontSize: '9.5pt', lineHeight: 1.32 }}>
        <div style={{ borderBottom: '1pt solid #334155', paddingBottom: '2mm' }}>
          <p style={{ fontSize: '13pt', fontWeight: 900 }}>{LID_MEMO_DATA.title}</p>
          <p style={{ fontSize: '9pt', fontWeight: 700, color: '#475569' }}>
            {LID_MEMO_DATA.subtitle}
          </p>
        </div>

        <div>
          <p style={{ fontSize: '10.5pt', fontWeight: 900, marginBottom: '1.2mm' }}>
            ТВОЙ ХОД (ПОРЯДОК ДЕЙСТВИЙ)
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1mm' }}>
            {LID_MEMO_DATA.turnSteps.map((step, i) => (
              <p key={i}>{step}</p>
            ))}
          </div>
        </div>

        <div>
          <p style={{ fontSize: '10.5pt', fontWeight: 900, marginBottom: '1.2mm' }}>
            ПОДГОТОВКА ПО ЧИСЛУ ИГРОКОВ
          </p>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9pt' }}>
            <thead>
              <tr>
                {['Игроки', 'Шкала Беды', 'Старт лекарств', 'Совещание', 'Пациенты'].map((h) => (
                  <th
                    key={h}
                    style={{
                      border: '0.5pt solid #64748B',
                      padding: '1.2mm 2mm',
                      textAlign: 'left',
                      fontWeight: 800,
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {LID_MEMO_DATA.setupTable.map((row) => (
                <tr key={row.players}>
                  <td style={{ border: '0.5pt solid #64748B', padding: '1.2mm 2mm', fontWeight: 800 }}>
                    {row.players}
                  </td>
                  <td style={{ border: '0.5pt solid #64748B', padding: '1.2mm 2mm' }}>{row.trouble}</td>
                  <td style={{ border: '0.5pt solid #64748B', padding: '1.2mm 2mm' }}>{row.meds}</td>
                  <td style={{ border: '0.5pt solid #64748B', padding: '1.2mm 2mm' }}>{row.tokens}</td>
                  <td style={{ border: '0.5pt solid #64748B', padding: '1.2mm 2mm' }}>{row.patients}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div>
          <p style={{ fontSize: '10.5pt', fontWeight: 900, marginBottom: '1.2mm' }}>
            ПРАВИЛА ПУГОВИЦ (к Часам Робинзона и действиям на клетках)
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8mm', fontSize: '9pt' }}>
            {LID_MEMO_DATA.buttonRules.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        </div>

        <div>
          <p style={{ fontSize: '10.5pt', fontWeight: 900, marginBottom: '1.2mm' }}>
            ПОГОДА, КОНТРОЛЬНЫЕ ТОЧКИ И ЗАДАНИЯ
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8mm', fontSize: '9pt' }}>
            {LID_MEMO_DATA.quickRules.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        </div>
      </div>
    </PrintableSheetShell>
  );
}

/* =========================================================
   Tab 2: Правила и Обновление (Rules, Stats, Sound, Seen Reset, PWA Update)
   ========================================================= */
export function RulesView({
  stats,
  seenTasksCount,
  onClearSeenTasks,
  soundEnabled,
  onToggleSound,
  musicEnabled,
  onToggleMusic,
  onNewGame,
  onResetGame,
  hasActiveGame,
}: {
  stats: GameStats;
  seenTasksCount: number;
  onClearSeenTasks: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  onNewGame: () => void;
  onResetGame: () => void;
  hasActiveGame: boolean;
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [updateMsg, setUpdateMsg] = useState<string>('');
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  const handleCheckUpdate = async () => {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    setUpdateMsg('');
    try {
      if (!('serviceWorker' in navigator)) {
        setUpdateMsg('Офлайн-обновление недоступно в этом браузере.');
        return;
      }
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) {
        setUpdateMsg('Приложение запущено в режиме разработки или без кэша.');
        return;
      }
      await reg.update();
      if (reg.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        setUpdateMsg('Найдено обновление! Перезагружаем...');
        window.setTimeout(() => window.location.reload(), 500);
        return;
      }
      setUpdateMsg('У вас установлена самая свежая версия!');
    } catch {
      setUpdateMsg('Не удалось проверить обновление. Проверьте подключение к сети.');
    } finally {
      setCheckingUpdate(false);
    }
  };

  return (
    <div className="no-print max-w-3xl mx-auto px-3 sm:px-5 pt-4 pb-28 space-y-4">
      <section className="stitched-card rounded-3xl p-5">
        <h1 className="font-display text-2xl font-extrabold text-[#3B2A1A] mb-2">
          Правила и Настройки
        </h1>
        <p className="text-sm text-[#6E553B] leading-relaxed">
          «Операция “Малакуча!”» — кооперативная игра: все игроки побеждают или проигрывают одной дружной командой. Вылечите пациентов дома, соберите лекарства (лечение в своей зоне не тратит действий!), добудьте ключ Бармалея, перейдите обезьяний мост, вылечите обезьянок, заберите Тянитолкая и вместе ответьте на 3 финальных вопроса на 16-й пуговице!
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-2xl bg-[#F5ECD7] border border-[#C9AE83] p-3">
            <span className="text-xs text-[#6E553B] block">Победы</span>
            <strong className="font-display text-2xl font-extrabold text-[#2F7A49] tabular-nums">
              {stats.wins}
            </strong>
          </div>
          <div className="rounded-2xl bg-[#F5ECD7] border border-[#C9AE83] p-3">
            <span className="text-xs text-[#6E553B] block">Поражения</span>
            <strong className="font-display text-2xl font-extrabold text-[#C93F32] tabular-nums">
              {stats.losses}
            </strong>
          </div>
          <div className="rounded-2xl bg-[#F5ECD7] border border-[#C9AE83] p-3">
            <span className="text-xs text-[#6E553B] block">Партий</span>
            <strong className="font-display text-2xl font-extrabold text-[#3B2A1A] tabular-nums">
              {stats.totalGames}
            </strong>
          </div>
        </div>
      </section>

      <section className="stitched-card rounded-3xl p-5 space-y-3">
        <h2 className="font-display text-lg font-extrabold text-[#3B2A1A]">
          Звук, Вопросы и Офлайн-приложение
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-dashed border-[#C9AE83]">
          <div>
            <p className="text-sm font-extrabold text-[#3B2A1A]">Фоновая музыка</p>
            <p className="text-xs text-[#6E553B]">Тёплая сказочная маримба: спокойная днём и таинственная при Беде 7+</p>
          </div>
          <button
            type="button"
            onClick={onToggleMusic}
            className={`rounded-xl px-4 py-2 text-xs font-extrabold flex items-center gap-2 cursor-pointer border-2 min-h-[44px] ${
              musicEnabled
                ? 'bg-[#3C8D5B] text-white border-[#225735]'
                : 'bg-[#EADBC0] text-[#3B2A1A] border-[#C9AE83]'
            }`}
          >
            <Music className="w-4 h-4" />
            {musicEnabled ? 'Музыка ВКЛ' : 'Музыка ВЫКЛ'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-dashed border-[#C9AE83]">
          <div>
            <p className="text-sm font-extrabold text-[#3B2A1A]">Звуковые эффекты</p>
            <p className="text-xs text-[#6E553B]">Клики пуговиц, щелчок прищепки, шелест карт и аккорды</p>
          </div>
          <button
            type="button"
            onClick={onToggleSound}
            className={`rounded-xl px-4 py-2 text-xs font-extrabold flex items-center gap-2 cursor-pointer border-2 min-h-[44px] ${
              soundEnabled
                ? 'bg-[#3C8D5B] text-white border-[#225735]'
                : 'bg-[#EADBC0] text-[#3B2A1A] border-[#C9AE83]'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            {soundEnabled ? 'Звук ВКЛ' : 'Звук ВЫКЛ'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-dashed border-[#C9AE83]">
          <div>
            <p className="text-sm font-extrabold text-[#3B2A1A]">
              Изучено вопросов: {seenTasksCount} из {TASK_DECK.length}
            </p>
            <p className="text-xs text-[#6E553B]">Новые карточки всегда выпадают первыми в следующей партии</p>
          </div>
          <button
            type="button"
            disabled={seenTasksCount === 0}
            onClick={onClearSeenTasks}
            className="btn-secondary-craft rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer min-h-[44px] disabled:opacity-50"
          >
            Сбросить историю вопросов
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-dashed border-[#C9AE83]">
          <div>
            <p className="text-sm font-extrabold text-[#3B2A1A]">Обновление офлайн-версии</p>
            <p className="text-xs text-[#6E553B]">Работает полностью в Авиарежиме после первой загрузки</p>
          </div>
          <button
            type="button"
            onClick={handleCheckUpdate}
            disabled={checkingUpdate}
            className="btn-secondary-craft rounded-xl px-4 py-2 text-xs font-extrabold flex items-center gap-2 cursor-pointer min-h-[44px]"
          >
            <RefreshCw className={`w-4 h-4 ${checkingUpdate ? 'animate-spin' : ''}`} />
            Проверить обновление приложения
          </button>
        </div>

        {updateMsg && (
          <p className="text-xs font-bold text-[#2F7A49] bg-[#E6F4EB] rounded-xl p-2.5 border border-[#3C8D5B]">
            {updateMsg}
          </p>
        )}

        {!isInstalled && isInstallable && (
          <button
            type="button"
            onClick={install}
            className="btn-emerald-craft rounded-xl px-4 py-3 text-sm font-extrabold flex items-center justify-center gap-2 w-full cursor-pointer min-h-[48px]"
          >
            <Download className="w-4 h-4" />
            Установить игру на экран «Домой»
          </button>
        )}

        {!isInstalled && isIOS && !isInstallable && (
          <div className="rounded-2xl bg-[#FDF3DF] border border-[#D9A74A] p-3 text-xs text-[#3B2A1A]">
            <strong>Для установки на iPhone и iPad:</strong> нажмите в Safari кнопку «Поделиться» → «На экран “Домой”». После этого игра будет открываться без рамки браузера и работать в Авиарежиме!
          </div>
        )}

        <div className="pt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onNewGame}
            className="btn-secondary-craft rounded-xl px-4 py-2.5 text-xs font-extrabold flex items-center gap-2 cursor-pointer min-h-[44px]"
          >
            <RotateCcw className="w-4 h-4 text-[#8C5A32]" />
            Новая игра (выбрать игроков и роли)
          </button>
          {hasActiveGame && (
            <button
              type="button"
              onClick={onResetGame}
              className="btn-secondary-craft rounded-xl px-4 py-2.5 text-xs font-extrabold text-[#7D2219] border-[#C93F32]/50 cursor-pointer min-h-[44px]"
            >
              Сбросить текущую партию
            </button>
          )}
        </div>
      </section>

      <section className="stitched-card rounded-3xl p-5 text-xs sm:text-sm text-[#3B2A1A] space-y-2">
        <h2 className="font-display text-lg font-extrabold">Единые правила: Шаг, Бонусы и Контрольные пункты</h2>
        <p><strong>Правило Попутчика (2–5 игроков):</strong> за 1 ШАГ любой игрок может бесплатно взять с собой 1 соседа с той же кнопки (Крокодил на море 4–8 везёт всех друзей сразу).</p>
        <p><strong>Погода:</strong> по умолчанию 1 случайная карта Погоды действует всю партию. При желании на экране старта можно включить продвинутый режим «менять Погоду каждый круг».</p>
        <p><strong>Одноразовые жетоны на поле:</strong> на Огороде (2) лежит жетон «Урожай +2» (после первого сбора убирается); на синих клетках (5, 7, 14) лежат 3 звёздочки «⭐ +1 Совещание».</p>
        <p><strong>Клетка 4 · СТОП! ПРИСТАНЬ:</strong> нельзя на клетку 5 и далее, пока не вылечены все Пациенты Дома (2 или 3) и в Саквояже нет нужного минимума лекарств (1 или 2). Когда все на клетке 4 — жмите «Отплыть всей командой!».</p>
        <p><strong>Поиск ключа и Клетка 10 · СТОП! КЛЮЧ:</strong> на жёлтых клетках открываются Подсказки (3 — весть от птиц о привычках Бармалея, 8 — обрывок пиратской записки на песке, 9 — разведка Карудо сквозь решётку). Каждая Подсказка убирает 1 неверное место из 6. На клетке 10 разгадайте тайник и вытяните ключ.</p>
        <p><strong>Клетка 11 · СТОП! МОСТ:</strong> постройте живой мост из обезьянок (для команды из 2 игроков цепочка проходит туда и обратно 3 раза; Обезьянка Чичи может построить мост своей Суперсилой сразу!).</p>
        <p><strong>Клетка 15 · Тянитолкай и клетка 16 · Корабль:</strong> вылечите всех обезьянок, заберите Тянитолкая, соберите всю команду на 16-й пуговице и пройдите финальный блиц!</p>
      </section>
    </div>
  );
}
