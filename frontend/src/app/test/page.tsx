"use client";

import { useEffect, useState } from "react";

interface Vehicle {
  id: number;
  brand: string;
  model: string;
  year: number;
  priceText: string;
  mileageText: string;
  status: "Available" | "Reserved" | "Sold";
  tagline: string;
  specsSummary: string;
  remainingOptionSeconds: number;
}

interface Appointment {
  id: number;
  vehicleId: number;
  clientName: string;
  clientEmail: string;
  preferredSlotUtc: string;
  status: "Pending" | "Confirmed";
}

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://luxedrive-api.onrender.com"
    : "http://localhost:5299")
).replace(/\/+$/, "");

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
  const [selectedFilter, setSelectedFilter] = useState<"All" | "Available" | "Reserved">("All");

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [clientName, setClientName] = useState<string>("");
  const [clientEmail, setClientEmail] = useState<string>("");
  const [preferredSlot, setPreferredSlot] = useState<string>("");
  const [bookingLoading, setBookingLoading] = useState<boolean>(false);
  const [bookingFeedback, setBookingFeedback] = useState<string | null>(null);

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

  useEffect(() => {
    const timer = window.setInterval(() => {
      setVehicles((prev) =>
        prev.map((item) => {
          if (item.status !== "Reserved" || item.remainingOptionSeconds <= 0) {
            return item;
          }

          const nextSeconds = item.remainingOptionSeconds - 1;
          if (nextSeconds <= 0) {
            return {
              ...item,
              status: "Available",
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

  const filteredVehicles = vehicles.filter((v) => {
    if (selectedFilter === "All") return true;
    return v.status === selectedFilter;
  });

  const activeVehicle =
    vehicles.find((v) => v.id === selectedVehicleId) ?? filteredVehicles[0] ?? null;

  useEffect(() => {
    setBookingFeedback(null);

    if (!activeVehicle) {
      setAppointments([]);
      return;
    }

    let cancelled = false;
    async function loadAppointments() {
      try {
        const res = await fetch(`${API_BASE_URL}/api/vehicles/${activeVehicle!.id}/appointments`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data: Appointment[] = await res.json();
        if (!cancelled) {
          setAppointments(data);
        }
      } catch {
        // Keep UI resilient if appointment fetch fails
      }
    }

    loadAppointments();
    return () => {
      cancelled = true;
    };
  }, [activeVehicle?.id]);

  async function handleLockOption(vehicleId: number) {
    try {
      setSubmittingOption(true);
      setError(null);
      const response = await fetch(`${API_BASE_URL}/api/vehicles/${vehicleId}/option`, {
        method: "POST",
      });
      if (!response.ok) {
        throw new Error("Could not place 15-minute option hold.");
      }
      const updated: Vehicle = await response.json();
      setVehicles((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Option hold failed.");
    } finally {
      setSubmittingOption(false);
    }
  }

  async function handleBookAppointment(e: React.FormEvent) {
    e.preventDefault();
    if (!activeVehicle) return;

    try {
      setBookingLoading(true);
      setBookingFeedback(null);

      const slotIso = new Date(preferredSlot).toISOString();
      const res = await fetch(`${API_BASE_URL}/api/vehicles/${activeVehicle.id}/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientName,
          clientEmail,
          preferredSlotUtc: slotIso,
        }),
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.message ?? "Could not schedule appointment.");
      }

      setAppointments((prev) => [...prev, payload]);
      setClientName("");
      setClientEmail("");
      setPreferredSlot("");
      setBookingFeedback("VIP appointment request submitted.");
    } catch (err) {
      setBookingFeedback(err instanceof Error ? err.message : "Booking failed.");
    } finally {
      setBookingLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 px-6 py-12">
      <div className="max-w-6xl mx-auto">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-neutral-800 pb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-amber-400">
              Private Collection & Showroom • v0.5.0
            </p>
            <h1 className="text-3xl md:text-5xl font-semibold mt-2">
              LuxeDrive Showcase
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(["All", "Available", "Reserved"] as const).map((filter) => (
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

            <a
              href="/admin"
              className="px-4 py-2 rounded-lg text-sm font-medium bg-neutral-900 text-amber-300 hover:bg-neutral-800 border border-amber-400/30"
            >
              Admin →
            </a>
          </div>
        </header>

        {loading && (
          <p className="text-neutral-400 mt-10">Loading inventory from ASP.NET Core API...</p>
        )}

        {error && (
          <div className="mt-10 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
            Connection / Action Error: {error}
          </div>
        )}

        {!loading && !error && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-10">
            <section className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredVehicles.map((vehicle) => {
                const isSelected = activeVehicle?.id === vehicle.id;
                const badgeStyle =
                  vehicle.status === "Available"
                    ? "bg-emerald-500/15 text-emerald-300"
                    : vehicle.status === "Reserved"
                    ? "bg-amber-500/15 text-amber-300"
                    : "bg-red-500/15 text-red-300";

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
                        <span className={`px-2.5 py-1 rounded-full font-medium ${badgeStyle}`}>
                          {vehicle.status === "Reserved"
                            ? `Reserved (${formatCountdown(vehicle.remainingOptionSeconds)})`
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
                      <span className="text-xs text-amber-300/90">Inspect →</span>
                    </div>
                  </article>
                );
              })}
            </section>

            <aside className="rounded-2xl bg-neutral-900 border border-neutral-800 p-6 h-fit">
              {activeVehicle ? (
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-amber-400">
                    Vehicle Dossier & Hold
                  </p>
                  <h3 className="text-2xl font-semibold mt-2">
                    {activeVehicle.brand} {activeVehicle.model}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1">
                    {activeVehicle.year} Model • {activeVehicle.mileageText}
                  </p>

                  <p className="text-xs font-medium text-neutral-300 mt-4 bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2">
                    {activeVehicle.specsSummary}
                  </p>

                  <p className="text-sm text-neutral-400 mt-4 leading-relaxed">
                    {activeVehicle.tagline}
                  </p>

                  <div className="mt-6 rounded-xl bg-neutral-950 border border-neutral-800 p-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-neutral-400">Asking Price</span>
                      <span className="font-semibold text-amber-400">{activeVehicle.priceText}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm mt-2">
                      <span className="text-neutral-400">Showroom Status</span>
                      <span className="font-medium text-neutral-100">{activeVehicle.status}</span>
                    </div>
                    {activeVehicle.status === "Reserved" && (
                      <div className="flex items-center justify-between text-sm mt-2 pt-2 border-t border-neutral-800">
                        <span className="text-amber-300">Hold Expires In</span>
                        <span className="font-mono font-semibold text-amber-400">
                          {formatCountdown(activeVehicle.remainingOptionSeconds)}
                        </span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={submittingOption || activeVehicle.status !== "Available"}
                    onClick={() => handleLockOption(activeVehicle.id)}
                    className="w-full mt-6 py-3 px-4 rounded-xl font-medium text-sm transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed bg-amber-400 text-neutral-950 hover:bg-amber-300"
                  >
                    {activeVehicle.status === "Reserved"
                      ? `Hold Active (${formatCountdown(activeVehicle.remainingOptionSeconds)})`
                      : activeVehicle.status === "Sold"
                      ? "Vehicle Sold"
                      : submittingOption
                      ? "Placing Hold..."
                      : "Place 15-Min Option Hold"}
                  </button>

                  <form
                    onSubmit={handleBookAppointment}
                    className="mt-6 pt-6 border-t border-neutral-800 space-y-3"
                  >
                    <p className="text-xs uppercase tracking-[0.2em] text-amber-400">
                      Book VIP Viewing / Test Drive
                    </p>

                    <input
                      type="text"
                      required
                      placeholder="Full Name"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="w-full rounded-lg bg-neutral-950 border border-neutral-800 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
                    />

                    <input
                      type="email"
                      required
                      placeholder="Email Address"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      className="w-full rounded-lg bg-neutral-950 border border-neutral-800 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
                    />

                    <input
                      type="datetime-local"
                      required
                      value={preferredSlot}
                      onChange={(e) => setPreferredSlot(e.target.value)}
                      className="w-full rounded-lg bg-neutral-950 border border-neutral-800 px-3 py-2 text-sm text-neutral-100"
                    />

                    <button
                      type="submit"
                      disabled={bookingLoading || activeVehicle.status === "Sold"}
                      className="w-full py-2.5 px-4 rounded-xl font-medium text-sm transition cursor-pointer disabled:opacity-40 bg-neutral-100 text-neutral-950 hover:bg-white"
                    >
                      {bookingLoading ? "Scheduling..." : "Request VIP Slot"}
                    </button>

                    {bookingFeedback && (
                      <p className="text-xs text-amber-300">{bookingFeedback}</p>
                    )}

                    {appointments.length > 0 && (
                      <div className="pt-3 space-y-2">
                        <p className="text-xs text-neutral-400">
                          Scheduled Slots ({appointments.length})
                        </p>
                        {appointments.map((appt) => (
                          <div
                            key={appt.id}
                            className="rounded-lg bg-neutral-950 border border-neutral-800 px-3 py-2 text-xs flex items-center justify-between gap-2"
                          >
                            <span className="text-neutral-200 truncate">{appt.clientName}</span>
                            <span className="text-amber-400 shrink-0">
                              {new Date(appt.preferredSlotUtc).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </form>
                </div>
              ) : (
                <p className="text-sm text-neutral-400">No vehicle selected.</p>
              )}
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}