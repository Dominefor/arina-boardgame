import { useState } from 'react';
import { Download, Music, RefreshCw, RotateCcw, ShieldCheck, Volume2, VolumeX } from 'lucide-react';
import {
  ALL_PATIENTS_REFERENCE,
  HEROES,
  MEDICINES,
  MISCHIEF_DECK,
  TASK_DECK,
  WEATHER_CARDS,
} from '../game/data';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { GameStats } from '../game/types';

/* =========================================================
   Tab 1: База и Тест (Reference Cards + Sandbox Toggle)
   ========================================================= */
export function ReferenceView({
  sandboxMode,
  hasActiveGame,
  onToggleSandbox,
}: {
  sandboxMode: boolean;
  hasActiveGame: boolean;
  onToggleSandbox: () => void;
}) {
  const [section, setSection] = useState<'tasks' | 'heroes' | 'patients' | 'mischief' | 'weather'>(
    'tasks'
  );

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-5 pt-4 pb-28 space-y-4">
      <div className="stitched-card rounded-3xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#3B2A1A]">
              База карт и Тест-лаборатория
            </h1>
            <p className="text-xs sm:text-sm text-[#6E553B] mt-0.5">
              Все 28 Заданий, 6 Героев, 8 Пациентов, 16 Козней и 5 Погод — удобно для родителей и переноса в картонную игру!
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

        {/* Filter segmented buttons */}
        <div className="mt-4 flex flex-wrap gap-1.5" role="tablist">
          {[
            { id: 'tasks' as const, label: 'Задания (28)' },
            { id: 'heroes' as const, label: 'Герои (6)' },
            { id: 'patients' as const, label: 'Пациенты (8)' },
            { id: 'mischief' as const, label: 'Козни (16)' },
            { id: 'weather' as const, label: 'Погода (5)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={section === tab.id}
              onClick={() => setSection(tab.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-extrabold cursor-pointer border whitespace-nowrap min-h-[40px] ${
                section === tab.id
                  ? 'bg-[#8C5A32] text-[#FFF8EA] border-[#5A371C]'
                  : 'bg-[#FFFDF8] text-[#3B2A1A] border-[#C9AE83] hover:bg-[#F5ECD7]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cards grid */}
      {section === 'tasks' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {TASK_DECK.map((card) => (
            <article key={card.id} className="stitched-card rounded-2xl p-4">
              <p className="text-[11px] font-bold text-[#8C5A32]">
                #{card.id} · Блок {card.block}: {card.blockTitle}
              </p>
              <h2 className="font-display text-base font-extrabold text-[#3B2A1A] mt-0.5">
                {card.title}
              </h2>
              <p className="text-xs text-[#3B2A1A] mt-1.5 leading-relaxed">{card.promptTemplate}</p>
              <p className="text-[11px] text-[#2F7A49] font-semibold mt-2 pt-2 border-t border-dashed border-[#C9AE83]">
                Ответ / пояснение: {card.explanation}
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
                  <h2 className="font-display text-base font-extrabold text-[#3B2A1A]">{hero.name}</h2>
                  <p className="text-[11px] text-[#6E553B]">{hero.roleTitle}</p>
                </div>
              </div>
              <p className="text-xs text-[#3B2A1A] leading-relaxed">{hero.powerDetail}</p>
            </article>
          ))}
        </div>
      )}

      {section === 'patients' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {ALL_PATIENTS_REFERENCE.map((p) => (
            <article key={p.id} className="stitched-card rounded-2xl p-4">
              <div className="text-3xl mb-1">{p.emoji}</div>
              <h2 className="font-display text-base font-extrabold text-[#3B2A1A]">{p.name}</h2>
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
            <article key={m.id} className="stitched-card rounded-2xl p-4">
              <p className="text-[11px] font-bold text-[#8C5A32]">
                Карта №{i + 1} · {m.goodEvent ? 'Помощь (−1)' : m.choiceDropMedicine ? 'Выбор' : `Беда +${m.troubleDelta}`}
              </p>
              <h2 className="font-display text-base font-extrabold text-[#3B2A1A]">{m.title}</h2>
              <p className="text-xs text-[#3B2A1A] mt-1">{m.text}</p>
            </article>
          ))}
        </div>
      )}

      {section === 'weather' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {WEATHER_CARDS.map((w) => (
            <article key={w.id} className="stitched-card rounded-2xl p-4">
              <div className="text-3xl mb-1">{w.emoji}</div>
              <h2 className="font-display text-base font-extrabold text-[#3B2A1A]">{w.name}</h2>
              <p className="text-xs text-[#3B2A1A] mt-1 leading-relaxed">{w.effect}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   Tab 2: Правила и Обновление (Rules, Stats, Sound, PWA Update)
   ========================================================= */
export function RulesView({
  stats,
  soundEnabled,
  onToggleSound,
  musicEnabled,
  onToggleMusic,
  onNewGame,
  onResetGame,
  hasActiveGame,
}: {
  stats: GameStats;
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
        setUpdateMsg('Приложение запущено в режиме разработки или без кэша SW.');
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
    <div className="max-w-3xl mx-auto px-3 sm:px-5 pt-4 pb-28 space-y-4">
      <section className="stitched-card rounded-3xl p-5">
        <h1 className="font-display text-2xl font-extrabold text-[#3B2A1A] mb-2">
          Правила и Настройки
        </h1>
        <p className="text-sm text-[#6E553B] leading-relaxed">
          «Операция “Малакуча!”» — кооперативная игра: все игроки побеждают или проигрывают одной дружной командой. Чтобы победить, вылечите пациентов дома, соберите лекарства, добудьте ключ Бармалея, перейдите обезьяний мост, вылечите обезьянок, заберите Тянитолкая и вместе ответьте на 3 финальных вопроса на 16-й пуговице!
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
          Звук и Офлайн-приложение
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-dashed border-[#C9AE83]">
          <div>
            <p className="text-sm font-extrabold text-[#3B2A1A]">Фоновая музыка (Web Audio)</p>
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
            <p className="text-sm font-extrabold text-[#3B2A1A]">Звуковые эффекты (Web Audio)</p>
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
            <strong>Для установки на iPhone / iPad:</strong> нажмите в Safari кнопку «Поделиться» → «На экран “Домой”». После этого игра будет открываться без рамки браузера и работать в Авиарежиме!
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
        <h2 className="font-display text-lg font-extrabold">Три контрольных пункта (КПП)</h2>
        <p><strong>№4 СТОП! ПРИСТАНЬ:</strong> нельзя на 5+, пока не вылечены все Пациенты Дома (2 или 3) и в Саквояже не собрано нужное число лекарств (2 или 3).</p>
        <p><strong>№10 СТОП! КЛЮЧ:</strong> нельзя на 11+, пока команда не разгадала тайник Бармалея и не вытянула ключ в мини-игре тишины.</p>
        <p><strong>№11 СТОП! МОСТ:</strong> нельзя на 12+, пока не построен живой мост из обезьянок (Обезьянка Чичи делает это сразу!).</p>
        <p><strong>№15 Тянитолкай и №16 Корабль:</strong> вылечите всех обезьянок, заберите Тянитолкая, соберите всю команду на 16-й пуговице и пройдите финальный блиц!</p>
      </section>
    </div>
  );
}
