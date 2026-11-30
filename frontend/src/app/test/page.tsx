"use client";

import { useEffect, useState } from "react";

interface Vehicle {
  id: number;
  brand: string;
  model: string;
  year: number;
  status: "Available" | "Reserved" | "Sold";
  remainingOptionSeconds: number;
}

interface LogEntry {
  id: number;
  label: string;
  status: number;
  ok: boolean;
  body: string;
}

const API_BASE_URL = "http://localhost:5299";

function getFutureSlotLocalInput(hoursAhead = 24): string {
  const target = new Date(Date.now() + hoursAhead * 60 * 60 * 1000);
  target.setSeconds(0, 0);
  const offsetMs = target.getTimezoneOffset() * 60 * 1000;
  return new Date(target.getTime() - offsetMs).toISOString().slice(0, 16);
}

function getPastSlotLocalInput(hoursAgo = 3): string {
  const target = new Date(Date.now() - hoursAgo * 60 * 60 * 1000);
  target.setSeconds(0, 0);
  const offsetMs = target.getTimezoneOffset() * 60 * 1000;
  return new Date(target.getTime() - offsetMs).toISOString().slice(0, 16);
}

export default function TestConsolePage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehicleId, setVehicleId] = useState<number>(1);
  const [clientName, setClientName] = useState<string>("Enes Test Client");
  const [clientEmail, setClientEmail] = useState<string>("test@luxedrive.dev");
  const [slotInput, setSlotInput] = useState<string>(() => getFutureSlotLocalInput(24));
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [busy, setBusy] = useState<boolean>(false);

  function pushLog(label: string, status: number, ok: boolean, data: unknown) {
    setLogs((prev) => [
      {
        id: Date.now() + Math.random(),
        label,
        status,
        ok,
        body: typeof data === "string" ? data : JSON.stringify(data, null, 2),
      },
      ...prev,
    ]);
  }

  async function refreshVehicles() {
    try {
      const res = await fetch(`${API_BASE_URL}/api/vehicles`, { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (Array.isArray(data)) {
        setVehicles(data);
        if (data.length > 0 && !data.some((v: Vehicle) => v.id === vehicleId)) {
          setVehicleId(data[0].id);
        }
      }
      pushLog("GET /api/vehicles", res.status, res.ok, data);
    } catch (err) {
      pushLog("GET /api/vehicles (Network Error)", 0, false, String(err));
    }
  }

  useEffect(() => {
    refreshVehicles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function sendAppointment(customSlotLocal?: string, tag = "POST Appointment") {
    try {
      setBusy(true);
      const rawSlot = customSlotLocal ?? slotInput;
      const preferredSlotUtc = new Date(rawSlot).toISOString();

      const res = await fetch(`${API_BASE_URL}/api/vehicles/${vehicleId}/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientName,
          clientEmail,
          preferredSlotUtc,
        }),
      });

      const data = await res.json().catch(() => null);
      pushLog(`${tag} (Vehicle #${vehicleId})`, res.status, res.ok, data);
    } catch (err) {
      pushLog(`${tag} (Network Error)`, 0, false, String(err));
    } finally {
      setBusy(false);
    }
  }

  async function testOptionLock() {
    try {
      setBusy(true);
      const res = await fetch(`${API_BASE_URL}/api/vehicles/${vehicleId}/option`, {
        method: "POST",
      });
      const data = await res.json().catch(() => null);
      pushLog(`POST /api/vehicles/${vehicleId}/option`, res.status, res.ok, data);
      await refreshVehicles();
    } catch (err) {
      pushLog("POST option (Network Error)", 0, false, String(err));
    } finally {
      setBusy(false);
    }
  }

  async function listAppointments() {
    try {
      setBusy(true);
      const res = await fetch(`${API_BASE_URL}/api/vehicles/${vehicleId}/appointments`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => null);
      pushLog(`GET /api/vehicles/${vehicleId}/appointments`, res.status, res.ok, data);
    } catch (err) {
      pushLog("GET appointments (Network Error)", 0, false, String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 px-6 py-10">
      <div className="max-w-5xl mx-auto space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-800 pb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-amber-400">
              LuxeDrive QA & API Sandbox • v0.4.0
            </p>
            <h1 className="text-3xl font-semibold mt-1">Test Console (/test)</h1>
          </div>
          <a
            href="/"
            className="px-4 py-2 rounded-lg text-sm bg-neutral-900 border border-neutral-800 hover:bg-neutral-800"
          >
            ← Back to Showcase
          </a>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-neutral-900 border border-neutral-800 p-6 space-y-4">
            <h2 className="text-lg font-semibold">1. Appointment & Conflict Scenarios</h2>

            <div>
              <label className="block text-xs text-neutral-400 mb-1">Target Vehicle</label>
              <select
                value={vehicleId}
                onChange={(e) => setVehicleId(Number(e.target.value))}
                className="w-full rounded-lg bg-neutral-950 border border-neutral-800 px-3 py-2 text-sm"
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    #{v.id} — {v.brand} {v.model} ({v.status})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-neutral-400 mb-1">Client Name</label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full rounded-lg bg-neutral-950 border border-neutral-800 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-400 mb-1">Client Email</label>
                <input
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  className="w-full rounded-lg bg-neutral-950 border border-neutral-800 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-neutral-400 mb-1">Slot Date & Time</label>
              <input
                type="datetime-local"
                value={slotInput}
                onChange={(e) => setSlotInput(e.target.value)}
                className="w-full rounded-lg bg-neutral-950 border border-neutral-800 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => sendAppointment(slotInput, "Book Slot (Expect 201 or 409)")}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-amber-400 text-neutral-950 hover:bg-amber-300 disabled:opacity-40 cursor-pointer"
              >
                Send Slot / Test Duplicate (409)
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => sendAppointment(getPastSlotLocalInput(3), "Past Slot Check (Expect 400)")}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40 cursor-pointer"
              >
                Test Past Slot (400)
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={listAppointments}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40 cursor-pointer"
              >
                List Vehicle Slots
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-neutral-900 border border-neutral-800 p-6 space-y-4">
            <h2 className="text-lg font-semibold">2. Option Hold & Inventory Check</h2>
            <p className="text-sm text-neutral-400">
              Test placing a 15-minute option hold on the selected vehicle or refresh the live
              inventory list from SQLite.
            </p>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={testOptionLock}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-emerald-400 text-neutral-950 hover:bg-emerald-300 disabled:opacity-40 cursor-pointer"
              >
                Place 15-Min Hold
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={refreshVehicles}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40 cursor-pointer"
              >
                Refresh Vehicles
              </button>

              <button
                type="button"
                onClick={() => setLogs([])}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-neutral-950 border border-neutral-800 text-neutral-400 hover:text-neutral-200 cursor-pointer"
              >
                Clear Logs
              </button>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">API Response Log</h2>
          {logs.length === 0 ? (
            <div className="rounded-2xl bg-neutral-900/60 border border-neutral-800 p-6 text-sm text-neutral-400">
              No requests triggered yet. Use the buttons above to test endpoints.
            </div>
          ) : (
            logs.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl bg-neutral-900 border border-neutral-800 p-4 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-neutral-200">{entry.label}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-mono ${
                      entry.ok
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    HTTP {entry.status}
                  </span>
                </div>
                <pre className="text-xs font-mono text-neutral-300 bg-neutral-950 rounded-lg p-3 overflow-x-auto">
                  {entry.body}
                </pre>
              </div>
            ))
          )}
        </section>
      </div>
    </main>
  );
}
