import { useState } from 'react';
import { useCloud } from '../context/CloudContext';
import { normalizeBaseUrl, testBackend } from '../lib/cloudConfig';
import { resetDemoData } from '../lib/demoStore';
import {
  IconFlask, IconCloud, IconCheck, IconX, IconArrowLeft, IconArrowRight,
} from './Icons';

const STEPS = ['Choose mode', 'Connection', 'Explore'];

export default function CloudWizard() {
  const { config, wizardOpen, closeWizard, save } = useCloud();

  const [step, setStep] = useState('mode');            // mode | live
  const [target, setTarget] = useState('same');        // same | custom
  const [url, setUrl] = useState('');
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState(null);          // { ok, info | error }

  if (!wizardOpen) return null;

  const locked = !config; // first visit — the wizard must be completed

  const chooseDemo = () => {
    save({ mode: 'demo', label: 'Demo data (this browser)' });
    setStep('mode');
    setResult(null);
  };

  const chooseLive = () => {
    setStep('live');
    setResult(null);
  };

  const runTest = async () => {
    setTesting(true);
    setResult(null);
    try {
      const base = target === 'same' ? '' : normalizeBaseUrl(url);
      const out = await testBackend(base);
      setResult(out);
    } catch (err) {
      setResult({ ok: false, error: err.message });
    } finally {
      setTesting(false);
    }
  };

  const connect = () => {
    if (!result?.ok) return;
    const base = target === 'same' ? '' : normalizeBaseUrl(url);
    save({
      mode: 'live',
      baseUrl: base,
      label: base ? new URL(base).host : 'This deployment',
      db: result.info?.db,
    });
    setStep('mode');
    setResult(null);
  };

  const backToMode = () => { setStep('mode'); setResult(null); };

  const currentLabel =
    config?.mode === 'demo' ? 'Demo mode'
    : config ? `Live · ${config.label}`
    : null;

  return (
    <div className="wizard-backdrop" role="dialog" aria-modal="true" aria-label="Cloud setup">
      <div className="wizard-card">
        <button className="wizard-close" onClick={closeWizard} disabled={locked}
                title={locked ? 'Choose a mode to continue' : 'Close'} aria-label="Close">
          <IconX width={14} height={14} />
        </button>

        <div className="wizard-header">
          <div className="wizard-logo">W</div>
          <div>
            <h1>Amity WorkGraph</h1>
            <p>{locked ? 'Cloud access setup — how do you want to explore?' : 'Cloud connection settings'}</p>
          </div>
        </div>

        <div className="wizard-steps">
          {STEPS.map((s, i) => {
            const reached =
              i === 0 ||
              (i === 1 && (step === 'live' || config?.mode === 'live')) ||
              (i === 2 && !!config);
            return (
              <div key={s} className={`wizard-step ${reached ? 'reached' : ''}`}>
                <span className="wizard-step-dot">{i + 1}</span>
                {s}
              </div>
            );
          })}
        </div>

        {step === 'mode' && (
          <>
            <div className="wizard-options">
              <button className="wizard-option" onClick={chooseDemo} id="wizard-demo">
                <span className="wizard-option-icon"><IconFlask width={20} height={20} /></span>
                <span className="wizard-option-body">
                  <strong>Explore in demo mode</strong>
                  <small>
                    The full app on in-browser sample data. Accounts, job posts and
                    applications are saved only in this browser — nothing is sent anywhere.
                  </small>
                  <span className="wizard-option-tag">No setup · instant access</span>
                </span>
              </button>

              <button className="wizard-option" onClick={chooseLive} id="wizard-live">
                <span className="wizard-option-icon"><IconCloud width={20} height={20} /></span>
                <span className="wizard-option-body">
                  <strong>Connect a live backend</strong>
                  <small>
                    Point the app at a running Amity WorkGraph API — this deployment&apos;s
                    own serverless API, or any URL you host (with Turso for persistence).
                  </small>
                  <span className="wizard-option-tag">Shared data · real accounts</span>
                </span>
              </button>
            </div>

            {currentLabel && (
              <div className="wizard-current">
                Current: <strong>{currentLabel}</strong>
              </div>
            )}
          </>
        )}

        {step === 'live' && (
          <>
            <div className="wizard-radio-row">
              <label className={`wizard-radio ${target === 'same' ? 'selected' : ''}`}>
                <input type="radio" name="wz-target" value="same"
                       checked={target === 'same'}
                       onChange={() => { setTarget('same'); setResult(null); }} />
                <div>
                  <strong>This deployment</strong>
                  <small>Use the serverless API bundled with this Vercel build ({typeof window !== 'undefined' && window.location.host})</small>
                </div>
              </label>
              <label className={`wizard-radio ${target === 'custom' ? 'selected' : ''}`}>
                <input type="radio" name="wz-target" value="custom"
                       checked={target === 'custom'}
                       onChange={() => { setTarget('custom'); setResult(null); }} />
                <div>
                  <strong>Custom API URL</strong>
                  <small>e.g. https://my-amity-api.onrender.com</small>
                </div>
              </label>
            </div>

            {target === 'custom' && (
              <div className="form-group">
                <label htmlFor="wizard-api-url">API base URL</label>
                <input
                  id="wizard-api-url"
                  type="text"
                  placeholder="https://amity-api.example.com"
                  value={url}
                  onChange={(e) => { setUrl(e.target.value); setResult(null); }}
                  autoFocus
                />
                <div className="form-hint">
                  The backend must allow this origin (CORS is open by default in this repo).
                </div>
              </div>
            )}

            <button className="btn-view wizard-test" onClick={runTest} disabled={testing}>
              {testing ? 'Testing connection…' : 'Test connection'}
            </button>

            {result && (
              <div className={`wizard-status ${result.ok ? 'ok' : 'fail'}`}>
                {result.ok ? (
                  <>
                    <IconCheck width={15} height={15} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                    Connected: <strong>{result.info.service}</strong>
                    {' · '}database: <strong>{result.info.db}</strong>
                    {result.info.db === 'in-memory' && (
                      <div className="wizard-status-sub">
                        Tip: this instance has no persistent DB yet. Set
                        TURSO_DATABASE_URL + TURSO_AUTH_TOKEN (free at turso.dev) to keep data
                        across cold starts.
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <IconX width={15} height={15} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                    {result.error}
                  </>
                )}
              </div>
            )}

            <div className="wizard-actions">
              <button className="btn-view" onClick={backToMode}>
                <IconArrowLeft width={15} height={15} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                Back
              </button>
              <button className="btn-primary gold wizard-enter" onClick={connect} disabled={!result?.ok}>
                Enter platform <IconArrowRight width={15} height={15} style={{ verticalAlign: '-2px' }} />
              </button>
            </div>
          </>
        )}

        <div className="wizard-footer">
          You can reopen this setup anytime from the cloud chip in the navbar.
          {' '}
          <button className="wizard-link" onClick={resetDemoData}>Reset demo data</button>
        </div>
      </div>
    </div>
  );
}
