import { useState } from 'react';
import { AppTab, EventData } from '../types/event';
import { ThemeMode } from '../hooks/useTheme';

interface HeaderProps {
  event: EventData;
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  agendaCount: number;
}

const NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'schedule', label: 'Schedule' },
  { id: 'speakers', label: 'Speakers' },
  { id: 'agenda', label: 'My Agenda' },
  { id: 'engage', label: 'Engage' },
  { id: 'info', label: 'Info' },
];

export function Header({
  event,
  activeTab,
  onTabChange,
  theme,
  onToggleTheme,
  agendaCount,
}: HeaderProps) {
  const [logoError, setLogoError] = useState(false);
  const headerLogo = event.logoUrl;

  return (
    <header className="sticky top-0 z-30 bg-light-canvas dark:bg-dark-canvas border-b-[1.5px] border-light-outline dark:border-dark-outline px-gutter-lg md:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-sm no-print">
      <div className="flex items-center gap-gutter-sm min-w-0">
        <button
          type="button"
          onClick={() => onTabChange('schedule')}
          aria-label={`${event.eventName} ${event.eventYear} Schedule`}
          className="flex items-center shrink-0"
        >
          {headerLogo && !logoError ? (
            <img
              src={headerLogo}
              alt={`${event.eventName} ${event.eventYear} logo`}
              onError={() => setLogoError(true)}
              className="max-h-[36px] md:max-h-[44px] w-auto object-contain rounded-sm shrink-0"
            />
          ) : (
            <span className="font-display text-title-md text-light-on-canvas dark:text-dark-on-canvas">
              <span className="font-mono text-google-blue">{'{'}</span> {event.eventName}{' '}
              <span className="font-mono text-google-green">{'}'}</span>
            </span>
          )}
        </button>

        <span className="font-label text-label-sm px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface whitespace-nowrap shrink-0 tabular-nums">
          {event.eventName} {event.eventYear}
        </span>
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
