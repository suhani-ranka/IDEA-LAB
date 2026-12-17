import { useEffect, useState } from 'react';
import { BellRing, CheckCircle2, Trash2, Clock, Users } from 'lucide-react';
import { apiRequest } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

export default function OwnerQueuePage() {
  const { ownerToken } = useAuth();
  const { socket } = useSocket();
  const [active, setActive] = useState([]);
  const [history, setHistory] = useState([]);
  const [prediction, setPrediction] = useState(null);
  const [tables, setTables] = useState([]);
  const [selectedTableMap, setSelectedTableMap] = useState({});
  const [msg, setMsg] = useState('');

  const loadQueue = async () => {
    if (!ownerToken) return;
    try {
      const [qRes, tRes] = await Promise.all([
        apiRequest('/api/queue/admin', { token: ownerToken }),
        apiRequest('/api/tables'),
      ]);
      setActive(qRes.active || []);
      setHistory(qRes.history || []);
      setPrediction(qRes.prediction || null);
      setTables(tRes.tables || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadQueue();
  }, [ownerToken]);

  useEffect(() => {
    if (!socket) return;
    socket.on('queue:updated', loadQueue);
    socket.on('table:updated', loadQueue);
    return () => {
      socket.off('queue:updated', loadQueue);
      socket.off('table:updated', loadQueue);
    };
  }, [socket, ownerToken]);

  const handleCallNext = async () => {
    try {
      const res = await apiRequest('/api/queue/admin/call-next', {
        method: 'POST',
        token: ownerToken,
      });
      setMsg(res.message);
      loadQueue();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleStatus = async (id, status) => {
    try {
      const tableNumber = selectedTableMap[id] || undefined;
      const res = await apiRequest(`/api/queue/admin/${id}/status`, {
        method: 'PATCH',
        token: ownerToken,
        body: { status, tableNumber },
      });
      setMsg(res.message);
      loadQueue();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleRemove = async (id) => {
    try {
      const res = await apiRequest(`/api/queue/admin/${id}`, {
        method: 'DELETE',
        token: ownerToken,
      });
      setMsg(res.message);
      loadQueue();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const availableTables = tables.filter((t) => t.status === 'Available');

  return (
    <div className="space-y-6 animate-page-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">
            Walk-In Dispatch
          </p>
          <h1 className="font-serif-display text-3xl font-bold mt-1">Queue Management</h1>
        </div>

        <button
          type="button"
          onClick={handleCallNext}
          className="btn-terracotta px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-2 self-start"
        >
          <BellRing className="w-4 h-4" /> Call Next Customer
        </button>
      </div>

      {msg && (
        <div className="px-4 py-2.5 rounded-2xl theme-surface text-xs font-semibold text-[#C56E52]">
          {msg}
        </div>
      )}

      {prediction && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="theme-card rounded-2xl p-4">
            <p className="text-xs text-muted-theme">Active Queue</p>
            <p className="font-serif-display text-2xl font-bold flex items-center gap-2 mt-1">
              <Users className="w-5 h-5 text-[#C56E52]" /> {active.length} Parties
            </p>
          </div>
          <div className="theme-card rounded-2xl p-4">
            <p className="text-xs text-muted-theme">AI Estimated Wait</p>
            <p className="font-serif-display text-2xl font-bold flex items-center gap-2 mt-1">
              <Clock className="w-5 h-5 text-[#C56E52]" /> {prediction.rangeText}
            </p>
          </div>
          <div className="theme-card rounded-2xl p-4">
            <p className="text-xs text-muted-theme">Available Tables Now</p>
            <p className="font-serif-display text-2xl font-bold text-[#89927A] mt-1">
              {availableTables.length} Ready
            </p>
          </div>
        </div>
      )}

      {/* Active Queue List */}
      <div className="theme-card rounded-3xl p-6 space-y-4">
        <h2 className="font-serif-display text-xl font-bold">Waiting Queue ({active.length})</h2>
        {active.length === 0 ? (
          <p className="text-sm text-muted-theme py-6 text-center">No active guests in queue.</p>
        ) : (
          <div className="space-y-3">
            {active.map((q) => (
              <div
                key={q._id}
                className="p-4 rounded-2xl theme-elevated border theme-border flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#C56E52]">#{q.position}</span>
                    <span className="font-bold">{q.queueNumber}</span>
                    <span className="font-semibold">{q.customerName}</span>
                    <span className="px-2.5 py-0.5 rounded-full theme-surface text-xs font-semibold">
                      {q.status}
                    </span>
                  </div>
                  <p className="text-xs text-secondary-theme">
                    Party of {q.partySize} • Est. Wait: {q.estimatedWaitMinutes} mins
                    {q.customerPhone ? ` • ${q.customerPhone}` : ''}
                    {q.notes ? ` • Note: ${q.notes}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedTableMap[q._id] || ''}
                    onChange={(e) =>
                      setSelectedTableMap({ ...selectedTableMap, [q._id]: e.target.value })
                    }
                    className="px-3 py-1.5 rounded-xl theme-surface text-xs"
                  >
                    <option value="">Assign Table...</option>
                    {availableTables.map((t) => (
                      <option key={t._id} value={t.tableNumber}>
                        Table #{t.tableNumber} ({t.capacity} seats)
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => handleStatus(q._id, 'Almost Your Turn')}
                    className="px-3 py-1.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-semibold"
                  >
                    Almost Turn
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatus(q._id, 'Your Turn')}
                    className="px-3 py-1.5 rounded-full bg-[#C56E52] text-white text-xs font-semibold"
                  >
                    Your Turn
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatus(q._id, 'Served')}
                    className="px-3 py-1.5 rounded-full bg-[#89927A] text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Served
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(q._id)}
                    className="p-2 rounded-full text-rose-500 hover:bg-rose-500/10"
                    title="Remove entry"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent History */}
      {history.length > 0 && (
        <div className="theme-card rounded-3xl p-6 space-y-3">
          <h3 className="font-serif-display text-lg font-bold">Recently Served / Cancelled</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {history.map((h) => (
              <div key={h._id} className="p-3 rounded-xl theme-surface text-xs flex justify-between">
                <span>
                  <strong>{h.queueNumber}</strong> • {h.customerName} ({h.partySize})
                </span>
                <span className="text-muted-theme">{h.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
