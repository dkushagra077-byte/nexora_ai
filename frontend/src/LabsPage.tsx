import { useState, type MouseEvent } from 'react';
import { Check, Play, RotateCcw, StepForward } from 'lucide-react';
import { FeatureHelpButton } from './FeatureHelp';
import { guides } from './guides';
import { recordMasteryProgress } from './services';

type Point = { x: number; y: number };

const initialPoints: Point[] = [
  { x: 1, y: 1.9 },
  { x: 2, y: 2.8 },
  { x: 3, y: 4.1 },
  { x: 4, y: 4.7 },
  { x: 5, y: 6.2 },
];

export default function LabsPage({ token = '', owner = 'guest' }: { token?: string; owner?: string }) {
  const [activeLab, setActiveLab] = useState<'gd' | 'ols' | 'bayes'>('gd');
  const [status, setStatus] = useState('');

  // Lab 1: Gradient Descent on f(x) = 0.4 * x^2 + 0.5 * sin(1.5 * x)
  const [lr, setLr] = useState(0.25);
  const [startX, setStartX] = useState(3.4);
  const [trail, setTrail] = useState<number[]>([3.4]);

  const lossFn = (x: number) => 0.4 * x * x + 0.35 * Math.sin(1.6 * x) + 0.5;
  const gradFn = (x: number) => 0.8 * x + 0.56 * Math.cos(1.6 * x);

  function stepGd(steps = 1) {
    setTrail(current => {
      const next = [...current];
      for (let i = 0; i < steps; i++) {
        const x = next[next.length - 1];
        const xNext = Math.max(-5, Math.min(5, x - lr * gradFn(x)));
        next.push(Number(xNext.toFixed(4)));
      }
      return next.slice(-30);
    });
  }

  function resetGd(nextStart = startX) {
    setStartX(nextStart);
    setTrail([nextStart]);
  }

  const currentX = trail[trail.length - 1];
  const currentLoss = lossFn(currentX);
  const currentGrad = gradFn(currentX);

  // Lab 2: Ordinary Least Squares Linear Regression
  const [points, setPoints] = useState<Point[]>(initialPoints);
  const [showResiduals, setShowResiduals] = useState(true);

  const n = points.length;
  const meanX = n ? points.reduce((s, p) => s + p.x, 0) / n : 0;
  const meanY = n ? points.reduce((s, p) => s + p.y, 0) / n : 0;
  const denom = points.reduce((s, p) => s + (p.x - meanX) ** 2, 0);
  const slope = denom > 1e-6 ? points.reduce((s, p) => s + (p.x - meanX) * (p.y - meanY), 0) / denom : 0;
  const intercept = meanY - slope * meanX;
  const mse = n ? points.reduce((s, p) => s + (p.y - (slope * p.x + intercept)) ** 2, 0) / n : 0;
  const ssTot = points.reduce((s, p) => s + (p.y - meanY) ** 2, 0);
  const r2 = ssTot > 1e-6 ? Math.max(0, 1 - (mse * n) / ssTot) : 1;

  function addPoint(event: MouseEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * 6;
    const py = (1 - (event.clientY - rect.top) / rect.height) * 7;
    setPoints(current => [...current.slice(-24), { x: Number(px.toFixed(2)), y: Number(py.toFixed(2)) }]);
  }

  // Lab 3: Bayesian Updating
  const [prior, setPrior] = useState(10); // %
  const [sensitivity, setSensitivity] = useState(90); // %
  const [falsePositive, setFalsePositive] = useState(8); // %
  const pH = prior / 100;
  const pEH = sensitivity / 100;
  const pENotH = falsePositive / 100;
  const evidence = pH * pEH + (1 - pH) * pENotH;
  const posterior = evidence > 0 ? ((pH * pEH) / evidence) * 100 : 0;

  async function logLab(concept: string) {
    try {
      await recordMasteryProgress(token, owner, concept, 75, 'interactive-lab');
      setStatus(`Logged 75% mastery for "${concept}" in Knowledge Vault.`);
    } catch (error) {
      setStatus((error as Error).message);
    }
  }

  return <section className="panel text-page">
    <div className="feature-heading"><h1>Interactive Labs</h1><FeatureHelpButton guide={guides.labs}/></div>
    <p>Experiment directly with optimization, linear fit, and Bayesian uncertainty before formalizing equations.</p>

    <div className="guide-modes" role="tablist" aria-label="Interactive experiments">
      <button type="button" role="tab" aria-selected={activeLab === 'gd'} aria-pressed={activeLab === 'gd'} className="subtle" onClick={() => setActiveLab('gd')}>Gradient Descent</button>
      <button type="button" role="tab" aria-selected={activeLab === 'ols'} aria-pressed={activeLab === 'ols'} className="subtle" onClick={() => setActiveLab('ols')}>Linear Regression</button>
      <button type="button" role="tab" aria-selected={activeLab === 'bayes'} aria-pressed={activeLab === 'bayes'} className="subtle" onClick={() => setActiveLab('bayes')}>Bayesian Updating</button>
    </div>

    {activeLab === 'gd' && <div className="studio-card" role="tabpanel" aria-label="Gradient Descent Lab">
      <h2>Gradient descent landscape</h2>
      <p>Adjust learning rate and starting parameter to observe smooth convergence vs. overshooting.</p>
      <div className="year-fields">
        <label>Learning rate ({lr.toFixed(2)})<input type="range" min={0.05} max={1.4} step={0.05} value={lr} onChange={e => setLr(Number(e.target.value))}/></label>
        <label>Start parameter ({startX.toFixed(1)})<input type="range" min={-4} max={4} step={0.2} value={startX} onChange={e => resetGd(Number(e.target.value))}/></label>
      </div>
      <svg viewBox="0 0 420 180" className="lab-svg" role="img" aria-label="Loss curve and gradient descent steps">
        <polyline
          fill="none"
          stroke="var(--graph-line)"
          strokeWidth="2"
          points={Array.from({ length: 81 }, (_, i) => {
            const x = -4.2 + i * 0.105;
            const sx = ((x + 4.5) / 9) * 420;
            const sy = 165 - Math.min(145, lossFn(x) * 18);
            return `${sx.toFixed(1)},${sy.toFixed(1)}`;
          }).join(' ')}
        />
        {trail.map((x, idx) => {
          const sx = ((x + 4.5) / 9) * 420;
          const sy = 165 - Math.min(145, lossFn(x) * 18);
          const isLast = idx === trail.length - 1;
          return <circle key={idx} cx={sx} cy={sy} r={isLast ? 6 : 3} fill={isLast ? 'var(--warm-accent)' : 'var(--accent)'} opacity={isLast ? 1 : 0.6}/>;
        })}
      </svg>
      <div className="metrics-grid">
        <div className="metric-tile"><strong>{currentX.toFixed(3)}</strong><span>Parameter x</span></div>
        <div className="metric-tile"><strong>{currentLoss.toFixed(3)}</strong><span>Loss f(x)</span></div>
        <div className="metric-tile"><strong>{currentGrad.toFixed(3)}</strong><span>Slope f'(x)</span></div>
        <div className="metric-tile"><strong>{trail.length - 1}</strong><span>Steps taken</span></div>
      </div>
      <div className="actions" style={{ marginTop: 12 }}>
        <button type="button" className="primary" onClick={() => stepGd(1)}><StepForward size={15}/> Step</button>
        <button type="button" className="subtle" onClick={() => stepGd(5)}><Play size={15}/> Run 5 steps</button>
        <button type="button" className="subtle" onClick={() => resetGd(startX)}><RotateCcw size={15}/> Reset</button>
        <button type="button" className="subtle" onClick={() => logLab('Gradient descent')}><Check size={15}/> Record mastery</button>
      </div>
    </div>}

    {activeLab === 'ols' && <div className="studio-card" role="tabpanel" aria-label="Linear Regression Lab">
      <h2>Linear regression &amp; residuals</h2>
      <p>Click anywhere on the plot to add observations and watch the least-squares line adapt.</p>
      <svg viewBox="0 0 420 200" className="lab-svg" onClick={addPoint} role="img" aria-label="Interactive scatter plot for linear regression">
        <line x1={0} y1={200 - (intercept / 7) * 200} x2={420} y2={200 - ((slope * 6 + intercept) / 7) * 200} stroke="var(--accent)" strokeWidth="2.5"/>
        {points.map((pt, idx) => {
          const sx = (pt.x / 6) * 420;
          const sy = 200 - (pt.y / 7) * 200;
          const predY = 200 - ((slope * pt.x + intercept) / 7) * 200;
          return <g key={idx}>
            {showResiduals && <line x1={sx} y1={sy} x2={sx} y2={predY} stroke="var(--warm-accent)" strokeDasharray="3 3" strokeWidth="1.5"/>}
            <circle cx={sx} cy={sy} r={5} fill="var(--fill)"/>
          </g>;
        })}
      </svg>
      <div className="metrics-grid">
        <div className="metric-tile"><strong>{slope.toFixed(2)}</strong><span>Slope (m)</span></div>
        <div className="metric-tile"><strong>{intercept.toFixed(2)}</strong><span>Intercept (b)</span></div>
        <div className="metric-tile"><strong>{mse.toFixed(3)}</strong><span>Mean squared error</span></div>
        <div className="metric-tile"><strong>{r2.toFixed(3)}</strong><span>R² fit</span></div>
      </div>
      <div className="actions" style={{ marginTop: 12 }}>
        <button type="button" className="subtle" onClick={() => setShowResiduals(v => !v)}>{showResiduals ? 'Hide residuals' : 'Show residuals'}</button>
        <button type="button" className="subtle" onClick={() => setPoints(initialPoints)}><RotateCcw size={15}/> Reset points</button>
        <button type="button" className="subtle" onClick={() => logLab('Linear regression')}><Check size={15}/> Record mastery</button>
      </div>
    </div>}

    {activeLab === 'bayes' && <div className="studio-card" role="tabpanel" aria-label="Bayesian Updating Lab">
      <h2>Bayesian belief updating</h2>
      <p>Adjust base rate (prior), true-positive rate, and false-positive rate to inspect posterior probability.</p>
      <div className="interface-fields">
        <label>Prior P(H): {prior}%<input type="range" min={1} max={90} value={prior} onChange={e => setPrior(Number(e.target.value))}/></label>
        <label>Sensitivity P(E|H): {sensitivity}%<input type="range" min={10} max={99} value={sensitivity} onChange={e => setSensitivity(Number(e.target.value))}/></label>
        <label>False positive P(E|¬H): {falsePositive}%<input type="range" min={1} max={50} value={falsePositive} onChange={e => setFalsePositive(Number(e.target.value))}/></label>
      </div>
      <div className="metrics-grid">
        <div className="metric-tile"><strong>{posterior.toFixed(1)}%</strong><span>Posterior P(H|E)</span></div>
        <div className="metric-tile"><strong>{Math.round(pH * pEH * 1000)}</strong><span>True positives / 1,000</span></div>
        <div className="metric-tile"><strong>{Math.round((1 - pH) * pENotH * 1000)}</strong><span>False positives / 1,000</span></div>
      </div>
      <div className="mastery-bar" style={{ marginTop: 12 }} aria-hidden="true"><span style={{ width: posterior.toFixed(1) + '%' }}/></div>
      <div className="actions" style={{ marginTop: 12 }}>
        <button type="button" className="subtle" onClick={() => logLab('Bayesian updating')}><Check size={15}/> Record mastery</button>
      </div>
    </div>}

    {status && <p className="feedback" role="status">{status}</p>}
  </section>;
}
