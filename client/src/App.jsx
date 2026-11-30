import { useEffect, useMemo, useState } from 'react';
import { api } from './api.js';

const slots = [
  ['morning', 'Morning (fasting)'],
  ['after_breakfast', 'After breakfast'],
  ['after_lunch', 'After lunch'],
  ['after_dinner', 'After dinner']
];
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function Auth({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault(); setError('');
    try {
      const data = await api(`/auth/${mode}`, { method: 'POST', body: JSON.stringify(form) });
      onAuth(data);
    } catch (err) { setError(err.message); }
  }
  return <main className="auth-shell">
    <div className="brand-mark">S</div><h1>Sweety</h1><p className="muted">Your daily glucose companion</p>
    <form className="panel auth-form" onSubmit={submit}>
      <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
      {mode === 'register' && <label>Full name<input required maxLength="100" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>}
      <label>Email<input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
      <label>Password<input required type="password" minLength="8" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></label>
      {error && <div className="error">{error}</div>}
      <button className="primary full">{mode === 'login' ? 'Log in' : 'Sign up'}</button>
      <p className="switch">{mode === 'login' ? "New to Sweety? " : 'Already have an account? '}
        <button type="button" className="link" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}> {mode === 'login' ? 'Create account' : 'Log in'}</button>
      </p>
    </form>
  </main>;
}

function Stat({ title, value, unit }) {
  return <div className="stat"><span>{title}</span><strong>{value ?? '—'}{value !== null && value !== undefined && unit ? <small> {unit}</small> : null}</strong></div>;
}

export default function App() {
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sweety-session')); } catch { return null; }
  });
  const [date, setDate] = useState(today());
  const [report, setReport] = useState(null);
  const [readings, setReadings] = useState([]);
  const [form, setForm] = useState({ id: null, date: today(), slot: 'morning', value: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const token = session?.token;

  function handleAuth(data) {
    localStorage.setItem('sweety-session', JSON.stringify(data));
    setSession(data);
  }
  function logout() {
    localStorage.removeItem('sweety-session');
    setSession(null); setReport(null); setReadings([]);
  }
  async function refresh() {
    if (!token) return;
    try {
      const [r, list] = await Promise.all([
        api(`/reports?date=${date}`, { token }),
        api(`/readings?date=${date}&limit=20`, { token })
      ]);
      setReport(r); setReadings(list.readings);
    } catch (err) { setError(err.message); }
  }
  useEffect(() => { refresh(); }, [token, date]);

  const selectedLabel = useMemo(() => new Date(`${date}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }), [date]);

  async function saveReading(e) {
    e.preventDefault(); setError(''); setNotice('');
    try {
      const body = { date: form.date, slot: form.slot, value: form.value };
      await api(form.id ? `/readings/${form.id}` : '/readings', {
        token, method: form.id ? 'PUT' : 'POST', body: JSON.stringify(body)
      });
      setNotice(form.id ? 'Reading updated.' : 'Reading saved.');
      setForm({ id: null, date, slot: 'morning', value: '' });
      await refresh();
    } catch (err) { setError(err.message); }
  }
  function edit(row) { setForm({ id: row.id, date: row.date, slot: row.slot, value: row.value }); setError(''); }
  async function remove(id) {
    if (!window.confirm('Delete this reading?')) return;
    setError(''); setNotice('');
    try { await api(`/readings/${id}`, { token, method: 'DELETE' }); setNotice('Reading deleted.'); await refresh(); }
    catch (err) { setError(err.message); }
  }

  if (!session?.token) return <Auth onAuth={handleAuth} />;

  return <div className="app-shell">
    <header className="topbar"><div className="brand"><span className="brand-mark small">S</span><span>Sweety</span></div>
      <div className="user-area"><span>Hi, {session.user?.name || 'there'}</span><button className="ghost" onClick={logout}>Log out</button></div>
    </header>
    <main className="content">
      <section className="welcome"><div><p className="eyebrow">YOUR HEALTH, ONE DAY AT A TIME</p><h1>Glucose overview</h1><p className="muted">Keep track of your readings and see your trends.</p></div>
        <label className="date-select">Report date<input type="date" max={today()} value={date} onChange={e => setDate(e.target.value)} /></label>
      </section>
      {error && <div className="alert error">{error}<button onClick={() => setError('')}>×</button></div>}
      {notice && <div className="alert success">{notice}<button onClick={() => setNotice('')}>×</button></div>}
      <section className="stats-grid">
        <div className="panel"><div className="stat-heading">Daily report <span>{selectedLabel}</span></div><div className="stat-row"><Stat title="Highest" value={report?.daily.highest} unit="mg/dl"/><Stat title="Lowest" value={report?.daily.lowest} unit="mg/dl"/></div><div className="stat-row"><Stat title="Average" value={report?.daily.average} unit="mg/dl"/><Stat title="Readings" value={report?.daily.count}/></div></div>
        <div className="panel"><div className="stat-heading">Month to date <span>{report?.monthToDate.start} – {report?.monthToDate.end}</span></div><div className="stat-row"><Stat title="Highest" value={report?.monthToDate.highest} unit="mg/dl"/><Stat title="Lowest" value={report?.monthToDate.lowest} unit="mg/dl"/></div><div className="stat-row"><Stat title="Average" value={report?.monthToDate.average} unit="mg/dl"/><Stat title="Readings" value={report?.monthToDate.count}/></div></div>
        <div className="panel"><div className="stat-heading">Previous month <span>{report?.previousMonth.start} – {report?.previousMonth.end}</span></div><div className="stat-row"><Stat title="Highest" value={report?.previousMonth.highest} unit="mg/dl"/><Stat title="Lowest" value={report?.previousMonth.lowest} unit="mg/dl"/></div><div className="stat-row"><Stat title="Average" value={report?.previousMonth.average} unit="mg/dl"/><Stat title="Readings" value={report?.previousMonth.count}/></div></div>
      </section>
      <section className="main-grid">
        <div className="panel readings-panel"><div className="section-head"><div><h2>Today's readings</h2><p className="muted">{selectedLabel}</p></div><span className="count-pill">{readings.length}/4</span></div>
          {readings.length === 0 ? <div className="empty"><div className="empty-icon">♡</div><h3>No readings yet</h3><p>Add your first reading for this date.</p></div> :
            <div className="reading-list">{readings.map(row => <div className="reading-item" key={row.id}><div className="reading-icon">●</div><div className="reading-info"><strong>{row.slot_label}</strong><span>{row.date}</span></div><div className="reading-value">{row.value}<small>mg/dl</small></div><div className="actions"><button className="link" onClick={() => edit(row)}>Edit</button><button className="link danger-text" onClick={() => remove(row.id)}>Delete</button></div></div>)}</div>}
        </div>
        <form className="panel form-panel" onSubmit={saveReading}><div className="section-head"><div><h2>{form.id ? 'Edit reading' : 'Add a reading'}</h2><p className="muted">Enter your blood glucose value.</p></div></div>
          <label>Date<input type="date" required max={today()} value={form.date} onChange={e => setForm({ ...form, date: e.target.value })}/></label>
          <label>Time slot<select value={form.slot} onChange={e => setForm({ ...form, slot: e.target.value })}>{slots.map(([v, label]) => <option value={v} key={v}>{label}</option>)}</select></label>
          <label>Glucose value <span className="unit-label">mg/dl</span><input type="number" min="40" max="600" step="1" required placeholder="e.g. 120" value={form.value} onChange={e => setForm({ ...form, value: e.target.value })}/></label>
          <p className="helper">Enter a whole number between 40 and 600.</p>
          <button className="primary full">{form.id ? 'Update reading' : 'Save reading'}</button>
          {form.id && <button type="button" className="ghost full cancel" onClick={() => setForm({ id: null, date, slot: 'morning', value: '' })}>Cancel edit</button>}
        </form>
      </section>
      <footer>Record your readings regularly. Sweety is a tracking tool and does not replace medical advice.</footer>
    </main>
  </div>;
}
