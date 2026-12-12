import { useMemo, useState } from 'react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import Card from '../components/Card';
import { useData } from '../context/DataContext';
import { useTheme, isLightThemeMode } from '../context/ThemeContext';

const priorityColors = { High: '#dc2626', Medium: '#d97706', Low: '#16a34a' };

function lastNDays(n) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (n - 1 - i));
    return d;
  });
}

function localISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getTimestampMs(val) {
  if (!val) return 0;
  if (typeof val?.toMillis === 'function') return val.toMillis();
  if (typeof val?.toDate === 'function') return val.toDate().getTime();
  const ms = new Date(val).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

export default function Analytics() {
  const { tasks, notes } = useData();
  const { theme } = useTheme();

  const isDark = !isLightThemeMode(theme);
  const gridColor = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(28, 25, 23, 0.08)';
  const tickColor = isDark ? '#94a3b8' : '#64748b';

  const weekly = useMemo(() => {
    const days = lastNDays(7);
    return days.map((d) => {
      const iso = localISO(d);
      const completedThatDay = tasks.filter((t) => t.status === 'Completed' && t.dueDate === iso).length;
      return { day: d.toLocaleDateString(undefined, { weekday: 'short' }), completed: completedThatDay };
    });
  }, [tasks]);

  const byPriority = useMemo(() => {
    const groups = { High: 0, Medium: 0, Low: 0 };
    tasks.forEach((t) => {
      const key = Object.prototype.hasOwnProperty.call(groups, t.priority) ? t.priority : 'Medium';
      groups[key] += 1;
    });
    return Object.entries(groups).map(([name, value]) => ({ name, value }));
  }, [tasks]);

  const byStatus = useMemo(() => {
    const groups = { Todo: 0, 'In Progress': 0, Completed: 0 };
    tasks.forEach((t) => {
      const key = Object.prototype.hasOwnProperty.call(groups, t.status) ? t.status : 'Todo';
      groups[key] += 1;
    });
    return Object.entries(groups).map(([name, value]) => ({ name, value }));
  }, [tasks]);

  const [mountNow] = useState(() => Date.now());
  const completed = tasks.filter((t) => t.status === 'Completed').length;
  const productivityScore = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
  const notesThisWeek = useMemo(() => {
    return notes.filter((n) => {
      const ms = getTimestampMs(n.createdAt);
      return ms > 0 && (mountNow - ms) / 86400000 <= 7;
    }).length;
  }, [notes, mountNow]);

  return (
    <div className="space-y-6 animate-fade-up max-w-6xl mx-auto pb-24 sm:pb-12 px-1 xs:px-2">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          Insights
        </h1>
        <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
          Weekly cadence, priority distribution, and velocity.
        </p>
      </div>

      <div className="grid gap-3 grid-cols-1 xs:grid-cols-3">
        <Stat label="Tasks completed" value={completed} sub={`out of ${tasks.length} total tasks`} />
        <Stat label="Notes authored" value={notesThisWeek} sub="in the past 7 days" />
        <Stat label="Completion rate" value={`${productivityScore}%`} sub="overall workflow progress" highlight />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4 sm:p-5 min-w-0 overflow-hidden" hover={false}>
          <div className="mb-4 pb-2 border-b flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
            <h2 className="text-xs font-semibold uppercase tracking-wider truncate" style={{ color: 'var(--text-muted)' }}>
              Weekly Activity
            </h2>
            <span className="font-mono text-[11px] shrink-0" style={{ color: 'var(--text-muted)' }}>Past 7 days</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={weekly}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
              <YAxis width={30} allowDecimals={false} tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }}
                contentStyle={{
                  backgroundColor: 'var(--bg-card-solid)',
                  borderColor: 'var(--border-card)',
                  borderRadius: 10,
                  fontSize: 12,
                  color: 'var(--text-primary)',
                  boxShadow: '0 6px 18px rgba(0,0,0,0.16)',
                }}
              />
              <Bar dataKey="completed" fill="var(--accent-color)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-4 sm:p-5 min-w-0 overflow-hidden" hover={false}>
          <div className="mb-4 pb-2 border-b flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
            <h2 className="text-xs font-semibold uppercase tracking-wider truncate" style={{ color: 'var(--text-muted)' }}>
              Tasks by Priority
            </h2>
            <span className="font-mono text-[11px] shrink-0" style={{ color: 'var(--text-muted)' }}>{tasks.length} total</span>
          </div>
          {tasks.length === 0 ? (
            <div className="h-[190px] flex items-center justify-center text-xs" style={{ color: 'var(--text-muted)' }}>
              Add tasks to see priority breakdown.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={190}>
              <PieChart>
                <Pie data={byPriority} dataKey="value" nameKey="name" innerRadius={50} outerRadius={72} paddingAngle={4}>
                  {byPriority.map((entry) => (
                    <Cell key={entry.name} fill={priorityColors[entry.name]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-card-solid)',
                    borderColor: 'var(--border-card)',
                    borderRadius: 10,
                    fontSize: 12,
                    color: 'var(--text-primary)',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-xs mt-2">
            {byPriority.map((p) => (
              <span key={p.name} className="flex items-center gap-1.5 font-medium" style={{ color: 'var(--text-primary)' }}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: priorityColors[p.name] }} />
                <span>{p.name}</span>
                <span className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>({p.value})</span>
              </span>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-4 sm:p-5 min-w-0 overflow-hidden" hover={false}>
        <div className="mb-4 pb-2 border-b flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
          <h2 className="text-xs font-semibold uppercase tracking-wider truncate" style={{ color: 'var(--text-muted)' }}>
            Pipeline Distribution
          </h2>
          <span className="font-mono text-[11px] shrink-0" style={{ color: 'var(--text-muted)' }}>By status</span>
        </div>
        <div className="space-y-3.5">
          {byStatus.map((s) => {
            const pct = tasks.length ? Math.round((s.value / tasks.length) * 100) : 0;
            return (
              <div key={s.name}>
                <div className="mb-1.5 flex justify-between gap-2 text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                  <span className="truncate">{s.name}</span>
                  <span className="font-mono shrink-0" style={{ color: 'var(--text-muted)' }}>{s.value} tasks · {pct}%</span>
                </div>
                <div
                  className="h-1.5 rounded-full overflow-hidden"
                  style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, background: 'var(--accent-gradient)' }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function Stat({ label, value, sub, highlight = false }) {
  return (
    <Card className="p-4 sm:p-5 flex flex-col justify-between min-w-0" hover={false}>
      <p className="text-xs font-medium uppercase tracking-wider truncate" style={{ color: 'var(--text-muted)' }}>{label}</p>
      <p
        className="font-display text-2xl sm:text-3xl font-extrabold my-2"
        style={{ color: highlight ? 'var(--accent-color)' : 'var(--text-primary)' }}
      >
        {value}
      </p>
      <p className="text-[11px] font-mono truncate" style={{ color: 'var(--text-muted)' }}>{sub}</p>
    </Card>
  );
}
