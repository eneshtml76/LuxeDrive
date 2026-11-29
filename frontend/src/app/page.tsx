"use client";

import { useEffect, useState } from "react";

interface Vehicle {
  id: number;
  brand: string;
  model: string;
  year: number;
  priceText: string;
  mileageText: string;
  status: "Vitrinde" | "Opsiyonlu" | "Satıldı";
  tagline: string;
  remainingOptionSeconds: number;
}

const API_BASE_URL = "http://localhost:5299";

function formatCountdown(totalSeconds: number): string {
  const safeSeconds = Math.max(0, totalSeconds);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function HomePage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [submittingOption, setSubmittingOption] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<"Tümü" | "Vitrinde" | "Opsiyonlu">("Tümü");

  // Fetch initial showcase inventory from the .NET API on mount
  useEffect(() => {
    async function loadVehicles() {
      try {
        setLoading(true);
        const response = await fetch(`${API_BASE_URL}/api/vehicles`, { cache: "no-store" });
        if (!response.ok) {
          throw new Error("Failed to fetch vehicles from API.");
        }
        const data: Vehicle[] = await response.json();
        setVehicles(data);
        if (data.length > 0) {
          setSelectedVehicleId(data[0].id);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load vehicles.");
      } finally {
        setLoading(false);
      }
    }

    loadVehicles();
  }, []);

  // Tick active 15-minute option countdowns every second on the client
  useEffect(() => {
    const timer = window.setInterval(() => {
      setVehicles((prev) =>
        prev.map((item) => {
          if (item.status !== "Opsiyonlu" || item.remainingOptionSeconds <= 0) {
            return item;
          }

          const nextSeconds = item.remainingOptionSeconds - 1;
          if (nextSeconds <= 0) {
            return {
              ...item,
              status: "Vitrinde",
              remainingOptionSeconds: 0,
            };
          }

          return {
            ...item,
            remainingOptionSeconds: nextSeconds,
          };
        })
      );
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  async function handleLockOption(vehicleId: number) {
    try {
      setSubmittingOption(true);
      setError(null);
      const response = await fetch(`${API_BASE_URL}/api/vehicles/${vehicleId}/option`, {
        method: "POST",
      });
      if (!response.ok) {
        throw new Error("Could not place 15-minute option lock.");
      }
      const updated: Vehicle = await response.json();
      setVehicles((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Option action failed.");
    } finally {
      setSubmittingOption(false);
    }
  }

  const filteredVehicles = vehicles.filter((v) => {
    if (selectedFilter === "Tümü") return true;
    return v.status === selectedFilter;
  });

  const activeVehicle =
    vehicles.find((v) => v.id === selectedVehicleId) ?? filteredVehicles[0] ?? null;

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 px-6 py-12">
      <div className="max-w-6xl mx-auto">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-neutral-800 pb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-amber-400">
              Özel Koleksiyon & Galeri • v0.2.0
            </p>
            <h1 className="text-3xl md:text-5xl font-semibold mt-2">
              LuxeDrive Vitrin
            </h1>
          </div>

          <div className="flex gap-2">
            {(["Tümü", "Vitrinde", "Opsiyonlu"] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setSelectedFilter(filter)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                  selectedFilter === filter
                    ? "bg-amber-400 text-neutral-950"
                    : "bg-neutral-900 text-neutral-300 hover:bg-neutral-800 border border-neutral-800"
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </header>

        {loading && (
          <p className="text-neutral-400 mt-10">Araçlar C# API üzerinden yükleniyor...</p>
        )}

        {error && (
          <div className="mt-10 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
            Bağlantı / işlem hatası: {error}
          </div>
        )}

        {!loading && !error && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-10">
            <section className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredVehicles.map((vehicle) => {
                const isSelected = activeVehicle?.id === vehicle.id;

                return (
                  <article
                    key={vehicle.id}
                    onClick={() => setSelectedVehicleId(vehicle.id)}
                    className={`rounded-2xl bg-neutral-900/90 border p-6 flex flex-col justify-between transition cursor-pointer ${
                      isSelected
                        ? "border-amber-400/80 ring-1 ring-amber-400/30"
                        : "border-neutral-800 hover:border-neutral-700"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-neutral-400">
                        <span>{vehicle.year} • {vehicle.mileageText}</span>
                        <span
                          className={`px-2.5 py-1 rounded-full font-medium ${
                            vehicle.status === "Vitrinde"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-amber-500/15 text-amber-300"
                          }`}
                        >
                          {vehicle.status === "Opsiyonlu"
                            ? `Opsiyonlu (${formatCountdown(vehicle.remainingOptionSeconds)})`
                            : vehicle.status}
                        </span>
                      </div>

                      <h2 className="text-xl font-semibold mt-4">
                        {vehicle.brand} <span className="text-neutral-300 font-normal">{vehicle.model}</span>
                      </h2>

                      <p className="text-sm text-neutral-400 mt-2 leading-relaxed">
                        {vehicle.tagline}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-neutral-800 flex items-center justify-between">
                      <span className="text-lg font-semibold text-amber-400">
                        {vehicle.priceText}
                      </span>
                      <span className="text-xs text-amber-300/90">İncele →</span>
                    </div>
                  </article>
                );
              })}
            </section>

            <aside className="rounded-2xl bg-neutral-900 border border-neutral-800 p-6 h-fit">
              {activeVehicle ? (
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-amber-400">
                    Araç Detayı & Opsiyon
                  </p>
                  <h3 className="text-2xl font-semibold mt-2">
                    {activeVehicle.brand} {activeVehicle.model}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1">
                    {activeVehicle.year} Model • {activeVehicle.mileageText}
                  </p>

                  <p className="text-sm text-neutral-300 mt-4 leading-relaxed">
                    {activeVehicle.tagline}
                  </p>

                  <div className="mt-6 rounded-xl bg-neutral-950 border border-neutral-800 p-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-neutral-400">Liste Fiyatı</span>
                      <span className="font-semibold text-amber-400">{activeVehicle.priceText}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm mt-2">
                      <span className="text-neutral-400">Güncel Durum</span>
                      <span className="font-medium text-neutral-100">{activeVehicle.status}</span>
                    </div>
                    {activeVehicle.status === "Opsiyonlu" && (
                      <div className="flex items-center justify-between text-sm mt-2 pt-2 border-t border-neutral-800">
                        <span className="text-amber-300">Opsiyon Kalan Süre</span>
                        <span className="font-mono font-semibold text-amber-400">
                          {formatCountdown(activeVehicle.remainingOptionSeconds)}
                        </span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={submittingOption || activeVehicle.status !== "Vitrinde"}
                    onClick={() => handleLockOption(activeVehicle.id)}
                    className="w-full mt-6 py-3 px-4 rounded-xl font-medium text-sm transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed bg-amber-400 text-neutral-950 hover:bg-amber-300"
                  >
                    {activeVehicle.status === "Opsiyonlu"
                      ? `Opsiyon Aktif (${formatCountdown(activeVehicle.remainingOptionSeconds)})`
                      : submittingOption
                      ? "Opsiyon Kaydediliyor..."
                      : "15 Dakika Opsiyonla"}
                  </button>
                </div>
              ) : (
                <p className="text-sm text-neutral-400">Gösterilecek araç seçilmedi.</p>
              )}
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}