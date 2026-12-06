import { useState } from 'react';
import { AppTab, DemoTimeConfig, EventData } from '../types/event';
import { ThemeMode } from '../hooks/useTheme';

interface HeaderProps {
  event: EventData;
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  agendaCount: number;
  demoTime: DemoTimeConfig;
  onOpenInfo: () => void;
}

const NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'schedule', label: 'Schedule' },
  { id: 'agenda', label: 'My Agenda' },
  { id: 'raffle', label: 'QR Raffle' },
  { id: 'info', label: 'Info' },
];

export function Header({
  event,
  activeTab,
  onTabChange,
  theme,
  onToggleTheme,
  agendaCount,
  demoTime,
  onOpenInfo,
}: HeaderProps) {
  const [logoError, setLogoError] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-light-canvas dark:bg-dark-canvas border-b-[1.5px] border-light-outline dark:border-dark-outline px-gutter-lg md:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-sm no-print">
      <div className="flex items-center gap-gutter-sm flex-wrap min-w-0">
        <button
          type="button"
          onClick={() => onTabChange('schedule')}
          className="flex items-center gap-gutter-sm text-left min-w-0"
        >
          {event.logoUrl && !logoError ? (
            <img
              src={event.logoUrl}
              alt={`${event.chapterName} ${event.eventName} logo`}
              onError={() => setLogoError(true)}
              className="max-h-[36px] md:max-h-[44px] w-auto object-contain rounded-sm shrink-0"
            />
          ) : (
            <span className="font-display text-title-md md:text-headline-lg text-light-on-canvas dark:text-dark-on-canvas truncate">
              <span className="font-mono text-google-blue">{'{'}</span> {event.eventName}{' '}
              <span className="font-mono text-google-green">{'}'}</span>
            </span>
          )}

          <div className="hidden sm:flex flex-col leading-tight min-w-0">
            <span className="font-display text-label-lg text-light-on-canvas dark:text-dark-on-canvas truncate">
              {event.eventName} {event.eventYear}
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {event.chapterName}
            </span>
          </div>
        </button>

        <span className="font-label text-label-sm px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface truncate max-w-[140px] sm:max-w-none">
          {event.location}
        </span>

        <span className="sm:hidden font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break tabular-nums">
          {event.eventYear}
        </span>

        {demoTime.enabled && (
          <button
            type="button"
            onClick={onOpenInfo}
            title="Demo Live Time is active — click to adjust"
            className="hidden sm:inline-flex items-center gap-gutter-xs font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle tabular-nums"
          >
            <span className="w-2 h-2 rounded-full bg-google-red" aria-hidden="true" />
            DEMO {demoTime.time}
          </button>
        )}
      </div>

      <div className="flex items-center gap-gutter-sm shrink-0">
        <nav aria-label="Desktop primary navigation" className="hidden md:flex items-center gap-gutter-sm">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline font-label text-label-lg transition-colors duration-state-change ease-state-change whitespace-nowrap inline-flex items-center gap-gutter-xs ${
                  isActive
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                }`}
              >
                <span>{item.label}</span>
                {item.id === 'agenda' && agendaCount > 0 && (
                  <span
                    className={`font-mono text-mono-sm px-1.5 py-0.5 rounded-full tabular-nums ${
                      isActive
                        ? 'bg-light-surface text-light-on-surface dark:bg-dark-surface dark:text-dark-on-surface'
                        : 'bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop'
                    }`}
                  >
                    {agendaCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex items-center justify-center w-9 h-9 md:w-10 md:h-10 rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors duration-state-change ease-state-change shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]">
            {theme === 'dark' ? 'light_mode' : 'dark_mode'}
          </span>
        </button>
      </div>
    </header>
  );
}
