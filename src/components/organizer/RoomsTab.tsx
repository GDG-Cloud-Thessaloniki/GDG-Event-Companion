import { EventData, Room, RoomColorToken } from '../../types/event';

interface RoomsTabProps {
  draft: EventData;
  applyDraft: (updater: (prev: EventData) => EventData) => void;
}

export function RoomsTab({ draft, applyDraft }: RoomsTabProps) {
  const handleAddRoom = () => {
    if (draft.rooms.length >= 3) return;
    const idx = draft.rooms.length + 1;
    const newRoom: Room = {
      id: `room-${idx}`,
      name: `Track ${idx}`,
      shortCode: `HALL ${idx}`,
      colorToken: idx === 2 ? 'workshop' : 'break',
    };
    applyDraft((d) => ({ ...d, rooms: [...d.rooms, newRoom] }));
  };

  const handleRemoveRoom = (roomId: string) => {
    if (draft.rooms.length <= 1) return;
    const fallbackRoomId = draft.rooms.find((r) => r.id !== roomId)?.id ?? draft.rooms[0].id;
    applyDraft((d) => ({
      ...d,
      rooms: d.rooms.filter((r) => r.id !== roomId),
      sessions: d.sessions.map((s) =>
        s.roomId === roomId ? { ...s, roomId: fallbackRoomId } : s
      ),
    }));
  };

  return (
    <section className="rounded-xl border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col gap-gutter-md no-print">
      <div className="flex items-center justify-between gap-gutter-sm">
        <div>
          <h2 className="font-headline text-title-md">Rooms / Tracks (1 to 3)</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            1 room renders a single-track timeline; 2–3 rooms render multi-track columns on desktop.
          </p>
        </div>
        <button
          type="button"
          disabled={draft.rooms.length >= 3}
          onClick={handleAddRoom}
          className="px-gutter-lg py-gutter-sm rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-track-workshop dark:bg-dark-track-workshop text-light-on-track-workshop dark:text-dark-on-track-workshop disabled:opacity-40 font-label text-label-sm"
        >
          + Add Room
        </button>
      </div>

      <div className="flex flex-col gap-gutter-md">
        {draft.rooms.map((room, idx) => (
          <div
            key={room.id}
            className="p-gutter-md rounded-lg border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container grid grid-cols-1 sm:grid-cols-[1fr_1fr_140px_auto] gap-gutter-sm items-end"
          >
            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>Room Name</span>
              <input
                type="text"
                value={room.name}
                onChange={(e) =>
                  applyDraft((d) => ({
                    ...d,
                    rooms: d.rooms.map((r, i) =>
                      i === idx ? { ...r, name: e.target.value } : r
                    ),
                  }))
                }
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-body text-body-sm"
              />
            </label>

            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>Short Code (e.g. HALL A)</span>
              <input
                type="text"
                value={room.shortCode}
                onChange={(e) =>
                  applyDraft((d) => ({
                    ...d,
                    rooms: d.rooms.map((r, i) =>
                      i === idx ? { ...r, shortCode: e.target.value } : r
                    ),
                  }))
                }
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-mono text-mono-sm"
              />
            </label>

            <label className="flex flex-col gap-1 font-label text-label-sm">
              <span>Color Token</span>
              <select
                value={room.colorToken ?? 'main'}
                onChange={(e) =>
                  applyDraft((d) => ({
                    ...d,
                    rooms: d.rooms.map((r, i) =>
                      i === idx
                        ? { ...r, colorToken: e.target.value as RoomColorToken }
                        : r
                    ),
                  }))
                }
                className="rounded-full border-[1.5px] border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-xs font-mono text-mono-sm"
              >
                <option value="main">main</option>
                <option value="workshop">workshop</option>
                <option value="break">break</option>
                <option value="raffle">raffle</option>
              </select>
            </label>

            <button
              type="button"
              disabled={draft.rooms.length <= 1}
              onClick={() => handleRemoveRoom(room.id)}
              className="px-gutter-md py-gutter-xs rounded-full border-[1.5px] border-google-red bg-light-track-raffle dark:bg-dark-track-raffle text-light-on-track-raffle dark:text-dark-on-track-raffle disabled:opacity-40 font-label text-label-sm"
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
