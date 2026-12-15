import { useId } from "react";



export default function LogPanel() {
  return (
    <section className="panel log-panel" aria-labelledby="log-title">
      <header className="panel-header">
        <h2 id="log-title">System Logs</h2>
      </header>

      <div className="log-placeholder" role="status">
       
        <p>Not yet implemented</p>
      </div>
    </section>
  );
}
