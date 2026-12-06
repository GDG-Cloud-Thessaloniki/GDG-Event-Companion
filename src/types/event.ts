export type ThemePreset = 'devfest' | 'build-with-ai' | 'default';

export type SessionType = 'talk' | 'workshop' | 'keynote' | 'break' | 'raffle';

export type RoomColorToken = 'main' | 'workshop' | 'break' | 'raffle';

export interface SpeakerSocials {
  github?: string;
  linkedin?: string;
  x?: string;
  website?: string;
}

export interface Speaker {
  name: string;
  role: string;
  company: string;
  avatarUrl?: string;
  bio?: string;
  socials?: SpeakerSocials;
}

export interface Room {
  id: string;
  name: string;
  shortCode: string;
  colorToken?: RoomColorToken;
}

export interface Session {
  id: string;
  roomId: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  title: string;
  type: SessionType;
  speakers: Speaker[];
  abstract: string;
  tags: string[];
}

export interface Raffle {
  id: string;
  code: string;
  title: string;
  sponsor: string;
  prize: string;
  drawTime: string;
  status: 'active' | 'completed';
}

export interface Organizer {
  name: string;
  role: string;
  handle?: string;
}

export interface ChapterSocials {
  website?: string;
  linkedin?: string;
  instagram?: string;
  github?: string;
}

export interface ChapterInfo {
  name: string;
  logoUrl?: string;
  description: string;
  socials?: ChapterSocials;
}

export interface EventInfo {
  description: string;
  venueName: string;
  venueAddress: string;
  mapsUrl?: string;
  wifi?: {
    ssid: string;
    password: string;
  };
  codeOfConduct: string;
  organizers: Organizer[];
}

export interface EventData {
  eventId: string;
  eventName: string;
  eventYear: string;
  chapterName: string;
  location: string;
  venueAddress?: string;
  googleMapsUrl?: string;
  date: string;
  timezone?: string;
  logoUrl?: string;
  themePreset: ThemePreset;
  chapter?: ChapterInfo;
  info: EventInfo;
  rooms: Room[];
  sessions: Session[];
  raffles: Raffle[];
}

export interface RaffleEntry {
  id: string;
  ticketId: string;
  code: string;
  title: string;
  sponsor: string;
  prize: string;
  scannedAt: string;
  status: 'active' | 'completed';
}

export type AppTab = 'schedule' | 'speakers' | 'agenda' | 'raffle' | 'info';

export interface DemoTimeConfig {
  enabled: boolean;
  time: string; // HH:MM
}
