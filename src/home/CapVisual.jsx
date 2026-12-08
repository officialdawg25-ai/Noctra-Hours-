import React from 'react';

// Original, illustrative product demonstrations for each capability, drawn in
// HTML/CSS/SVG. They depict the kind of thing built, not any client's work.

function Web() {
  return (
    <div className="cv cv-web">
      <div className="cv-browser">
        <div className="cv-bar"><i /><i /><i /><span>yourbusiness.co.za</span></div>
        <div className="cv-web-nav"><b /><span /><span /><span /><em /></div>
        <div className="cv-web-hero">
          <div><strong /><strong className="short" /><p /><p className="short" /><em className="cv-cta" /></div>
          <div className="cv-web-media" />
        </div>
        <div className="cv-web-cards"><i /><i /><i /></div>
        <span className="cv-cursor" />
      </div>
      <div className="cv-phone cv-web-phone"><div className="cv-web-nav"><b /><em /></div><strong /><p /><div className="cv-web-media" /><em className="cv-cta" /></div>
    </div>
  );
}

function Commerce() {
  return (
    <div className="cv cv-commerce">
      <div className="cv-browser">
        <div className="cv-bar"><i /><i /><i /><span>shop</span><b className="cv-cart"><s>0</s><s>1</s><s>2</s></b></div>
        <div className="cv-shop">
          {[0, 1, 2, 3, 4, 5].map((n) => <div key={n} className={'cv-product p' + n}><i /><span /><span className="price" /></div>)}
        </div>
      </div>
      <div className="cv-checkout">
        <div className="cv-steps"><span>Cart</span><span>Details</span><span>Pay</span></div>
        <div className="cv-progress"><i /></div>
        <div className="cv-lines"><p /><p /><p className="short" /></div>
        <em className="cv-cta">Place order</em>
      </div>
    </div>
  );
}

function Systems() {
  const nodes = [['Spreadsheets', 12, 18], ['Bookings', 84, 14], ['Invoices', 88, 78], ['Messages', 14, 82], ['Stock', 50, 92]];
  return (
    <div className="cv cv-systems">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {nodes.map(([n, x, y]) => <path key={n} d={`M${x},${y} Q${(x + 50) / 2},${(y + 50) / 2 - 10} 50,50`} />)}
      </svg>
      {nodes.map(([n, x, y], i) => <span key={n} className="cv-node" style={{ left: x + '%', top: y + '%', animationDelay: i * 0.4 + 's' }}>{n}</span>)}
      <div className="cv-hub"><b>Your system</b><small>one source of truth</small></div>
    </div>
  );
}

function Care() {
  return (
    <div className="cv cv-care">
      <div className="cv-panel">
        <div className="cv-care-head"><span className="cv-live" />Monitoring<small>all systems normal</small></div>
        <svg className="cv-chart" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,40 L20,38 L40,41 L60,30 L80,34 L100,28 L120,31 L140,22 L160,26 L180,18 L200,21" />
        </svg>
        <ul>
          <li><span>Software updates</span><b>Up to date</b></li>
          <li><span>Security check</span><b>Passed</b></li>
          <li><span>Backup</span><b>Completed</b></li>
          <li><span>Certificate</span><b>Valid</b></li>
        </ul>
      </div>
    </div>
  );
}

function Apps() {
  return (
    <div className="cv cv-apps">
      <div className="cv-browser">
        <div className="cv-bar"><i /><i /><i /><span>app</span></div>
        <div className="cv-app">
          <aside><b /><span className="on" /><span /><span /><span /></aside>
          <main>
            <div className="cv-app-top"><strong /><em className="cv-role">Admin</em></div>
            <div className="cv-table">{[0, 1, 2, 3, 4].map((n) => <div key={n}><i /><span /><span className="short" /><b className={n % 2 ? 'ok' : 'wait'} /></div>)}</div>
          </main>
          <div className="cv-modal"><strong /><p /><p className="short" /><em className="cv-cta" /></div>
        </div>
      </div>
    </div>
  );
}

function Pwa() {
  return (
    <div className="cv cv-pwa">
      <div className="cv-phone">
        <div className="cv-home">{[0, 1, 2, 3, 4, 5, 6].map((n) => <i key={n} />)}<i className="cv-installed" /></div>
        <div className="cv-sheet"><b className="cv-appicon" /><div><strong>Add to Home screen</strong><small>Install this app</small></div><em className="cv-cta">Install</em></div>
      </div>
    </div>
  );
}

function Native() {
  return (
    <div className="cv cv-native">
      <div className="cv-phone cv-android">
        <div className="cv-status"><span>9:41</span><i /></div>
        <div className="cv-appbar"><strong /><i /></div>
        <div className="cv-feed">{[0, 1, 2].map((n) => <div key={n}><i /><p /><p className="short" /></div>)}</div>
        <div className="cv-fab" />
        <nav className="cv-tabs"><span className="on" /><span /><span /><span /></nav>
        <div className="cv-gesture" />
      </div>
    </div>
  );
}

function Process() {
  const steps = ['Submitted', 'Reviewed', 'Approved', 'Recorded'];
  return (
    <div className="cv cv-process">
      <div className="cv-form">
        <span className="cv-form-title">Request form</span>
        <label><i /><p /></label>
        <label><i /><p className="short" /></label>
        <label><i /><p /></label>
        <div className="cv-check"><b /><p className="short" /></div>
        <em className="cv-cta">Submit</em>
      </div>
      <ol className="cv-flow">
        {steps.map((s, i) => <li key={s} style={{ animationDelay: i * 0.9 + 's' }}><b />{s}</li>)}
      </ol>
      <span className="cv-bell">Team notified</span>
    </div>
  );
}

function Integrate() {
  const tools = [['Website', 14, 20], ['Payments', 86, 20], ['CRM', 14, 80], ['Messaging', 86, 80], ['Accounting', 50, 92]];
  return (
    <div className="cv cv-integrate">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {tools.map(([n, x, y]) => <line key={n} x1={x} y1={y} x2="50" y2="48" />)}
        {tools.map(([n, x, y], i) => (
          <circle key={n + 'd'} r="1.2" className="cv-packet" style={{ '--x': x - 50 + '%', '--y': y - 48 + '%', animationDelay: i * 0.45 + 's' }} cx="50" cy="48" />
        ))}
      </svg>
      {tools.map(([n, x, y]) => <span key={n} className="cv-tool" style={{ left: x + '%', top: y + '%' }}><i />{n}</span>)}
      <div className="cv-api"><b>API</b><small>in sync</small></div>
    </div>
  );
}

const MAP = { web: Web, commerce: Commerce, systems: Systems, care: Care, apps: Apps, pwa: Pwa, native: Native, process: Process, integrate: Integrate };

export default function CapVisual({ kind, large = false }) {
  const V = MAP[kind] || Web;
  return <div className={'cap-visual' + (large ? ' cap-visual-large' : '')} aria-hidden="true"><V /></div>;
}
