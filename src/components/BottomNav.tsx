import { AppTab } from '../types/event';

interface BottomNavProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  agendaCount: number;
  raffleCount: number;
}

const TABS: {
  id: AppTab;
  label: string;
  icon: string;
  activeBg: string;
}[] = [
  {
    id: 'schedule',
    label: 'Schedule',
    icon: 'calendar_month',
    activeBg:
      'bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main',
  },
  {
    id: 'speakers',
    label: 'Speakers',
    icon: 'groups',
    activeBg:
      'bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break',
  },
  {
    id: 'agenda',
    label: 'My Agenda',
    icon: 'bookmark',
    activeBg:
      'bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop',
  },
  {
    id: 'raffle',
    label: 'QR Raffle',
    icon: 'qr_code_scanner',
    activeBg:
      'bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle',
  },
  {
    id: 'info',
    label: 'Info',
    icon: 'info',
    activeBg:
      'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface',
  },
];

export function BottomNav({ activeTab, onTabChange, agendaCount, raffleCount }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-light-surface dark:bg-dark-surface border-t-[1.5px] border-light-outline dark:border-dark-outline px-gutter-xs py-gutter-sm no-print"
    >
      <ul className="grid grid-cols-5 gap-gutter-xs max-w-md mx-auto">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const badgeCount =
            tab.id === 'agenda' ? agendaCount : tab.id === 'raffle' ? raffleCount : 0;

          return (
            <li key={tab.id}>
              <button
                type="button"
                onClick={() => onTabChange(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative w-full flex flex-col items-center justify-center gap-gutter-xs py-gutter-xs rounded-full transition-colors duration-state-change ease-state-change ${
                  isActive
                    ? `border-[1.5px] border-light-outline dark:border-dark-outline ${tab.activeBg}`
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[20px] ${
                    isActive ? 'material-symbols-filled' : ''
                  }`}
                >
                  {tab.icon}
                </span>
                <span className="font-label text-[11px] leading-none truncate max-w-full px-0.5">
                  {tab.label}
                </span>
                {badgeCount > 0 && (
                  <span className="absolute top-0.5 right-1.5 min-w-[15px] h-[15px] px-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-mono text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {badgeCount}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
