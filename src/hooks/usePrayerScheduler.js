import { useEffect, useMemo, useRef, useState } from 'react';

const TRACKED_PRAYERS = ['Imsak', 'Ogle', 'Ikindi', 'Aksam', 'Yatsi'];

function toDateWithTime(baseDate, hhmm, offsetMinutes) {
  const [hour, minute] = hhmm.split(':').map((v) => Number(v));
  const date = new Date(baseDate);
  date.setHours(hour, minute + offsetMinutes, 0, 0);
  return date;
}

export function usePrayerScheduler({
  enabled,
  todayTimes,
  offsetMinutes,
  muteMinutes,
  onMute,
  onUnmute
}) {
  const [status, setStatus] = useState('Hazır');
  const [lastTriggered, setLastTriggered] = useState(null);
  const firedSet = useRef(new Set());

  const events = useMemo(() => {
    if (!todayTimes) return [];
    const base = new Date(todayTimes.MiladiTarihKisaIso8601 || Date.now());

    return TRACKED_PRAYERS.map((name) => {
      const hhmm = todayTimes[name];
      if (!hhmm) return null;
      return {
        name,
        at: toDateWithTime(base, hhmm, offsetMinutes)
      };
    }).filter(Boolean);
  }, [todayTimes, offsetMinutes]);

  useEffect(() => {
    if (!enabled || !todayTimes || events.length === 0) {
      setStatus('Pasif');
      return;
    }

    setStatus('Takipte');
    const timer = setInterval(async () => {
      const now = Date.now();
      for (const event of events) {
        const id = `${todayTimes.MiladiTarihKisaIso8601}-${event.name}-${offsetMinutes}`;
        const diff = now - event.at.getTime();
        if (diff >= 0 && diff < 90000 && !firedSet.current.has(id)) {
          firedSet.current.add(id);
          setStatus(`${event.name} için mute uygulandı`);
          setLastTriggered({
            prayer: event.name,
            at: event.at.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
          });

          await onMute();
          const delay = Math.max(1, Number(muteMinutes || 1)) * 60 * 1000;
          setTimeout(async () => {
            await onUnmute();
            setStatus(`${event.name} sonrası ses açıldı`);
          }, delay);
        }
      }
    }, 15000);

    return () => clearInterval(timer);
  }, [enabled, todayTimes, events, muteMinutes, offsetMinutes, onMute, onUnmute]);

  useEffect(() => {
    const midnightReset = setInterval(() => {
      const now = new Date();
      if (now.getHours() === 0 && now.getMinutes() === 0) {
        firedSet.current.clear();
      }
    }, 60000);

    return () => clearInterval(midnightReset);
  }, []);

  return { status, lastTriggered };
}
