import { useState } from "react";
import type { Telemetry } from "../live/useDroneLive";
import { INITIAL_QUEUE_STATE, nextQueueState, type ChargingSlot, type QueueState } from "./queue";

type Tracked = { missionId: number | null; lastTelemetryId: number | null; queue: QueueState };

export function useChargingQueue(telemetry: Telemetry | null, missionId: number | null): ChargingSlot[] {
  const [tracked, setTracked] = useState<Tracked>({
    missionId: null,
    lastTelemetryId: null,
    queue: INITIAL_QUEUE_STATE,
  });

  let next = tracked;

  if (missionId !== null && missionId !== next.missionId) {
    next = { missionId, lastTelemetryId: next.lastTelemetryId, queue: INITIAL_QUEUE_STATE };
  }

  if (telemetry && telemetry.id !== next.lastTelemetryId && (missionId === null || telemetry.mission_id === missionId)) {
    next = { ...next, lastTelemetryId: telemetry.id, queue: nextQueueState(next.queue, telemetry) };
  }

  if (next !== tracked) setTracked(next);
  return next.queue.slots;
}
