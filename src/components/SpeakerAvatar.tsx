import { useState } from 'react';
import { Speaker } from '../types/event';

const AVATAR_TONES = [
  'bg-light-track-main dark:bg-dark-track-main text-light-on-track-main dark:text-dark-on-track-main',
  'bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop',
  'bg-light-track-break dark:bg-dark-track-break text-light-on-track-break dark:text-dark-on-track-break',
  'bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getToneIndex(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % AVATAR_TONES.length;
  }
  return Math.abs(hash);
}

interface SpeakerAvatarProps {
  speaker: Speaker;
  sizeClass?: string;
}

export function SpeakerAvatar({ speaker, sizeClass = 'w-8 h-8' }: SpeakerAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (speaker.avatarUrl && !imgFailed) {
    return (
      <img
        src={speaker.avatarUrl}
        alt={speaker.name}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover border-[1.5px] border-light-outline dark:border-dark-outline shrink-0`}
      />
    );
  }

  const tone = AVATAR_TONES[getToneIndex(speaker.name)];
  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} rounded-full border-[1.5px] border-light-outline dark:border-dark-outline ${tone} font-mono text-[11px] font-bold flex items-center justify-center shrink-0`}
    >
      {getInitials(speaker.name)}
    </span>
  );
}
