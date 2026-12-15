import type { CSSProperties } from "react";
import type { DroneLive } from "../../features/live/useDroneLive";
import type { ChargingSlot, SlotStatus } from "../../features/charging/queue";
import { useChargingQueue } from "../../features/charging/useChargingQueue";
import { barGeometry, positionInWindow, timeTicks, type TimeWindow } from "../../features/charging/timeline";

const DRONE_IDS = [1, 2, 3, 4, 5, 6];
const SIMULATED_DRONE_IDS = new Set([2, 3, 4, 5, 6]);
const MINUTE_MS = 60_000;
const PAST_MS = 30 * MINUTE_MS;
const FUTURE_MS = 90 * MINUTE_MS;
const TICK_MS = 15 * MINUTE_MS;

const STATUS_LABELS: Record<SlotStatus, string> = {
  queued: "Queued",
  charging: "Charging",
};

const clockFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

function minutes(ms: number) {
  return Math.max(1, Math.round(ms / MINUTE_MS));
}

function tipLines(slot: ChargingSlot, status: SlotStatus) {
  const range = `${clockFormat.format(slot.startMs)}–${clockFormat.format(slot.endMs)} (${minutes(slot.endMs - slot.startMs)} min)`;
  const queued = `Queued ${clockFormat.format(slot.queuedAtMs)} at SoC ${slot.socAtQueue.toFixed(1)}%`;
  const target = `Target SoC ${slot.socTarget}%`;

  if (status === "queued") return [`Planned ${range}`, queued, target];
  const started = `Started at SoC ${(slot.socAtStart ?? slot.socAtQueue).toFixed(1)}%`;
  return [`Estimated ${range}`, started, target];
}

function SlotBar({ slot, status, left, width }: { slot: ChargingSlot; status: SlotStatus; left: number; width: number }) {
  const title = `Drone ${slot.droneId} · ${STATUS_LABELS[status]}`;
  const lines = tipLines(slot, status);

  return (
    <div
      className={`cs-bar cs-${status}`}
      style={{ left: `${left}%`, width: `${width}%` }}
      tabIndex={0}
      role="img"
      aria-label={[title, ...lines].join(", ")}
    >
      <span className="cs-bar-text">
        {width > 8 && `${STATUS_LABELS[status]} (${minutes(slot.endMs - slot.startMs)} min)`}
      </span>
      <span className="cs-tip" aria-hidden="true">
        <strong>{title}</strong>
        {lines.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </span>
    </div>
  );
}

export default function ChargingSchedulePanel({ droneId, live }: { droneId: number; live: DroneLive }) {
  const slots = useChargingQueue(live.telemetry, live.mission?.id ?? null);
  const { now } = live;

  const range: TimeWindow = { start: now - PAST_MS, end: now + FUTURE_MS };
  const nowPos = positionInWindow(now, range);

  return (
    <section className="panel charging-panel" aria-labelledby="charging-title">
      <header className="panel-header">
        <h2 id="charging-title">
          Charging Schedule
        </h2>
      </header>

      <div className="cs-chart">
        <div className="cs-axis-row" aria-hidden="true">
          <span />
          <div className="cs-axis">
            {timeTicks(range, TICK_MS).map((tick) => (
              <span key={tick} className="cs-tick" style={{ left: `${positionInWindow(tick, range) * 100}%` }}>
                {clockFormat.format(tick)}
              </span>
            ))}
          </div>
        </div>

        <div className="cs-rows">
          {DRONE_IDS.map((id) => (
            <div className="cs-row" key={id}>
              <span className="cs-label">
                Drone {id}
                {SIMULATED_DRONE_IDS.has(id) && <span className="cs-simulated"> (Simulated)</span>}
              </span>
              <div className="cs-track">
                {id === droneId &&
                  slots.map((slot) => {
                    const geometry = barGeometry(slot.startMs, slot.endMs, range);
                    if (!geometry) return null;
                    return (
                      <SlotBar
                        key={slot.id}
                        slot={slot}
                        status={slot.status}
                        left={geometry.left}
                        width={geometry.width}
                      />
                    );
                  })}
              </div>
            </div>
          ))}

          <div className="cs-now" style={{ "--pos": nowPos } as CSSProperties} aria-hidden="true" />
        </div>

      </div>
    </section>
  );
}
