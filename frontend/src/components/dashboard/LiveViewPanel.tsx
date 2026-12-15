import type { DroneLive } from "../../features/live/useDroneLive";
import { duration } from "./format";

const CAMERA_TEXT = {
  waiting: "Waiting for frames",
  receiving: "Receiving frames",
  error: "Could not load a camera frame",
} as const;

export default function LiveViewPanel({ droneId, live }: { droneId: number; live: DroneLive }) {
  const { canvasRef, camera, frameStats, now, mission } = live;

  return (
    <section className="panel live-panel" aria-labelledby="live-title">
      <header className="panel-header">
        <h2 id="live-title">
          Live View <span className="panel-subtitle">Drone {droneId} Camera</span>
        </h2>
      </header>

      <div className="live-body">
        <div className="live-frame">
          <canvas ref={canvasRef} width={640} height={360} aria-label={`Drone ${droneId} camera feed`} />
          {camera !== "receiving" && (
            <div className="live-overlay" role="status">{CAMERA_TEXT[camera]}</div>
          )} 
        </div>
      </div>
    </section>
  );
}
