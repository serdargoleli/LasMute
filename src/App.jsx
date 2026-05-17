import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import SummaryCard from "./components/SummaryCard";
import {
  fetchCities,
  fetchCountries,
  fetchDistricts,
  fetchTimes,
} from "./api/ezanService";
import { usePrayerScheduler } from "./hooks/usePrayerScheduler";

const PRAYER_LABELS = {
  Imsak: "İmsak",
  Ogle: "Öğle",
  Ikindi: "İkindi",
  Aksam: "Akşam",
  Yatsi: "Yatsı",
};

const API_BASE = "https://ezanvakti.emushaf.net";
const TEST_MUTE_MINUTES = 2;
const TURKEY_FALLBACK_IDS = new Set(["2", "TR", "tr"]);

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function getTodayRecord(records) {
  const now = new Date();
  return (
    records.find((item) => {
      if (!item.MiladiTarihKisaIso8601) return false;
      const d = new Date(item.MiladiTarihKisaIso8601);
      return d.toDateString() === now.toDateString();
    }) || records[0]
  );
}

function toCurrentHHMM(date) {
  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

export default function App() {
  const [countries, setCountries] = useState([]);
  const [selectedCountry, setSelectedCountry] = useState("");
  const [cities, setCities] = useState([]);
  const [selectedCity, setSelectedCity] = useState(
    localStorage.getItem("selected_city") || "",
  );
  const [districts, setDistricts] = useState([]);
  const [selectedDistrict, setSelectedDistrict] = useState(
    localStorage.getItem("selected_district") || "",
  );
  const [times, setTimes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [muteMinutes, setMuteMinutes] = useState(
    Number(localStorage.getItem("mute_minutes")) || 10,
  );
  const [offsetMinutes, setOffsetMinutes] = useState(
    Number(localStorage.getItem("offset_minutes")) || 0,
  );
  const [autoMuteEnabled, setAutoMuteEnabled] = useState(true);
  const [actionMessage, setActionMessage] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [testTimeEnabled, setTestTimeEnabled] = useState(false);
  const [testTime, setTestTime] = useState("12:00");
  const testTriggeredKeyRef = useRef("");

  const todayRecord = useMemo(() => getTodayRecord(times), [times]);
  const todayDateLabel = new Date().toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const locationTitle = useMemo(() => {
    const city = cities.find((item) => item.SehirID === selectedCity);
    const district = districts.find((item) => item.IlceID === selectedDistrict);
    if (!city && !district) return "Konum seçilmedi";
    return `${city?.SehirAdi || "-"} / ${district?.IlceAdi || "-"}`;
  }, [cities, districts, selectedCity, selectedDistrict]);

  const callMute = useCallback(async () => {
    if (!window.desktopAudio?.mute) {
      setActionMessage("Electron dışında çalışıyor: sistem ses komutu yok.");
      return;
    }
    const result = await window.desktopAudio.mute();
    setActionMessage(
      result.ok ? "Sistem sessize alındı" : `Mute hatası: ${result.message}`,
    );
  }, []);

  const callUnmute = useCallback(async () => {
    if (!window.desktopAudio?.unmute) {
      setActionMessage("Electron dışında çalışıyor: sistem ses komutu yok.");
      return;
    }
    const result = await window.desktopAudio.unmute();
    setActionMessage(
      result.ok ? "Sistem sesi açıldı" : `Unmute hatası: ${result.message}`,
    );
  }, []);

  const scheduler = usePrayerScheduler({
    enabled: autoMuteEnabled,
    todayTimes: todayRecord,
    offsetMinutes,
    muteMinutes,
    onMute: callMute,
    onUnmute: callUnmute,
  });

  useEffect(() => {
    localStorage.setItem("mute_minutes", String(muteMinutes));
  }, [muteMinutes]);

  useEffect(() => {
    localStorage.setItem("offset_minutes", String(offsetMinutes));
  }, [offsetMinutes]);

  useEffect(() => {
    if (selectedCity) localStorage.setItem("selected_city", selectedCity);
  }, [selectedCity]);

  useEffect(() => {
    if (selectedDistrict)
      localStorage.setItem("selected_district", selectedDistrict);
  }, [selectedDistrict]);

  const loadCountries = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchCountries(API_BASE);
      setCountries(data);
      const turkey =
        data.find((x) => {
          const ulkeAdi = normalizeText(x.UlkeAdi);
          const ulkeAdiEn = normalizeText(x.UlkeAdiEn);
          return (
            ulkeAdi.includes("turkiye") ||
            ulkeAdiEn.includes("turkiye") ||
            TURKEY_FALLBACK_IDS.has(String(x.UlkeID))
          );
        }) || data[0];
      setSelectedCountry(turkey?.UlkeID || "");
    } catch (err) {
      setError(`Ülkeler yüklenemedi: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCountries();
  }, [loadCountries]);

  useEffect(() => {
    if (!selectedCountry) return;
    let active = true;
    setLoading(true);
    setError("");
    setCities([]);
    setDistricts([]);
    setTimes([]);

    fetchCities(API_BASE, selectedCountry)
      .then((data) => {
        if (!active) return;
        setCities(data);
        setSelectedCity((prev) => {
          if (prev && data.some((item) => item.SehirID === prev)) return prev;
          return data[0]?.SehirID || "";
        });
      })
      .catch((err) => {
        if (!active) return;
        setError(`Şehirler yüklenemedi: ${err.message}`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCountry]);

  useEffect(() => {
    if (!selectedCity) return;
    let active = true;
    setLoading(true);
    setError("");
    setDistricts([]);
    setTimes([]);

    fetchDistricts(API_BASE, selectedCity)
      .then((data) => {
        if (!active) return;
        setDistricts(data);
        setSelectedDistrict((prev) => {
          if (prev && data.some((item) => item.IlceID === prev)) return prev;
          return data[0]?.IlceID || "";
        });
      })
      .catch((err) => {
        if (!active) return;
        setError(`İlçeler yüklenemedi: ${err.message}`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCity]);

  useEffect(() => {
    if (!selectedDistrict) return;
    let active = true;
    setLoading(true);
    setError("");

    fetchTimes(API_BASE, selectedDistrict)
      .then((data) => {
        if (!active) return;
        setTimes(data || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(`Vakitler yüklenemedi: ${err.message}`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedDistrict]);

  useEffect(() => {
    if (!testTimeEnabled || !testTime) return;

    const timer = setInterval(async () => {
      const now = new Date();
      const currentHHMM = toCurrentHHMM(now);
      const todayKey = `${now.toDateString()}-${testTime}`;

      if (
        currentHHMM === testTime &&
        testTriggeredKeyRef.current !== todayKey
      ) {
        testTriggeredKeyRef.current = todayKey;
        setActionMessage(
          `Test tetiği çalıştı (${testTime}). Sistem ${TEST_MUTE_MINUTES} dakika sessize alınıyor.`,
        );
        await callMute();
        setTimeout(
          async () => {
            await callUnmute();
            setActionMessage(
              `Test süresi doldu (${TEST_MUTE_MINUTES} dk), ses açıldı.`,
            );
          },
          TEST_MUTE_MINUTES * 60 * 1000,
        );
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [testTimeEnabled, testTime, callMute, callUnmute]);

  const cards = useMemo(() => {
    return Object.keys(PRAYER_LABELS).map((key) => ({
      key,
      title: PRAYER_LABELS[key],
      value: todayRecord?.[key] || "--:--",
    }));
  }, [todayRecord]);

  return (
    <main className="min-h-screen bg-main text-slate-100">
      <div className="mx-auto max-w-6xl px-6 py-8 lg:py-12">
        <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl lg:p-8">
          <div className="window-chrome mb-4 flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3">
            <div className="flex flex-col gap-2">
              <h1 className="text-3xl font-bold tracking-tight lg:text-4xl">
                Ezan Vakti Otomatik Sessiz
              </h1>
              <p className="text-sm text-slate-300">{locationTitle}</p>
            </div>
            <button
              className="btn btn-secondary no-drag"
              onClick={() => setSettingsOpen((v) => !v)}
            >
              {settingsOpen ? "Ayarları Gizle" : "Ayarlar"}
            </button>
          </div>

          <section className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="panel">
              <p className="text-xs uppercase tracking-[0.14em] text-slate-400">
                Takip Durumu
              </p>
              <p className="mt-2 text-lg font-semibold text-amber-200">
                {scheduler.status}
              </p>
              <p className="mt-1 text-sm text-slate-300">
                {loading ? "Veriler yükleniyor" : "Servis aktif"}
              </p>
            </div>

            <div className="panel">
              <label className="switch-row">
                <span>Otomatik Sessize Al</span>
                <input
                  type="checkbox"
                  checked={autoMuteEnabled}
                  onChange={(e) => setAutoMuteEnabled(e.target.checked)}
                />
              </label>
              <p className="mt-3 text-sm text-slate-300">
                Vakit geldiğinde {muteMinutes} dakika sessize alınır.
              </p>
            </div>

            <div className="panel">
              <button onClick={callMute} className="btn w-full">
                Şimdi Sessize Al
              </button>
              <p className="mt-3 text-sm text-slate-300">
                {actionMessage || "Hazır"}
              </p>
            </div>
          </section>

          <section className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            {cards.map((card) => (
              <SummaryCard
                key={card.key}
                title={card.title}
                value={card.value}
                subtitle={todayDateLabel}
              />
            ))}
          </section>

          {settingsOpen ? (
            <section className="mt-6 grid gap-4  lg:grid-cols-2">
              <div className="panel">
                <p className="mb-3 text-sm font-medium text-slate-200">
                  Konum Ayarları
                </p>
                <p className="mb-3 text-xs text-slate-400">
                  Ülke varsayılan olarak Türkiye seçilir.
                </p>

                <label className="input-group mb-4">
                  <span>İl</span>
                  <select
                    className="mb-4"
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                  >
                    {cities.map((c) => (
                      <option key={c.SehirID} value={c.SehirID}>
                        {c.SehirAdi}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="input-group mt-3">
                  <span>İlçe</span>
                  <select
                    value={selectedDistrict}
                    onChange={(e) => setSelectedDistrict(e.target.value)}
                  >
                    {districts.map((d) => (
                      <option key={d.IlceID} value={d.IlceID}>
                        {d.IlceAdi}
                      </option>
                    ))}
                  </select>
                </label>

                <button onClick={loadCountries} className="btn mt-3">
                  Verileri Yenile
                </button>
              </div>

              <div className="panel">
                <p className="mb-3 text-sm font-medium text-slate-200">
                  Gelişmiş / Test
                </p>

                <label className="input-group">
                  <span>Mute Süresi (dakika)</span>
                  <input
                    type="number"
                    min="1"
                    max="90"
                    value={muteMinutes}
                    onChange={(e) =>
                      setMuteMinutes(Number(e.target.value || 1))
                    }
                  />
                </label>

                <label className="mt-4 block text-sm text-slate-200">
                  Tetik Offset:{" "}
                  <strong>
                    {offsetMinutes > 0 ? `+${offsetMinutes}` : offsetMinutes}
                  </strong>{" "}
                  dk
                </label>
                <input
                  className="mt-2 w-full accent-amber-300"
                  type="range"
                  min="-5"
                  max="5"
                  step="1"
                  value={offsetMinutes}
                  onChange={(e) => setOffsetMinutes(Number(e.target.value))}
                />

                <label className="switch-row mt-5">
                  <span>Test Saati Aktif</span>
                  <input
                    type="checkbox"
                    checked={testTimeEnabled}
                    onChange={(e) => setTestTimeEnabled(e.target.checked)}
                  />
                </label>

                <label className="input-group mt-3">
                  <span>Test Saati (HH:MM)</span>
                  <input
                    type="time"
                    value={testTime}
                    onChange={(e) => setTestTime(e.target.value)}
                  />
                </label>

                <div className="mt-3 flex flex-wrap gap-3">
                  <button onClick={callMute} className="btn">
                    Testi Hemen Başlat (Mute)
                  </button>
                  <button onClick={callUnmute} className="btn btn-secondary">
                    Sesi Aç
                  </button>
                </div>
              </div>
            </section>
          ) : null}

          <section className="mt-4">
            {scheduler.lastTriggered ? (
              <p className="text-sm text-amber-200">
                Son tetik: {scheduler.lastTriggered.prayer} (
                {scheduler.lastTriggered.at})
              </p>
            ) : null}
            {error ? <p className="text-sm text-rose-300">{error}</p> : null}
            {!error ? (
              <p className="text-xs text-slate-400">
                Not: Windows'ta `nircmd.exe`, Linux'ta `pactl` gerekir.
              </p>
            ) : null}
          </section>
        </div>
      </div>
    </main>
  );
}
