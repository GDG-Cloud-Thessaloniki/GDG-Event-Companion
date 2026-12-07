export type ThemePreset = 'devfest' | 'build-with-ai' | 'default';

export type SessionType = 'talk' | 'workshop' | 'keynote' | 'break' | 'raffle';

export type RoomColorToken = 'main' | 'workshop' | 'break' | 'raffle';

export type ActivityType = 'raffle' | 'quiz';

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
  type?: SessionType;
  types?: SessionType[];
  speakers: Speaker[];
  abstract: string;
  tags: string[];
}

export function getSessionTypes(session: Session): SessionType[] {
  if (Array.isArray(session.types)) {
    return session.types;
  }
  if (session.type) {
    return [session.type];
  }
  return [];
}

export interface Activity {
  id: string;
  code: string;
  type: ActivityType;
  title: string;
  sponsor: string;
  prize: string;
  formUrl?: string;
  drawTime?: string;
  status: 'active' | 'completed';
}

export interface Raffle {
  id: string;
  code: string;
  title: string;
  sponsor: string;
  prize: string;
  drawTime?: string;
  formUrl?: string;
  status: 'active' | 'completed';
}

export interface Organizer {
  name: string;
  role: string;
  handle?: string;
  avatarUrl?: string;
  linkedinUrl?: string;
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
    security?: 'WPA' | 'WEP' | 'nopass';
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
  activities?: Activity[];
  raffles?: Raffle[];
}

export interface ParticipationEntry {
  id: string;
  ticketId: string;
  activityId: string;
  code: string;
  type: ActivityType;
  title: string;
  sponsor: string;
  prize: string;
  formUrl?: string;
  scannedAt: string;
  status: 'active' | 'completed';
}

export type AppTab = 'schedule' | 'speakers' | 'agenda' | 'engage' | 'info';

export interface DemoTimeConfig {
  enabled: boolean;
  time: string; // HH:MM
}

export function getEventActivities(event: EventData): Activity[] {
  if (Array.isArray(event.activities)) {
    return event.activities;
  }
  if (Array.isArray(event.raffles)) {
    return event.raffles.map((r) => ({
      id: r.id,
      code: r.code,
      type: 'raffle' as const,
      title: r.title,
      sponsor: r.sponsor,
      prize: r.prize,
      formUrl: r.formUrl,
      drawTime: r.drawTime,
      status: r.status,
    }));
  }
  return [];
}
