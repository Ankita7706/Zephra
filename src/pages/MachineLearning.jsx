import React from 'react';
import DataCard from '../components/ui/DataCard';
import { Gate, Metric, Notice, StateBadge, Table, fmt } from '../components/hardware/common';
import usePolling from '../hooks/usePolling';
import { fetchFusionLatest, fetchInferenceLatest, fetchInferenceStatus, fetchMlStatus } from '../services/hardwareService';

export default function MachineLearning() {
  const ml = usePolling((o) => fetchMlStatus(o), 5000);
  const inf = usePolling((o) => fetchInferenceStatus(o), 3000);
  const latest = usePolling((o) => fetchInferenceLatest(o), 2000);
  const fusion = usePolling((o) => fetchFusionLatest(o), 2000);
  const models = Object.entries(inf.data?.models || {});
  const ac = latest.data?.acoustic;
  const se = latest.data?.sensor;
  const probs = Object.entries(ac?.probabilities || {}).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-5">
      <Notice tone="warn">
        <strong>Synthetic versus real:</strong> every trained model in this repository was fitted on synthetic data. No measured-data model exists (Phase 4B
        is not done), so no accuracy figure here describes real industrial performance.
      </Notice>
      <Gate poll={ml} what="model status">
        {(m) => (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Metric label="Active model version" value={m.model_version || 'none loaded'} />
              <Metric label="Dataset source" value={m.dataset_source} />
              <Metric label="Training" value={String(m.training_status).replace(/_/g, ' ')} />
              <Metric label="Evaluation" value={String(m.evaluation_status).replace(/_/g, ' ')} />
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              <DataCard title="Loaded models" subtitle={`Inference ${inf.data?.running ? 'running' : 'not running'} · ${inf.data?.experimental ? 'experimental' : ''}`}>
                <Table
                  columns={[
                    { key: 'name', title: 'Model' }, { key: 'version', title: 'Version' },
                    { key: 'loaded', title: 'State', render: (r) => <StateBadge state={r.loaded ? 'online' : 'not_observed'} label={r.loaded ? 'loaded' : 'not loaded'} /> },
                    { key: 'schema', title: 'Feature schema' }, { key: 'cut', title: 'Confidence cutoff' }, { key: 'temp', title: 'Prob. temperature' },
                  ]}
                  rows={models.map(([name, v]) => ({ id: name, name, version: v.version || '—', loaded: v.loaded, schema: v.feature_schema_version || '—',
                    cut: v.confidence_cutoff ?? '—', temp: v.probability_temperature ?? '—' }))}
                  empty="Inference is disabled or no model is loaded."
                />
                <p className="mt-2 text-[11px] font-medium text-[#335441]/70">Artifacts: {Object.entries(m.models || {}).map(([k, v]) => `${k} ${v.artifact_present ? 'present' : 'absent'}`).join(' · ')}</p>
              </DataCard>
              <DataCard title="Candidate model" subtitle="From PROGRESS.md, not from the running backend">
                <ul className="list-disc space-y-1 pl-4 text-xs font-medium">
                  <li>Candidate <code>phase8d-acoustic-v1</code> is frozen and <strong>not active by default</strong>.</li>
                  <li>98.96 % leakage recall was measured on <strong>synthetic</strong> acceptance episodes. It is not real industrial accuracy.</li>
                  <li>Live activation needs the runtime acceptance checks to pass and your explicit approval.</li>
                </ul>
              </DataCard>
            </div>
          </>
        )}
      </Gate>

      <DataCard title="Latest prediction" subtitle="Source-scoped. Measured-source inference additionally needs an explicit measured model and verified microphone synchronization.">
        <Gate poll={latest} what="prediction" allowEmpty>
          {(r) =>
            !r ? (
              <p className="text-xs font-medium">No inference result. Either inference is disabled, no model is loaded, or the audio and sensor gates have not passed.</p>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                  <Metric label="Prediction" value={ac?.prediction || ac?.status} hint={ac?.reason || undefined} />
                  <Metric label="Confidence" value={ac?.confidence != null ? `${(100 * ac.confidence).toFixed(0)}` : null} unit="%" />
                  <Metric label="Sensor anomaly score" value={fmt(se?.score, 3)} hint={se?.threshold != null ? `threshold ${fmt(se.threshold, 3)}` : se?.reason} />
                  <Metric label="Inference latency" value={fmt(r.processing_ms, 1)} unit="ms" hint={`features ${fmt(r.acoustic_feature_ms, 1)} · model ${fmt(r.acoustic_model_ms, 1)}`} />
                  <Metric label="Fusion" value={String(fusion.data?.state || '—').replace(/_/g, ' ')} />
                </div>
                <Table columns={[{ key: 'c', title: 'Class' }, { key: 'p', title: 'Probability' }]} rows={probs.map(([c, p]) => ({ id: c, c, p: `${(100 * p).toFixed(1)} %` }))} empty="No probabilities" />
                <p className="text-[11px] font-medium text-[#335441]/70">
                  Acoustic model {ac?.model_version || '—'} (features {ac?.feature_schema_version || '—'}) · sensor model {se?.model_version || '—'} · data source {r.data_source}.
                </p>
                {fusion.data?.explanation?.map((line) => <p key={line} className="text-[11px] font-medium">{line}</p>)}
              </div>
            )
          }
        </Gate>
      </DataCard>
    </div>
  );
}
