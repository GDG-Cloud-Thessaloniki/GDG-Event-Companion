import { useEffect, useState } from 'react';
import { EventData } from '../types/event';

interface UseEventDataResult {
  event: EventData | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useEventData(): UseEventDataResult {
  const [event, setEvent] = useState<EventData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetch('./data/event.json', { cache: 'no-cache' })
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to load event.json (${res.status})`);
        }
        return res.json() as Promise<EventData>;
      })
      .then((data) => {
        if (!active) return;
        setEvent(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load event data.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tick]);

  return {
    event,
    loading,
    error,
    reload: () => setTick((t) => t + 1),
  };
}
