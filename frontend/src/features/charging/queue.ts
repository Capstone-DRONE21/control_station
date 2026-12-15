import type { Telemetry } from "../live/useDroneLive";

export const QUEUE_SOC_PERCENT = 25;
export const REARM_SOC_PERCENT = 30;
export const TARGET_SOC_PERCENT = 95;
export const CHARGE_RATE_PERCENT_PER_MIN = 1.5;
export const ON_PAD_RADIUS_M = 0.5;

const LANDING_ALLOWANCE_MS = 20_000;
const MIN_RETURN_SPEED_MPS = 1;

const FLYING_STATES = new Set(["on_mission", "returning_to_base", "waiting_for_pad", "landing"]);
const GROUNDED_STATES = new Set(["idle", "charging"]);

export type SlotStatus = "queued" | "charging";

export type ChargingSlot = {
  id: number;
  droneId: number;
  status: SlotStatus;
  queuedAtMs: number;
  socAtQueue: number;
  startMs: number;
  endMs: number;
  socAtStart: number | null;
  socTarget: number;
  closed: boolean;
};

export type QueueState = {
  armed: boolean;
  slots: ChargingSlot[];
};

export const INITIAL_QUEUE_STATE: QueueState = { armed: true, slots: [] };

function chargeDurationMs(soc: number) {
  const missing = Math.max(0, TARGET_SOC_PERCENT - soc);
  return (missing / CHARGE_RATE_PERCENT_PER_MIN) * 60_000;
}

function distanceToPad(t: Telemetry) {
  if (t.pos_x_m === null || t.pos_z_m === null) return null;
  return Math.hypot(t.pos_x_m, t.pos_z_m);
}

function arrivalEtaMs(t: Telemetry) {
  const distance = distanceToPad(t) ?? 0;
  const speed = Math.max(t.speed_mps ?? 0, MIN_RETURN_SPEED_MPS);
  return (distance / speed) * 1000 + LANDING_ALLOWANCE_MS;
}

export function isOnPad(t: Telemetry) {
  const distance = distanceToPad(t);
  return GROUNDED_STATES.has(t.state) && distance !== null && distance <= ON_PAD_RADIUS_M;
}

function replaceLast(slots: ChargingSlot[], slot: ChargingSlot) {
  return [...slots.slice(0, -1), slot];
}

export function nextQueueState(prev: QueueState, t: Telemetry): QueueState {
  const now = Date.parse(t.recorded_at);
  const soc = t.battery_soc_percent;
  const last = prev.slots.at(-1);
  const active = last && !last.closed ? last : null;

  if (!active) {
    if (!prev.armed) {
      return soc !== null && soc > REARM_SOC_PERCENT ? { ...prev, armed: true } : prev;
    }
    if (soc === null || soc > QUEUE_SOC_PERCENT || !FLYING_STATES.has(t.state)) return prev;

    const startMs = now + arrivalEtaMs(t);
    const slot: ChargingSlot = {
      id: (last?.id ?? 0) + 1,
      droneId: t.drone_id,
      status: "queued",
      queuedAtMs: now,
      socAtQueue: soc,
      startMs,
      endMs: startMs + chargeDurationMs(soc),
      socAtStart: null,
      socTarget: TARGET_SOC_PERCENT,
      closed: false,
    };
    return { armed: false, slots: [...prev.slots, slot] };
  }

  if (active.status === "queued") {
    const currentSoc = soc ?? active.socAtQueue;

    if (isOnPad(t)) {
      return {
        ...prev,
        slots: replaceLast(prev.slots, {
          ...active,
          status: "charging",
          startMs: now,
          endMs: now + chargeDurationMs(currentSoc),
          socAtStart: currentSoc,
        }),
      };
    }

    if (FLYING_STATES.has(t.state)) {
      const startMs = now + arrivalEtaMs(t);
      return {
        ...prev,
        slots: replaceLast(prev.slots, { ...active, startMs, endMs: startMs + chargeDurationMs(currentSoc) }),
      };
    }

    return prev;
  }

  const reachedTarget = soc !== null && soc >= active.socTarget;
  if (!isOnPad(t) || reachedTarget) {
    return { ...prev, slots: replaceLast(prev.slots, { ...active, closed: true, endMs: now }) };
  }

  if (soc !== null && active.socAtStart !== null && soc > active.socAtStart) {
    return { ...prev, slots: replaceLast(prev.slots, { ...active, endMs: now + chargeDurationMs(soc) }) };
  }

  return prev;
}
