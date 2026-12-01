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

interface AdminAppointment {
  id: number;
  vehicleId: number;
  vehicleTitle: string;
  clientName: string;
  clientEmail: string;
  preferredSlotUtc: string;
  status: "Pending" | "Confirmed";
}

const API_BASE_URL = "http://localhost:5299";
const DEFAULT_ADMIN_KEY = "LuxeDriveAdmin2026!";

export default function AdminPage() {
  const [adminKey, setAdminKey] = useState<string>(DEFAULT_ADMIN_KEY);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [appointments, setAppointments] = useState<AdminAppointment[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<boolean>(false);

  // New vehicle form fields
  const [brand, setBrand] = useState<string>("BMW");
  const [model, setModel] = useState<string>("M4 Competition xDrive");
  const [year, setYear] = useState<string>("2025");
  const [priceText, setPriceText] = useState<string>("$118,000");
  const [mileageText, setMileageText] = useState<string>("420 mi");
  const [specsSummary, setSpecsSummary] = useState<string>("3.0L Twin-Turbo Inline-6 • 523 hp • M xDrive");
  const [tagline, setTagline] = useState<string>("Executive package, carbon bucket seats, clean history.");

  async function loadDashboard(keyToUse = adminKey) {
    try {
      setBusy(true);
      setErrorMessage(null);

      const [vehRes, apptRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/vehicles`, { cache: "no-store" }),
        fetch(`${API_BASE_URL}/api/appointments`, {
          cache: "no-store",
          headers: { "X-Admin-Key": keyToUse },
        }),
      ]);

      if (apptRes.status === 401) {
        throw new Error("Unauthorized: Invalid X-Admin-Key.");
      }

      if (!vehRes.ok || !apptRes.ok) {
        throw new Error("Failed to load admin data from API.");
      }

      const vehData: Vehicle[] = await vehRes.json();
      const apptData: AdminAppointment[] = await apptRes.json();

      setVehicles(vehData);
      setAppointments(apptData);
      setStatusMessage("Admin dashboard synced with SQLite.");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to load admin panel.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    loadDashboard(DEFAULT_ADMIN_KEY);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreateVehicle(e: React.FormEvent) {
    e.preventDefault();
    try {
      setBusy(true);
      setErrorMessage(null);
      setStatusMessage(null);

      const res = await fetch(`${API_BASE_URL}/api/vehicles`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": adminKey,
        },
        body: JSON.stringify({
          brand,
          model,
          year: Number(year),
          priceText,
          mileageText,
          specsSummary,
          tagline,
        }),
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.message ?? `Create failed (HTTP ${res.status}).`);
      }

      setStatusMessage(`Added ${payload.brand} ${payload.model} to showcase.`);
      await loadDashboard(adminKey);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not create vehicle.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVehicleStatus(vehicleId: number, nextStatus: "Available" | "Reserved" | "Sold") {
    try {
      setBusy(true);
      setErrorMessage(null);

      const res = await fetch(`${API_BASE_URL}/api/vehicles/${vehicleId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": adminKey,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message ?? `Status update failed (HTTP ${res.status}).`);
      }

      setStatusMessage(`Vehicle #${vehicleId} status set to ${nextStatus}.`);
      await loadDashboard(adminKey);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Status update failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAppointmentStatus(appointmentId: number, nextStatus: "Pending" | "Confirmed") {
    try {
      setBusy(true);
      setErrorMessage(null);

      const res = await fetch(`${API_BASE_URL}/api/appointments/${appointmentId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": adminKey,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!res.ok) {
        throw new Error(`Appointment update failed (HTTP ${res.status}).`);
      }

      setStatusMessage(`Appointment #${appointmentId} marked as ${nextStatus}.`);
      await loadDashboard(adminKey);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not update appointment.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteAppointment(appointmentId: number) {
    try {
      setBusy(true);
      setErrorMessage(null);

      const res = await fetch(`${API_BASE_URL}/api/appointments/${appointmentId}`, {
        method: "DELETE",
        headers: { "X-Admin-Key": adminKey },
      });

      if (!res.ok) {
        throw new Error(`Delete failed (HTTP ${res.status}).`);
      }

      setStatusMessage(`Appointment #${appointmentId} removed.`);
      await loadDashboard(adminKey);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not delete appointment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 px-6 py-10">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-800 pb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-amber-400">
              Showroom Operations • v0.5.0
            </p>
            <h1 className="text-3xl font-semibold mt-1">LuxeDrive Admin Console</h1>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/"
              className="px-3.5 py-2 rounded-lg text-sm bg-neutral-900 border border-neutral-800 hover:bg-neutral-800"
            >
              Showcase
            </a>
            <a
              href="/test"
              className="px-3.5 py-2 rounded-lg text-sm bg-neutral-900 border border-neutral-800 hover:bg-neutral-800"
            >
              QA Sandbox
            </a>
          </div>
        </header>

        {/* Admin Key Bar */}
        <section className="rounded-2xl bg-neutral-900 border border-neutral-800 p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <label className="text-xs uppercase tracking-wider text-neutral-400 shrink-0">
            Admin Key (X-Admin-Key)
          </label>
          <input
            type="password"
            value={adminKey}
            onChange={(e) => setAdminKey(e.target.value)}
            className="flex-1 rounded-lg bg-neutral-950 border border-neutral-800 px-3 py-2 text-sm text-neutral-100"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => loadDashboard(adminKey)}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-amber-400 text-neutral-950 hover:bg-amber-300 disabled:opacity-40 cursor-pointer"
          >
            Unlock & Sync
          </button>
        </section>

        {errorMessage && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
            {errorMessage}
          </div>
        )}

        {statusMessage && !errorMessage && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
            {statusMessage}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Add New Vehicle Form */}
          <form
            onSubmit={handleCreateVehicle}
            className="rounded-2xl bg-neutral-900 border border-neutral-800 p-6 space-y-3 h-fit"
          >
            <h2 className="text-lg font-semibold">Add Showroom Vehicle</h2>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Brand (e.g. BMW)"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="rounded-lg bg-neutral-950 border border-neutral-800 px-3 py-2 text-sm"
              />
              <input
                type="number"
                required
                placeholder="Year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="rounded-lg bg-neutral-950 border border-neutral-800 px-3 py-2 text-sm"
              />
            </div>

            <input
              type="text"
              required
              placeholder="Model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full rounded-lg bg-neutral-950 border border-neutral-800 px-3 py-2 text-sm"
            />

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Price ($118,000)"
                value={priceText}
                onChange={(e) => setPriceText(e.target.value)}
                className="rounded-lg bg-neutral-950 border border-neutral-800 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Mileage (420 mi)"
                value={mileageText}
                onChange={(e) => setMileageText(e.target.value)}
                className="rounded-lg bg-neutral-950 border border-neutral-800 px-3 py-2 text-sm"
              />
            </div>

            <input
              type="text"
              placeholder="Specs Summary"
              value={specsSummary}
              onChange={(e) => setSpecsSummary(e.target.value)}
              className="w-full rounded-lg bg-neutral-950 border border-neutral-800 px-3 py-2 text-sm"
            />

            <textarea
              rows={2}
              placeholder="Tagline / Provenance Notes"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full rounded-lg bg-neutral-950 border border-neutral-800 px-3 py-2 text-sm"
            />

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 px-4 rounded-xl font-medium text-sm bg-amber-400 text-neutral-950 hover:bg-amber-300 disabled:opacity-40 cursor-pointer"
            >
              Publish Vehicle
            </button>
          </form>

          {/* Inventory & Appointments */}
          <div className="lg:col-span-2 space-y-6">
            <section className="rounded-2xl bg-neutral-900 border border-neutral-800 p-6 space-y-4">
              <h2 className="text-lg font-semibold">Inventory Status Control ({vehicles.length})</h2>
              <div className="space-y-3">
                {vehicles.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-xl bg-neutral-950 border border-neutral-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-medium text-neutral-100">
                        #{v.id} • {v.year} {v.brand} {v.model}
                      </p>
                      <p className="text-xs text-neutral-400 mt-0.5">
                        {v.priceText} • Current Status: <span className="text-amber-400">{v.status}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {(["Available", "Reserved", "Sold"] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={busy || v.status === st}
                          onClick={() => handleVehicleStatus(v.id, st)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer disabled:opacity-35 ${
                            v.status === st
                              ? "bg-amber-400 text-neutral-950"
                              : "bg-neutral-800 text-neutral-200 hover:bg-neutral-700"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl bg-neutral-900 border border-neutral-800 p-6 space-y-4">
              <h2 className="text-lg font-semibold">VIP Appointments Queue ({appointments.length})</h2>
              {appointments.length === 0 ? (
                <p className="text-sm text-neutral-400">No appointments booked yet.</p>
              ) : (
                <div className="space-y-3">
                  {appointments.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-xl bg-neutral-950 border border-neutral-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-neutral-100">
                          {a.clientName} <span className="text-neutral-400 font-normal">({a.clientEmail})</span>
                        </p>
                        <p className="text-xs text-neutral-400 mt-0.5">
                          {a.vehicleTitle} • {new Date(a.preferredSlotUtc).toLocaleString()} •{" "}
                          <span className="text-amber-400">{a.status}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {a.status !== "Confirmed" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleAppointmentStatus(a.id, "Confirmed")}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-400 text-neutral-950 hover:bg-emerald-300 disabled:opacity-40 cursor-pointer"
                          >
                            Confirm
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDeleteAppointment(a.id)}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/15 text-red-300 hover:bg-red-500/25 disabled:opacity-40 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}