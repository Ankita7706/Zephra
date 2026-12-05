import React, { useEffect, useState } from 'react';
import { Brain } from 'lucide-react';
import StatusBadge from '../ui/StatusBadge';
import { fetchModelOutput } from '../../services/monitoringService';

const pct = (v) => (v == null ? '—' : `${(v * 100).toFixed(0)}%`);

function Row({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-[#335441]/15 py-1.5 text-xs last:border-0">
      <span className="font-medium text-[#335441]/70">{label}</span>
      <span className="text-right font-bold text-[#335441]">{children}</span>
    </div>
  );
}

export default function ModelOutputPanel({ demoMode, apiBaseUrl }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (demoMode || !apiBaseUrl) return undefined;
    let stop = false;
    const load = async () => {
      try {
        const res = await fetchModelOutput({ demoMode, apiBaseUrl });
        if (!stop) {
          setData(res);
          setError(null);
        }
      } catch (err) {
        if (!stop) setError(err.message);
      }
    };
    load();
    const id = setInterval(load, 2000);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [demoMode, apiBaseUrl]);

  const ac = data?.acoustic;
  const probs = Object.entries(ac?.probabilities || {}).sort((a, b) => b[1] - a[1]);

  return (
    <div className="col-span-full rounded-2xl border-2 border-[#335441] bg-white p-4 nb-shadow">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4 text-[#335441]" aria-hidden="true" />
          <h3 className="font-display text-sm font-extrabold text-[#335441]">Model Output</h3>
        </div>
        <StatusBadge variant={data?.running && !data?.unavailable ? 'warning' : 'neutral'}>
          {demoMode ? 'Demo Mode' : data?.running && !data?.unavailable ? 'Experimental' : 'No Output'}
        </StatusBadge>
      </div>

      {demoMode && <p className="text-xs text-[#335441]/75">Turn Demo Mode off and connect the backend to see live model output.</p>}
      {error && <p className="text-xs font-medium text-[#9a3412]">Backend unreachable: {error}</p>}

      {data && (
        <>
          {data.unavailable && (
            <p className="mb-2 rounded-lg border-2 border-dashed border-[#335441] bg-[#fef7e5] p-2 text-[11px] font-medium text-[#335441]">
              {data.unavailable}
            </p>
          )}

          <Row label="Data source">{data.dataSource || '—'}</Row>
          <Row label="Models">
            {data.acousticModel?.loaded ? `acoustic ${data.acousticModel.version}` : 'acoustic not loaded'}
            <br />
            {data.sensorModel?.loaded ? `sensor ${data.sensorModel.version}` : 'sensor not loaded'}
          </Row>
          <Row label="Validation">
            {!data.acousticModel?.loaded && !data.sensorModel?.loaded
              ? 'No model loaded'
              : data.productionValidated
              ? 'Production validated'
              : `Not production validated (${data.modelDatasetSource || 'unknown'}-data models)`}
          </Row>

          {ac && (
            <>
              <Row label="Acoustic prediction">
                {ac.status === 'ok' ? `${ac.prediction} (${pct(ac.confidence)})` : `unavailable: ${String(ac.reason || ac.status).replace(/_/g, ' ')}`}
              </Row>
              {ac.status === 'ok' &&
                probs.map(([name, v]) => (
                  <div key={name} className="py-0.5">
                    <div className="flex justify-between text-[11px] text-[#335441]/80">
                      <span>{name.replace(/_/g, ' ')}</span>
                      <span>{pct(v)}</span>
                    </div>
                    <div className="h-1.5 rounded bg-[#335441]/15">
                      <div className="h-1.5 rounded bg-[#335441]" style={{ width: pct(v) }} />
                    </div>
                  </div>
                ))}
            </>
          )}

          {data.sensor && (
            <Row label="Sensor anomaly">
              {data.sensor.status === 'ok'
                ? `${data.sensor.anomaly ? 'Anomalous' : 'Normal'} · score ${data.sensor.score?.toFixed(2)} / threshold ${data.sensor.threshold?.toFixed(2)}`
                : `unavailable: ${String(data.sensor.reason || data.sensor.status).replace(/_/g, ' ')}`}
            </Row>
          )}

          {data.fusion && (
            <>
              <Row label="Fusion state">
                {data.fusion.label} · evidence {data.fusion.evidenceScore?.toFixed(2)}
                <br />
                {data.fusion.windows} windows · pressure {data.fusion.alignedPressure ? 'aligned' : 'not aligned'}
              </Row>
              <p className="mt-2 text-[11px] font-medium text-[#335441]/75">{data.fusion.explanation.join(' ')}</p>
            </>
          )}
        </>
      )}
    </div>
  );
}
