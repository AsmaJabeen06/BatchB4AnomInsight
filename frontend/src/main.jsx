
import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar,
  PieChart, Pie, Cell, CartesianGrid, XAxis, YAxis,
  Tooltip, ResponsiveContainer, Legend, RadarChart,
  Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts';

import {
  LayoutDashboard, Activity, FileText, Bell, Brain,
  ShieldAlert, Globe2, ListChecks, FileBarChart, Info,
  Search, Download, ChevronDown, Shield, Wifi, Menu,
  RefreshCw, Filter, CheckCircle2, AlertTriangle, Clock,
  Server, ArrowUpRight, UploadCloud
} from 'lucide-react';

import './style.css';

const API_URL = 'http://127.0.0.1:8000';

const nav = [
  ['Dashboard', LayoutDashboard],
  ['Traffic', Activity],
  ['Logs', FileText],
  ['Alerts', Bell],
  ['Analytics', Brain],
  ['Threats', ShieldAlert],
  ['Geo Intel', Globe2],
  ['Rules', ListChecks],
  ['Reports', FileBarChart],
  ['About', Info]
];

const trend = Array.from({ length: 24 }, (_, i) => ({
  time: `${String(i).padStart(2, '0')}:00`,
  normal: 70 + Math.sin(i * .9) * 19 + Math.random() * 8,
  suspicious: 8 + Math.cos(i * .7) * 5,
  blocked: 4 + Math.sin(i * .5) * 3
}));

const weekly = [
  { day: 'Mon', normal: 42, anomaly: 18, blocked: 12 },
  { day: 'Tue', normal: 56, anomaly: 23, blocked: 17 },
  { day: 'Wed', normal: 48, anomaly: 20, blocked: 15 },
  { day: 'Thu', normal: 68, anomaly: 29, blocked: 21 },
  { day: 'Fri', normal: 61, anomaly: 24, blocked: 18 },
  { day: 'Sat', normal: 52, anomaly: 19, blocked: 14 },
  { day: 'Sun', normal: 72, anomaly: 31, blocked: 22 }
];

const protocols = [
  { name: 'TCP', value: 48 },
  { name: 'UDP', value: 27 },
  { name: 'HTTP', value: 13 },
  { name: 'DNS', value: 8 },
  { name: 'Other', value: 4 }
];

const attacks = [
  ['Port Scan', 'Nmap', 1124, '17.2%'],
  ['DDoS Flood', 'hping3', 1342, '20.5%'],
  ['Brute Force', 'Hydra', 1487, '22.7%'],
  ['SQL Injection', 'SQLMap', 712, '10.9%'],
  ['XSS', 'w3af', 538, '8.2%'],
  ['Data Exfil', 'Netcat', 421, '6.4%'],
  ['C2 Beacon', 'Cobalt Strike', 389, '6.0%'],
  ['ARP Spoofing', 'arpspoof', 525, '8.0%']
];

const rules = [
  ['ET SCAN Nmap Scripting Engine', 'Suricata', 'Critical', 'Port Scan', 98],
  ['ET DOS Possible UDP Flood', 'Suricata', 'High', 'DDoS', 94],
  ['SSH Brute Force Attempt', 'Zeek', 'High', 'Brute Force', 91],
  ['SQL Injection Pattern', 'ML Model', 'Critical', 'SQL Injection', 89],
  ['DNS Unusual Beaconing', 'Zeek', 'Medium', 'C2 Beacon', 86],
  ['Large Outbound Transfer', 'ML Model', 'High', 'Data Exfil', 82],
  ['ARP Duplicate Address', 'Suricata', 'Medium', 'ARP Spoofing', 79],
  ['HTTP Suspicious User Agent', 'Zeek', 'Low', 'Recon', 71]
];

const initialLogs = Array.from({ length: 32 }, (_, i) => ({
  id: `EVT-${String(4100 + i)}`,
  time: `10:${String(10 + i % 49).padStart(2, '0')}:${String((i * 13) % 60).padStart(2, '0')}`,
  src: `192.168.${i % 4}.${20 + i}`,
  dst: `10.0.${i % 8}.${5 + i}`,
  proto: ['TCP', 'UDP', 'HTTP', 'DNS'][i % 4],
  event: ['Port Scan', 'Normal Traffic', 'C2 Beacon', 'Brute Force', 'DNS Query'][i % 5],
  severity: ['Critical', 'Low', 'High', 'Medium'][i % 4],
  source: ['Zeek', 'Suricata', 'ML'][i % 3]
}));

const alerts = initialLogs.slice(0, 12).map((x, i) => ({
  ...x,
  status: i % 3 === 0 ? 'Investigating' : 'Open'
}));

const geo = [
  ['RU', 'Russia', 42],
  ['CN', 'China', 36],
  ['US', 'United States', 29],
  ['BR', 'Brazil', 21],
  ['IN', 'India', 18],
  ['DE', 'Germany', 14],
  ['NL', 'Netherlands', 11],
  ['UA', 'Ukraine', 9]
];

const C = ['#08d6b2', '#3288ff', '#a66bff', '#f5b942', '#ff5c7a'];

function Metric({ label, value, sub, icon: Icon, color = 'teal' }) {
  return (
    <div className="metric">
      <div className={`metric-icon ${color}`}>
        <Icon size={17} />
      </div>
      <div>
        <div className="metric-label">{label}</div>
        <div className="metric-value">{value}</div>
        {sub && <div className="metric-sub">{sub}</div>}
      </div>
    </div>
  );
}

function Panel({ title, children, extra }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h3>{title}</h3>
        {extra}
      </div>
      {children}
    </section>
  );
}

function Table({ headers, rows }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>{headers.map(h => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length ? rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => <td key={j}>{v}</td>)}
            </tr>
          )) : (
            <tr>
              <td colSpan={headers.length}>No records available</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function Tag({ children }) {
  return <span className={`tag ${String(children).toLowerCase()}`}>{children}</span>;
}

function App() {
  const [page, setPage] = useState('Dashboard');
  const [query, setQuery] = useState('');
  const [severity, setSeverity] = useState('All');
  const [mobile, setMobile] = useState(false);
  const [toast, setToast] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [backendOnline, setBackendOnline] = useState(true);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(''), 3000);
  };

  // Check backend connection
  const checkBackend = async () => {
    try {
      const response = await fetch(`${API_URL}/api/health`);
      if (!response.ok) throw new Error('Backend unavailable');
      setBackendOnline(true);
      return true;
    } catch {
      setBackendOnline(false);
      return false;
    }
  };

  // Upload CSV and run machine-learning analysis
  const analyzeFile = async () => {
    if (!selectedFile) {
      showToast('Please select a CSV file first');
      return;
    }

    if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
      showToast('Please select a CSV file');
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/logs/analyze`, {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === 'string'
            ? data.detail
            : 'Unable to analyze the uploaded file'
        );
      }

      setAnalysis(data);
      setBackendOnline(true);
      setQuery('');
      setSeverity('All');

      showToast('ML analysis completed successfully');
    } catch (error) {
      setBackendOnline(false);
      showToast(error.message || 'Backend connection failed');
    } finally {
      setLoading(false);
    }
  };

  const eventRows = useMemo(() => {
    if (!analysis?.results) return initialLogs;

    return analysis.results.map(r => ({
      id: r.event_id,
      time: r.timestamp,
      src: r.src_ip,
      dst: r.dst_ip,
      proto: r.protocol,
      event: r.detection,
      severity: r.risk,
      source: 'Isolation Forest',
      score: r.anomaly_score,
      cluster: r.cluster
    }));
  }, [analysis]);

  const displayedAlerts = useMemo(() => {
    if (!analysis?.results) return alerts;

    return eventRows
      .filter(x => x.event === 'Suspicious')
      .map(x => ({ ...x, status: 'Open' }));
  }, [analysis, eventRows]);

  const filtered = useMemo(() => {
    return eventRows.filter(x =>
      (`${x.id} ${x.src} ${x.dst} ${x.event} ${x.proto}`)
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (severity === 'All' || x.severity === severity)
    );
  }, [eventRows, query, severity]);

  const alertFiltered = useMemo(() => {
    return displayedAlerts.filter(x =>
      (`${x.id} ${x.src} ${x.dst} ${x.event} ${x.proto}`)
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (severity === 'All' || x.severity === severity)
    );
  }, [displayedAlerts, query, severity]);

  const totalEvents = analysis ? analysis.total_events : null;
  const totalAnomalies = analysis ? analysis.anomalies_detected : null;
  const normalEvents = analysis ? analysis.normal_events : null;

  const downloadReport = () => {
    if (!analysis) {
      showToast('Upload and analyze a CSV before exporting results');
      return;
    }

    const rows = [
      ['Event ID', 'Timestamp', 'Source IP', 'Destination IP', 'Protocol', 'Detection', 'Risk', 'Anomaly Score', 'Cluster'],
      ...analysis.results.map(r => [
        r.event_id,
        r.timestamp,
        r.src_ip,
        r.dst_ip,
        r.protocol,
        r.detection,
        r.risk,
        r.anomaly_score,
        r.cluster
      ])
    ];

    const content = rows
      .map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(','))
      .join('\n');

    const url = URL.createObjectURL(
      new Blob([content], { type: 'text/csv;charset=utf-8;' })
    );

    const a = document.createElement('a');
    a.href = url;
    a.download = 'anominsight-analysis-report.csv';
    a.click();

    URL.revokeObjectURL(url);
    showToast('Analysis report exported');
  };

  const header = (title, desc) => (
    <div className="page-title">
      <div>
        <div className="eyebrow">SECURITY OPERATIONS CENTER</div>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      <div className="head-actions">
        <span className="live">
          <i />
          {backendOnline ? 'System Online' : 'Backend Offline'}
        </span>
        <button className="outline" onClick={checkBackend}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>
    </div>
  );

  const chartTip = {
    contentStyle: {
      background: '#101d30',
      border: '1px solid #243650',
      borderRadius: 8,
      color: '#e6f0ff'
    },
    labelStyle: { color: '#9fb2ca' }
  };

  // DASHBOARD
  const dashboard = () => (
    <>
      {header(
        'Security Dashboard',
        'Network security overview and uploaded log analysis.'
      )}

      {!analysis && (
        <Panel title="Get Started">
          <p className="muted-note">
            Upload a network CSV file from the Logs page to run Isolation
            Forest anomaly detection and K-Means clustering. Dashboard
            metrics will update using your uploaded dataset.
          </p>
          <button className="primary" onClick={() => setPage('Logs')}>
            <UploadCloud size={15} /> Upload Network Logs
          </button>
        </Panel>
      )}

      {analysis && (
        <Panel title="Current Analysis">
          <p className="muted-note">
            File: {analysis.filename} · Analysis status: {analysis.ml_status}
            · Detection algorithm: {analysis.anomaly_detection}
          </p>
        </Panel>
      )}

      <div className="metrics">
        <Metric
          label="Total Events"
          value={totalEvents !== null ? totalEvents.toLocaleString() : '—'}
          sub={analysis ? 'Uploaded dataset' : 'Awaiting CSV upload'}
          icon={Activity}
        />
        <Metric
          label="Active Alerts"
          value={totalAnomalies !== null ? totalAnomalies : '—'}
          sub="Detected anomalies"
          icon={Bell}
          color="purple"
        />
        <Metric
          label="Threats Detected"
          value={totalAnomalies !== null ? totalAnomalies : '—'}
          sub="ML flagged events"
          icon={ShieldAlert}
          color="orange"
        />
        <Metric
          label="Threats Blocked"
          value="—"
          sub="Blocking not integrated"
          icon={Shield}
          color="red"
        />
        <Metric
          label="Detection Accuracy"
          value="Not evaluated"
          sub="Requires labelled test data"
          icon={Brain}
        />
        <Metric
          label="Normal Events"
          value={normalEvents !== null ? normalEvents : '—'}
          sub="Classified as normal"
          icon={Wifi}
          color="blue"
        />
      </div>

      {analysis && (
        <div className="grid-main">
          <Panel title="Detection Distribution">
            <div className="chart donut">
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Normal', value: analysis.normal_events },
                      { name: 'Suspicious', value: analysis.anomalies_detected }
                    ]}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={62}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    <Cell fill="#08d6b2" />
                    <Cell fill="#ff5c7a" />
                  </Pie>
                  <Tooltip {...chartTip} />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    wrapperStyle={{ fontSize: 11, color: '#9fb2ca' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel title="K-Means Cluster Distribution">
            <div className="chart">
              <ResponsiveContainer>
                <BarChart
                  data={Object.entries(
                    analysis.results.reduce((acc, r) => {
                      const key = `Cluster ${r.cluster}`;
                      acc[key] = (acc[key] || 0) + 1;
                      return acc;
                    }, {})
                  ).map(([name, count]) => ({ name, count }))}
                >
                  <CartesianGrid stroke="#1c2a40" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#9fb2ca', fontSize: 10 }} />
                  <YAxis tick={{ fill: '#71849f', fontSize: 10 }} />
                  <Tooltip {...chartTip} />
                  <Bar dataKey="count" fill="#a66bff" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>
      )}

      {!analysis && (
        <div className="grid-main">
          <Panel title="Live Network Traffic (24h)">
            <div className="chart">
              <ResponsiveContainer>
                <AreaChart data={trend}>
                  <defs>
                    <linearGradient id="normal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#08d6b2" stopOpacity={.3} />
                      <stop offset="100%" stopColor="#08d6b2" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1c2a40" vertical={false} />
                  <XAxis dataKey="time" tick={{ fill: '#71849f', fontSize: 10 }} interval={3} />
                  <YAxis tick={{ fill: '#71849f', fontSize: 10 }} />
                  <Tooltip {...chartTip} />
                  <Area type="monotone" dataKey="normal" stroke="#08d6b2" fill="url(#normal)" strokeWidth={2} />
                  <Line type="monotone" dataKey="suspicious" stroke="#ff5c7a" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="blocked" stroke="#3288ff" strokeWidth={1.5} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="muted-note">Demonstration chart — not connected to live traffic.</p>
          </Panel>

          <Panel title="Protocol Distribution">
            <div className="chart donut">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={protocols} dataKey="value" nameKey="name" innerRadius={62} outerRadius={88} paddingAngle={3}>
                    {protocols.map((x, i) => <Cell key={i} fill={C[i]} />)}
                  </Pie>
                  <Tooltip {...chartTip} />
                  <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{ fontSize: 11, color: '#9fb2ca' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <p className="muted-note">Representative sample distribution.</p>
          </Panel>
        </div>
      )}

      <div className="grid-main">
        <Panel title="Recent Alerts" extra={
          <button className="text-btn" onClick={() => setPage('Alerts')}>
            View all <ArrowUpRight size={13} />
          </button>
        }>
          <div className="alert-list">
            {displayedAlerts.slice(0, 5).map((a, i) => (
              <div className="alert-row" key={i}>
                <span className={`severity-dot ${String(a.severity).toLowerCase()}`} />
                <div className="alert-info">
                  <b>{a.event}</b>
                  <small>{a.src} → {a.dst} · {a.time}</small>
                </div>
                <Tag>{a.severity}</Tag>
              </div>
            ))}
            {displayedAlerts.length === 0 && (
              <p className="muted-note">No suspicious events detected in this dataset.</p>
            )}
          </div>
        </Panel>

        <Panel title="Analysis Status">
          <p className="muted-note">
            {analysis
              ? `Analysis completed for ${analysis.total_events} uploaded events.`
              : 'No uploaded dataset has been analyzed yet.'}
          </p>
          {analysis && (
            <>
              <p className="muted-note">Anomaly detection: {analysis.anomaly_detection}</p>
              <p className="muted-note">Clustering: {analysis.clustering}</p>
              <p className="muted-note">Classification: {analysis.classification.status}</p>
            </>
          )}
        </Panel>
      </div>
    </>
  );

  // TRAFFIC
  const traffic = () => (
    <>
      {header('Traffic Monitoring', 'Monitor network traffic and uploaded event activity.')}

      <div className="metrics compact">
        <Metric label="Total Events" value={totalEvents ?? '—'} icon={Activity} />
        <Metric label="Normal Events" value={normalEvents ?? '—'} icon={ArrowUpRight} color="blue" />
        <Metric label="Unique Sources" value={analysis ? new Set(analysis.results.map(r => r.src_ip)).size : '—'} icon={Globe2} color="purple" />
        <Metric label="Anomalous Flows" value={totalAnomalies ?? '—'} icon={AlertTriangle} color="orange" />
      </div>

      {analysis ? (
        <Panel title="Uploaded Event Records">
          <Table
            headers={['Event ID', 'Source IP', 'Destination IP', 'Protocol', 'Detection', 'Cluster']}
            rows={analysis.results.map(r => [
              r.event_id, r.src_ip, r.dst_ip, r.protocol,
              <Tag>{r.detection}</Tag>, r.cluster
            ])}
          />
        </Panel>
      ) : (
        <Panel title="Traffic Sample">
          <div className="chart tall">
            <ResponsiveContainer>
              <BarChart data={weekly}>
                <CartesianGrid stroke="#1c2a40" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: '#9fb2ca' }} />
                <YAxis tick={{ fill: '#71849f' }} />
                <Tooltip {...chartTip} />
                <Legend />
                <Bar dataKey="normal" name="Normal" fill="#08cdb0" />
                <Bar dataKey="anomaly" name="Anomaly" fill="#3288ff" />
                <Bar dataKey="blocked" name="Blocked" fill="#a66bff" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="muted-note">Representative sample chart. Upload CSV to display analyzed records.</p>
        </Panel>
      )}
    </>
  );

  // LOG EXPLORER
  const logs = () => (
    <>
      {header('Log Explorer', 'Upload, analyze and inspect network security events.')}

      <Panel title="Upload Network Logs">
        <div className="toolbar">
          <input
            type="file"
            accept=".csv"
            onChange={e => setSelectedFile(e.target.files?.[0] || null)}
          />

          <button className="primary" onClick={analyzeFile} disabled={loading}>
            <UploadCloud size={15} />
            {loading ? 'Analyzing...' : 'Analyze Logs'}
          </button>
        </div>

        {selectedFile && (
          <p className="muted-note">Selected file: {selectedFile.name}</p>
        )}

        {analysis && (
          <div className="muted-note">
            <p>Analysis completed successfully.</p>
            <p>File: {analysis.filename}</p>
            <p>Total events: {analysis.total_events}</p>
            <p>Detected anomalies: {analysis.anomalies_detected}</p>
            <p>Normal events: {analysis.normal_events}</p>
            <p>Algorithm: {analysis.anomaly_detection}</p>
            <p>Clustering: {analysis.clustering}</p>
          </div>
        )}
      </Panel>

      <Panel title="Network Log Entries" extra={
        <span className="count">{filtered.length} records</span>
      }>
        <div className="toolbar">
          <div className="search">
            <Search size={15} />
            <input
              placeholder="Search IP, event, protocol..."
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>

          <select value={severity} onChange={e => setSeverity(e.target.value)}>
            <option>All</option>
            {['Critical', 'High', 'Medium', 'Low'].map(x => <option key={x}>{x}</option>)}
          </select>

          <button className="outline" onClick={() => {
            setQuery('');
            setSeverity('All');
          }}>
            <Filter size={14} /> Clear
          </button>
        </div>

        <Table
          headers={['Event ID', 'Timestamp', 'Source IP', 'Destination IP', 'Protocol', 'Event Type', 'Severity', 'Source']}
          rows={filtered.map(x => [
            x.id,
            x.time,
            x.src,
            x.dst,
            x.proto,
            x.event,
            <Tag>{x.severity}</Tag>,
            x.source
          ])}
        />

        {analysis && (
          <p className="muted-note">
            Anomaly scores and cluster values are available in the analysis response.
          </p>
        )}
      </Panel>
    </>
  );

  // ALERTS
  const alertPage = () => (
    <>
      {header('Alert Management', 'Review and investigate detected security anomalies.')}

      <div className="metrics compact">
        <Metric label="Detected Alerts" value={analysis ? totalAnomalies : '—'} icon={Bell} color="orange" />
        <Metric label="High Risk" value={analysis ? analysis.results.filter(r => r.risk === 'High').length : '—'} icon={AlertTriangle} color="red" />
        <Metric label="Medium Risk" value={analysis ? analysis.results.filter(r => r.risk === 'Medium').length : '—'} icon={Clock} color="purple" />
        <Metric label="Normal Events" value={normalEvents ?? '—'} icon={CheckCircle2} />
      </div>

      <Panel title="Detected Alert Queue" extra={
        <span className="count">{alertFiltered.length} alerts</span>
      }>
        <div className="toolbar">
          <div className="search">
            <Search size={15} />
            <input
              placeholder="Search alerts..."
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>

          <select value={severity} onChange={e => setSeverity(e.target.value)}>
            <option>All</option>
            {['Critical', 'High', 'Medium', 'Low'].map(x => <option key={x}>{x}</option>)}
          </select>
        </div>

        <div className="alert-list large">
          {alertFiltered.map((a, i) => (
            <div className="alert-row" key={i}>
              <span className={`severity-bar ${String(a.severity).toLowerCase()}`} />
              <div className="alert-info">
                <b>{a.event}</b>
                <small>{a.src} → {a.dst} · {a.proto} · {a.time}</small>
                {a.score !== undefined && (
                  <small>Anomaly score: {a.score} · Cluster: {a.cluster}</small>
                )}
              </div>
              <Tag>{a.severity}</Tag>
              <Tag>{a.status}</Tag>
            </div>
          ))}

          {alertFiltered.length === 0 && (
            <p className="muted-note">No matching alerts found.</p>
          )}
        </div>
      </Panel>
    </>
  );

  // ANALYTICS
  const analytics = () => (
    <>
      {header('ML Analytics', 'Machine-learning analysis and anomaly detection results.')}

      <div className="model-cards">
        {[
          ['Isolation Forest', analysis ? 'Completed' : 'Not run', '#08d6b2'],
          ['Random Forest', analysis?.classification?.status === 'trained' ? 'Trained' : 'Not run', '#3288ff'],
          ['K-Means', analysis ? 'Completed' : 'Not run', '#a66bff']
        ].map(x => (
          <div className="model-card" key={x[0]}>
            <span>{x[0]}</span>
            <strong style={{ color: x[2], fontSize: 19 }}>{x[1]}</strong>
            <small>Execution status</small>
          </div>
        ))}
      </div>

      {analysis ? (
        <>
          <div className="grid-main">
            <Panel title="Normal vs Suspicious Events">
              <div className="chart">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Normal', value: analysis.normal_events },
                        { name: 'Suspicious', value: analysis.anomalies_detected }
                      ]}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={55}
                      outerRadius={85}
                    >
                      <Cell fill="#08d6b2" />
                      <Cell fill="#ff5c7a" />
                    </Pie>
                    <Tooltip {...chartTip} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Panel>

            <Panel title="K-Means Clustering">
              <div className="chart">
                <ResponsiveContainer>
                  <BarChart
                    data={Object.entries(
                      analysis.results.reduce((acc, r) => {
                        const key = `Cluster ${r.cluster}`;
                        acc[key] = (acc[key] || 0) + 1;
                        return acc;
                      }, {})
                    ).map(([name, count]) => ({ name, count }))}
                  >
                    <CartesianGrid stroke="#1c2a40" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: '#9fb2ca' }} />
                    <YAxis tick={{ fill: '#71849f' }} />
                    <Tooltip {...chartTip} />
                    <Bar dataKey="count" fill="#a66bff" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </div>

          <Panel title="Analyzed Network Features">
            <div className="muted-note">
              {analysis.features_used.map(feature => (
                <span key={feature} style={{ display: 'inline-block', margin: 6 }}>
                  <Tag>{feature}</Tag>
                </span>
              ))}
            </div>
          </Panel>

          <Panel title="Event-Level ML Results">
            <Table
              headers={['Event ID', 'Detection', 'Anomaly Score', 'Cluster', 'Risk']}
              rows={analysis.results.map(r => [
                r.event_id,
                <Tag>{r.detection}</Tag>,
                r.anomaly_score,
                r.cluster,
                <Tag>{r.risk}</Tag>
              ])}
            />
          </Panel>

          <Panel title="Random Forest Classification">
            <p className="muted-note">
              Status: {analysis.classification.status}
            </p>
            <p className="muted-note">
              {analysis.classification.reason || analysis.classification.note}
            </p>
          </Panel>
        </>
      ) : (
        <Panel title="Waiting for ML Analysis">
          <p className="muted-note">
            Upload a CSV file in Log Explorer to run Isolation Forest and K-Means.
            Random Forest requires a labelled dataset.
          </p>
          <button className="primary" onClick={() => setPage('Logs')}>
            <UploadCloud size={15} /> Go to Log Explorer
          </button>
        </Panel>
      )}
    </>
  );

  // THREATS
  const threats = () => (
    <>
      {header('Threat Intelligence', 'Review suspicious activity detected by the anomaly detection model.')}

      {analysis ? (
        <Panel title="Detected Suspicious Events">
          <Table
            headers={['Event ID', 'Source IP', 'Destination IP', 'Protocol', 'Risk', 'Score']}
            rows={analysis.results.filter(r => r.anomaly).map(r => [
              r.event_id, r.src_ip, r.dst_ip, r.protocol,
              <Tag>{r.risk}</Tag>, r.anomaly_score
            ])}
          />
        </Panel>
      ) : (
        <>
          <div className="threat-grid">
            {attacks.map((a, i) => (
              <div className="threat-card" key={a[0]}>
                <div className="threat-top">
                  <span>{a[0]}</span>
                  <Tag>{i % 3 === 0 ? 'High' : i % 3 === 1 ? 'Medium' : 'Critical'}</Tag>
                </div>
                <strong>{a[2]}</strong>
                <small>Sample events</small>
              </div>
            ))}
          </div>
          <p className="muted-note">Representative sample threat categories, not live detections.</p>
        </>
      )}
    </>
  );

  // GEO INTELLIGENCE
  const geoPage = () => (
    <>
      {header('Geo Intelligence', 'Geographic distribution of suspicious activity.')}

      <Panel title="GeoIP Enrichment Status">
        <p className="muted-note">
          GeoIP enrichment is not connected yet. Source IP addresses are available
          in the uploaded analysis, but country locations require a configured
          GeoIP database or enrichment service.
        </p>
      </Panel>

      <Panel title="Sample Country Distribution">
        <div className="country-list">
          {geo.map(x => (
            <div className="country" key={x[0]}>
              <span className="flag">{x[0]}</span>
              <span>{x[1]}</span>
              <div className="country-bar">
                <i style={{ width: `${x[2] / 42 * 100}%` }} />
              </div>
              <b>{x[2]}</b>
            </div>
          ))}
        </div>
        <p className="muted-note">Representative sample values only.</p>
      </Panel>
    </>
  );

  // RULES
  const rulesPage = () => (
    <>
      {header('Rules Management', 'Review detection rules from security data sources.')}

      <Panel title="Detection Rule Library">
        <div className="toolbar">
          <div className="search">
            <Search size={15} />
            <input
              placeholder="Search rules..."
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>
          <button className="outline" onClick={() => setQuery('')}>
            <Filter size={14} /> Clear
          </button>
        </div>

        <Table
          headers={['Rule Name', 'Source', 'Severity', 'Category', 'Confidence', 'Status']}
          rows={rules
            .filter(r => r.join(' ').toLowerCase().includes(query.toLowerCase()))
            .map(r => [
              r[0], r[1], <Tag>{r[2]}</Tag>, r[3],
              `${r[4]}%`,
              <span className="enabled"><i /> Demo Rule</span>
            ])}
        />
        <p className="muted-note">These are illustrative rules. Rule execution and blocking are not integrated.</p>
      </Panel>
    </>
  );

  // REPORTS
  const reports = () => (
    <>
      {header('Reports', 'Export analysis results and review security summaries.')}

      <div className="report-banner">
        <div>
          <span className="eyebrow">ANALYSIS REPORT</span>
          <h2>AnomInsight Summary</h2>
          <p>{analysis ? analysis.filename : 'No uploaded dataset analyzed'}</p>
        </div>
        <button className="primary" onClick={downloadReport} disabled={!analysis}>
          <Download size={15} /> Export Report (CSV)
        </button>
      </div>

      <div className="metrics">
        <Metric label="Total Events" value={totalEvents ?? '—'} icon={Activity} />
        <Metric label="Detected Anomalies" value={totalAnomalies ?? '—'} icon={Bell} color="purple" />
        <Metric label="Normal Events" value={normalEvents ?? '—'} icon={ShieldAlert} color="orange" />
        <Metric label="Threats Blocked" value="—" icon={Shield} color="red" />
      </div>

      {analysis ? (
        <Panel title="Exportable Event Analysis">
          <Table
            headers={['Event ID', 'Source IP', 'Destination IP', 'Detection', 'Risk']}
            rows={analysis.results.map(r => [
              r.event_id, r.src_ip, r.dst_ip,
              <Tag>{r.detection}</Tag>,
              <Tag>{r.risk}</Tag>
            ])}
          />
        </Panel>
      ) : (
        <Panel title="No Report Available">
          <p className="muted-note">
            Upload and analyze a CSV file to generate a report.
          </p>
          <button className="primary" onClick={() => setPage('Logs')}>
            Upload Logs
          </button>
        </Panel>
      )}
    </>
  );

  // ABOUT
  const about = () => (
    <>
      {header('About AnomInsight', 'AI-based network traffic anomaly detection using Security Onion logs.')}

      <div className="about-hero">
        <div className="shield-logo"><Shield size={38} /></div>
        <h2>AnomInsight</h2>
        <p>AI-Based Network Traffic Anomaly Detection</p>
        <div className="chips">
          <span>Security Onion</span>
          <span>Zeek</span>
          <span>Suricata</span>
          <span>Machine Learning</span>
          <span>React Dashboard</span>
        </div>
      </div>

      <div className="grid-main">
        <Panel title="Project Team">
          <div className="team-list">
            {[
              ['AJ', 'Asma Jabeen', '23R11A6253'],
              ['ST', 'P. Sai Teja', '23R11A6283'],
              ['PN', 'V. Pandu Naik', '23R11A6294'],
              ['LG', 'Dr. G. Lokeshwari', 'Project Guide']
            ].map(x => (
              <div className="team" key={x[0]}>
                <span>{x[0]}</span>
                <div>
                  <b>{x[1]}</b>
                  <small>{x[2]}</small>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Technology Stack">
          <div className="stack-list">
            {[
              ['Log Collection', 'Security Onion, Zeek, Suricata'],
              ['Backend & ML', 'Python, Scikit-learn, Pandas'],
              ['Search & Storage', 'Elasticsearch'],
              ['Frontend', 'React.js, Recharts'],
              ['Visualization', 'Interactive security dashboards']
            ].map(x => (
              <div key={x[0]}>
                <b>{x[0]}</b>
                <span>{x[1]}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel title="System Modules">
        <p className="muted-note">
          Log collection · Data preprocessing · Feature extraction ·
          ML-based anomaly detection · Alert management · Geo intelligence ·
          Reporting and visualization.
        </p>
      </Panel>
    </>
  );

  const pages = {
    Dashboard: dashboard,
    Traffic: traffic,
    Logs: logs,
    Alerts: alertPage,
    Analytics: analytics,
    Threats: threats,
    'Geo Intel': geoPage,
    Rules: rulesPage,
    Reports: reports,
    About: about
  };

  return (
    <div className="app">
      <aside className={`sidebar ${mobile ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><Shield size={19} /></div>
          <div>
            <b>Anom<span>Insight</span></b>
            <small>SECURITY INTELLIGENCE</small>
          </div>
          <button className="mobile-close" onClick={() => setMobile(false)}>×</button>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav>
          {nav.map(([name, Icon]) => (
            <button
              key={name}
              className={page === name ? 'active' : ''}
              onClick={() => {
                setPage(name);
                setMobile(false);
                setQuery('');
                setSeverity('All');
              }}
            >
              <Icon size={17} />
              <span>{name}</span>
              {name === 'Alerts' && displayedAlerts.length > 0 && (
                <em>{displayedAlerts.length}</em>
              )}
            </button>
          ))}
        </nav>

        <div className="side-bottom">
          <div className="sensor">
            <i /> {backendOnline ? 'Sensor Online' : 'Backend Offline'}
          </div>
          <small>ANOMINSIGHT v1.0.0</small>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="menu-btn" onClick={() => setMobile(!mobile)}>
            <Menu />
          </button>

          <div className="crumb">
            Workspace <span>/</span> {page}
          </div>

          <div className="top-right">
            <span className="live">
              <i /> {backendOnline ? 'System Online' : 'Backend Offline'}
            </span>
            <span className="user-avatar">AJ</span>
            <div className="user-name">
              Security Admin
              <small>Administrator</small>
            </div>
            <ChevronDown size={14} />
          </div>
        </header>

        <div className="content">
          {pages[page]()}
        </div>

        <footer>
          © 2026 AnomInsight · AI-Based Network Security Monitoring
          <span>
            {analysis
              ? 'Displaying uploaded CSV analysis results'
              : 'Upload a CSV to begin ML analysis'}
          </span>
        </footer>
      </main>

      {toast && (
        <div className="toast">
          <CheckCircle2 size={17} />
          {toast}
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
