export function BarChart({ data, color = 'var(--primary)', height = 180, labels, showValues }) {
  const max = Math.max(...data, 1);
  return (
    <div className="chart-bar" style={{ height }}>
      {data.map((v, i) => (
        <div className="chart-bar-col" key={i} title={String(v)}>
          <span style={{ fontSize: 10, color: 'var(--text-3)' }}>{showValues && v > 0 ? v : ''}</span>
          <div className="chart-bar-track">
            <div className="chart-bar-fill" style={{ height: `${Math.max(4, (v / max) * 100)}%`, background: color }} />
          </div>
          {labels && <span className="chart-bar-label">{labels[i]}</span>}
        </div>
      ))}
    </div>
  );
}

export function HBarChart({ rows, color = 'var(--primary)' }) {
  const max = Math.max(...rows.map((r) => Number(r.value) || 0), 1);
  return (
    <div className="chart-hbar">
      {rows.map((r, i) => (
        <div className="chart-hbar-row" key={i}>
          <div className="meta">
            <span className="strong" style={{ fontSize: 12.5 }}>{r.label}</span>
            <span style={{ color: 'var(--text-3)', fontSize: 12.5 }}>{r.display ?? r.value}</span>
          </div>
          <div className="chart-hbar-track">
            <div className="chart-hbar-fill" style={{ width: `${Math.max(2, (Number(r.value) / max) * 100)}%`, background: r.color || color }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DonutChart({ segments, centerValue, centerLabel }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = 72;
  const c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="donut-wrap">
      <svg width="170" height="170" viewBox="0 0 170 170">
        <circle cx="85" cy="85" r={r} stroke="var(--surface-2)" strokeWidth="22" fill="none" />
        {segments.map((seg, i) => {
          const frac = seg.value / total;
          const dash = frac * c;
          const offset = -acc * c;
          acc += frac;
          return (
            <circle key={i} cx="85" cy="85" r={r} stroke={seg.color} strokeWidth="22" fill="none"
              strokeDasharray={`${dash} ${c - dash}`} strokeDashoffset={offset} strokeLinecap="butt"
              transform="rotate(-90 85 85)">
              <title>{`${seg.label}: ${seg.value}`}</title>
            </circle>
          );
        })}
      </svg>
      <div className="donut-center">
        <div>
          <b>{centerValue}</b>
          <span>{centerLabel}</span>
        </div>
      </div>
    </div>
  );
}

export function LineChart({ labels, series, colors = ['var(--primary)'], height = 200, formatVal, yMax }) {
  const all = series.flat();
  const max = yMax || Math.max(...all, 1);
  const pad = 6;
  const w = 100;
  const h = 100;
  const stepX = labels.length > 1 ? w / (labels.length - 1) : w;
  const points = (vals) => vals.map((v, i) => `${(i * stepX).toFixed(1)},${(h - pad - ((v / max) * (h - pad * 2))).toFixed(1)}`).join(' ');
  const area = (vals) => `${points(vals)} ${(w).toFixed(1)},${h} 0,${h}`;
  const xTicks = 5;
  const yTicks = 4;
  const gridYs = Array.from({ length: yTicks + 1 }, (_, i) => (h * i) / yTicks);

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ width: '100%', height, display: 'block' }}>
        {gridYs.map((gy, i) => (
          <g key={i}>
            <line x1="0" y1={gy} x2={w} y2={gy} stroke="var(--border)" strokeWidth="0.4" strokeDasharray="2 2" />
            <text x="0" y={gy - 1.5} fontSize="4" fill="var(--text-3)">{Math.round(max * (1 - i / yTicks))}</text>
          </g>
        ))}
        {series.map((s, i) => (
          <g key={i}>
            <polygon points={area(s)} fill={colors[i]} opacity="0.08" />
            <polyline points={points(s)} fill="none" stroke={colors[i]} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </g>
        ))}
        {series[0].map((_, i) => (
          <g key={`x${i}`}>
            <line x1={i * stepX} y1={h} x2={i * stepX} y2={h + 2.5} stroke="var(--border-strong)" strokeWidth="0.4" />
            {i % xTicks === 0 && <text x={i * stepX} y={h + 6} fontSize="4" fill="var(--text-3)" textAnchor="middle">{labels[i]}</text>}
          </g>
        ))}
      </svg>
      {series.length > 1 && (
        <div className="row" style={{ justifyContent: 'center', marginTop: 10, flexWrap: 'wrap' }}>
          {series.map((_, i) => (
            <span key={i} className="tiny" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--text-2)' }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: colors[i] }} /> {series[i].length > 0 && labels.length > 0 ? `Série ${i + 1}` : ''}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function formatMoneyShort(v) {
  if (v >= 1e6) return (v / 1e6).toFixed(1).replace('.', ',') + 'M';
  if (v >= 1e3) return (v / 1e3).toFixed(0) + 'k';
  return String(v || 0);
}
