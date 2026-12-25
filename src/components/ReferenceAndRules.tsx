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
  HIDEOUTS,
  MEDICINES,
  MISCHIEF_DECK,
  TASK_DECK,
  WEATHER_CARDS,
} from '../game/data';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { GameStats, PlaytestEntry, TaskCardDef } from '../game/types';

function getTaskPrintableAnswer(card: TaskCardDef): string {
  if (card.printAnswers) return card.printAnswers;
  if (card.options && card.correctOptionId) {
    const opt = card.options.find((o) => o.id === card.correctOptionId);
    if (opt) return `${opt.label}. ${card.explanation}`;
  }
  return card.explanation;
}

function formatReadablePrompt(template: string): string {
  return template
    .replaceAll('{N}', '[число игроков]')
    .replaceAll('{CARGO_MAX}', '[число игроков + 3]')
    .replaceAll('{TROUBLE}', '[Беда]')
    .replaceAll('{PARITY}', '[чёт / нечёт]')
    .replaceAll('{PIG_POS}', '[1-я при чётной Беде / 4-я при нечётной]')
    .replaceAll('{AVVA_POS}', '[1 при чётной Беде / 4 при нечётной]')
    .replaceAll('{TRUTH_RULE}', '[зависит от числа игроков — см. памятку]')
    .replaceAll('{COLOR_RU}', '[цвет текущей пуговицы]')
    .replaceAll('{CLOCK_RULE}', '[правило цвета пуговицы]')
    .replaceAll('{BOTTLES}', '[8 или 9]')
    .replaceAll('{MED_COUNT}', '[лекарств в Саквояже]');
}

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
  const [printDeck, setPrintDeck] = useState<
    'tasks' | 'mischief' | 'heroes' | 'patients' | 'weather' | 'hideouts'
  >('tasks');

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
                48 Заданий, 6 Героев, 8 Пациентов, 16 Козней, 5 Погод — всё готово к печати на А4 и переносу в картонную игру!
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
                {TASK_DECK.map((card) => (
                  <article key={card.id} className="stitched-card rounded-2xl p-4">
                    <p className="text-[11px] font-bold text-[#8C5A32]">
                      № {card.id} · Блок {card.block}: {card.blockTitle}
                    </p>
                    <h2 className="font-display text-base font-extrabold text-[#3B2A1A] mt-0.5">
                      {card.title}
                    </h2>
                    <p className="text-xs text-[#3B2A1A] mt-1.5 leading-relaxed">
                      {formatReadablePrompt(card.promptTemplate)}
                    </p>
                    <p className="text-[11px] text-[#2F7A49] font-semibold mt-2 pt-2 border-t border-dashed border-[#C9AE83]">
                      Ответ: {getTaskPrintableAnswer(card)}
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
                  Книжечка ответов (Задания № 1 … № {TASK_DECK.length})
                </h2>
                <p className="text-xs text-[#6E553B]">
                  Чёрно-белая раскладка для распечатки в коробку к картонным карточкам.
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

            <div className="space-y-2.5">
              {TASK_DECK.map((card) => (
                <div
                  key={card.id}
                  className="rounded-xl bg-[#FFFDF8] border border-[#DFC9A4] p-3 text-xs"
                >
                  <p className="font-extrabold text-[#3B2A1A]">
                    № {card.id}. {card.title}{' '}
                    <span className="text-[#8C5A32] font-bold">({card.blockTitle})</span>
                  </p>
                  <p className="text-[#2F7A49] font-bold mt-1">
                    Ответ: {getTaskPrintableAnswer(card)}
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
                  Лист карточек А4 для вырезания и рисования с детьми
                </h2>
                <p className="text-xs text-[#6E553B]">
                  Чистые чёрно-белые рамки 3 в ряд без эмодзи и картинок — вместо иллюстрации оставлено пустое окошко «Нарисуй сам!».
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

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'tasks' as const, label: 'ЗАДАНИЯ (48)' },
                { id: 'mischief' as const, label: 'КОЗНИ (16)' },
                { id: 'heroes' as const, label: 'ГЕРОИ (6)' },
                { id: 'patients' as const, label: 'ПАЦИЕНТЫ (8)' },
                { id: 'weather' as const, label: 'ПОГОДА (5)' },
                { id: 'hideouts' as const, label: 'ТАЙНИКИ (6)' },
              ].map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setPrintDeck(d.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-extrabold cursor-pointer border ${
                    printDeck === d.id
                      ? 'bg-[#8C5A32] text-[#FFF8EA] border-[#5A371C]'
                      : 'bg-[#F5ECD7] text-[#3B2A1A] border-[#C9AE83]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-3 rounded-2xl border border-[#C9AE83]">
              {renderCleanPrintCards(printDeck, true)}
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
                      <strong>{entry.turns}</strong> · Срочных рывков:{' '}
                      <strong>{entry.urgentDashesUsed}</strong> · Ошибок в заданиях:{' '}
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
      <div className="print-only-sheet">
        {viewMode === 'print_cards' ? (
          <div>
            <h1 style={{ fontSize: '14pt', fontWeight: 900, marginBottom: '4mm' }}>
              Операция «Малакуча!» — Карточки для вырезания ({printDeck.toUpperCase()})
            </h1>
            <div className="print-card-grid">{renderCleanPrintCards(printDeck, false)}</div>
          </div>
        ) : (
          <div>
            <h1 style={{ fontSize: '14pt', fontWeight: 900, marginBottom: '4mm' }}>
              Операция «Малакуча!» — Книжечка ответов (№ 1 … № {TASK_DECK.length})
            </h1>
            {TASK_DECK.map((card) => (
              <div key={card.id} className="print-answer-row" style={{ fontSize: '9.5pt' }}>
                <div style={{ fontWeight: 800 }}>
                  № {card.id}. {card.title} ({card.blockTitle})
                </div>
                <div style={{ marginTop: '1mm' }}>
                  <strong>Ответ:</strong> {getTaskPrintableAnswer(card)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function renderCleanPrintCards(
  deck: 'tasks' | 'mischief' | 'heroes' | 'patients' | 'weather' | 'hideouts',
  isScreenPreview: boolean
) {
  const boxClass = isScreenPreview
    ? 'border border-black rounded-lg p-3 bg-white text-black flex flex-col justify-between min-h-[190px]'
    : 'print-card-box';
  const drawClass = isScreenPreview
    ? 'border border-dashed border-gray-500 rounded h-12 my-1.5 flex items-center justify-center text-[10px] text-gray-500'
    : 'print-draw-box';

  if (deck === 'tasks') {
    return TASK_DECK.map((card) => (
      <div key={card.id} className={boxClass}>
        <div>
          <p style={{ fontSize: '7.5pt', fontWeight: 800, textTransform: 'uppercase' }}>
            ЗАДАНИЕ № {card.id} · {card.blockTitle}
          </p>
          <p style={{ fontSize: '9pt', fontWeight: 900, marginTop: '1mm' }}>{card.title}</p>
        </div>
        <div className={drawClass}>Место для рисунка</div>
        <p style={{ fontSize: '7.5pt', lineHeight: 1.25 }}>{formatReadablePrompt(card.promptTemplate)}</p>
      </div>
    ));
  }

  if (deck === 'mischief') {
    return MISCHIEF_DECK.map((m, idx) => (
      <div key={m.id} className={boxClass}>
        <div>
          <p style={{ fontSize: '7.5pt', fontWeight: 800, textTransform: 'uppercase' }}>
            КОЗНИ · КАРТА № {idx + 1}
          </p>
          <p style={{ fontSize: '9pt', fontWeight: 900, marginTop: '1mm' }}>{m.title}</p>
        </div>
        <div className={drawClass}>Место для рисунка</div>
        {m.zoneTexts ? (
          <div style={{ fontSize: '6.8pt', lineHeight: 1.22 }}>
            <p>
              <strong>Дом (1–4):</strong> {m.zoneTexts.home}
            </p>
            <p style={{ marginTop: '0.7mm' }}>
              <strong>Море (5–8):</strong> {m.zoneTexts.sea}
            </p>
            <p style={{ marginTop: '0.7mm' }}>
              <strong>Африка (9–16):</strong> {m.zoneTexts.africa}
            </p>
          </div>
        ) : (
          <p style={{ fontSize: '7.5pt', lineHeight: 1.25 }}>{m.text}</p>
        )}
      </div>
    ));
  }

  if (deck === 'heroes') {
    return HEROES.map((hero) => (
      <div key={hero.id} className={boxClass}>
        <div>
          <p style={{ fontSize: '7.5pt', fontWeight: 800, textTransform: 'uppercase' }}>
            ГЕРОЙ · {hero.roleTitle}
          </p>
          <p style={{ fontSize: '9.5pt', fontWeight: 900, marginTop: '1mm' }}>{hero.name}</p>
        </div>
        <div className={drawClass}>Место для рисунка</div>
        <div style={{ fontSize: '7.2pt', lineHeight: 1.25 }}>
          <p>
            <strong>Постоянно ({hero.passiveTitle}):</strong> {hero.passiveDesc}
          </p>
          <p style={{ marginTop: '1mm' }}>
            <strong>Суперсила ({hero.superTitle}):</strong> {hero.superDesc}
          </p>
          <p style={{ marginTop: '1.2mm', fontStyle: 'italic' }}>
            После использования Суперсилы переверни карточку!
          </p>
        </div>
      </div>
    ));
  }

  if (deck === 'patients') {
    return ALL_PATIENTS_REFERENCE.map((p) => (
      <div key={p.id} className={boxClass}>
        <div>
          <p style={{ fontSize: '7.5pt', fontWeight: 800, textTransform: 'uppercase' }}>
            ПАЦИЕНТ · {p.zone === 'home' ? 'ДОМ (1–4)' : p.zone === 'lion' ? 'ЛЬВЁНОК (12)' : 'АФРИКА (13–15)'}
          </p>
          <p style={{ fontSize: '9.5pt', fontWeight: 900, marginTop: '1mm' }}>{p.name}</p>
        </div>
        <div className={drawClass}>Место для рисунка</div>
        <div style={{ fontSize: '7.5pt', lineHeight: 1.25 }}>
          <p>{p.ailment}</p>
          <p style={{ marginTop: '1mm', fontWeight: 800 }}>
            {p.isWildcard
              ? 'Нужно: 1 любое лекарство (Беда −2)'
              : `Нужно: ${p.needs.map((n) => MEDICINES[n].name).join(' + ')}`}
          </p>
        </div>
      </div>
    ));
  }

  if (deck === 'weather') {
    return WEATHER_CARDS.map((w, idx) => (
      <div key={w.id} className={boxClass}>
        <div>
          <p style={{ fontSize: '7.5pt', fontWeight: 800, textTransform: 'uppercase' }}>
            ПОГОДА · № {idx + 1}
          </p>
          <p style={{ fontSize: '9.5pt', fontWeight: 900, marginTop: '1mm' }}>{w.name}</p>
        </div>
        <div className={drawClass}>Место для рисунка</div>
        <p style={{ fontSize: '7.5pt', lineHeight: 1.25 }}>{w.effect}</p>
      </div>
    ));
  }

  return HIDEOUTS.map((h, idx) => (
    <div key={h.id} className={boxClass}>
      <div>
        <p style={{ fontSize: '7.5pt', fontWeight: 800, textTransform: 'uppercase' }}>
          ТАЙНИК · УЛИКА № {idx + 1}
        </p>
        <p style={{ fontSize: '9.5pt', fontWeight: 900, marginTop: '1mm' }}>{h.name}</p>
      </div>
      <div className={drawClass}>Место для рисунка</div>
      <p style={{ fontSize: '7.5pt', lineHeight: 1.25 }}>{h.clueText}</p>
    </div>
  ));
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
        <h2 className="font-display text-lg font-extrabold">Контрольные пункты и финал</h2>
        <p><strong>Клетка 4 · СТОП! ПРИСТАНЬ:</strong> нельзя на клетку 5 и далее, пока не вылечены все Пациенты Дома (2 или 3) и в Саквояже нет нужного минимума лекарств (1 или 2). Когда все на клетке 4 — жмите «Отплыть всей командой!».</p>
        <p><strong>Клетка 10 · СТОП! КЛЮЧ:</strong> нельзя на клетку 11 и далее, пока команда не разгадала тайник Бармалея и не вытянула ключ в мини-игре тишины.</p>
        <p><strong>Клетка 11 · СТОП! МОСТ:</strong> нельзя на клетку 12 и далее, пока не построен живой мост из обезьянок (Обезьянка Чичи может сделать это своей Суперсилой сразу!).</p>
        <p><strong>Клетка 15 · Тянитолкай и клетка 16 · Корабль:</strong> вылечите всех обезьянок, заберите Тянитолкая, соберите всю команду на 16-й пуговице и пройдите финальный блиц!</p>
      </section>
    </div>
  );
}
