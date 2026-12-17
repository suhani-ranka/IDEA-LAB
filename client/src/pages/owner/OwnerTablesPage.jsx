import { useEffect, useState } from 'react';
import { Armchair, Plus, UserCheck, RotateCcw, Trash2 } from 'lucide-react';
import { apiRequest } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

export default function OwnerTablesPage() {
  const { ownerToken } = useAuth();
  const { socket } = useSocket();
  const [tables, setTables] = useState([]);
  const [msg, setMsg] = useState('');
  const [newTable, setNewTable] = useState({
    tableNumber: '',
    capacity: 4,
    section: 'Indoor Lounge',
  });
  const [assignGuest, setAssignGuest] = useState({});

  const loadTables = () => {
    apiRequest('/api/tables')
      .then((res) => setTables(res.tables || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadTables();
  }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on('table:updated', loadTables);
    return () => socket.off('table:updated', loadTables);
  }, [socket]);

  const handleAddTable = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/api/tables', {
        method: 'POST',
        token: ownerToken,
        body: newTable,
      });
      setMsg(res.message);
      setNewTable({ tableNumber: '', capacity: 4, section: 'Indoor Lounge' });
      loadTables();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleRelease = async (id) => {
    try {
      const res = await apiRequest(`/api/tables/${id}/release`, {
        method: 'POST',
        token: ownerToken,
      });
      setMsg(res.message);
      loadTables();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleAssign = async (id) => {
    try {
      const guestName = assignGuest[id] || 'Walk-In Guest';
      const res = await apiRequest(`/api/tables/${id}/assign`, {
        method: 'POST',
        token: ownerToken,
        body: { guestName },
      });
      setMsg(res.message);
      setAssignGuest((prev) => ({ ...prev, [id]: '' }));
      loadTables();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const res = await apiRequest(`/api/tables/${id}`, {
        method: 'PUT',
        token: ownerToken,
        body: { status },
      });
      setMsg(res.message);
      loadTables();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await apiRequest(`/api/tables/${id}`, {
        method: 'DELETE',
        token: ownerToken,
      });
      setMsg(res.message);
      loadTables();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const statusPill = (status) => {
    if (status === 'Available') return 'bg-[#89927A]/20 text-[#89927A]';
    if (status === 'Occupied') return 'bg-[#C56E52]/20 text-[#C56E52]';
    return 'bg-amber-500/20 text-amber-700 dark:text-amber-300';
  };

  return (
    <div className="space-y-6 animate-page-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">Floor Plan</p>
          <h1 className="font-serif-display text-3xl font-bold mt-1">Table Management</h1>
        </div>
        {msg && (
          <div className="px-4 py-2 rounded-full theme-surface text-xs font-semibold text-[#C56E52]">
            {msg}
          </div>
        )}
      </div>

      {/* Add Table */}
      <form onSubmit={handleAddTable} className="theme-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
        <input
          type="number"
          min="1"
          required
          placeholder="Table # (e.g. 11)"
          value={newTable.tableNumber}
          onChange={(e) => setNewTable({ ...newTable, tableNumber: e.target.value })}
          className="px-3 py-2 rounded-xl theme-elevated text-sm"
        />
        <input
          type="number"
          min="1"
          max="20"
          required
          placeholder="Seats"
          value={newTable.capacity}
          onChange={(e) => setNewTable({ ...newTable, capacity: Number(e.target.value) })}
          className="px-3 py-2 rounded-xl theme-elevated text-sm"
        />
        <select
          value={newTable.section}
          onChange={(e) => setNewTable({ ...newTable, section: e.target.value })}
          className="px-3 py-2 rounded-xl theme-elevated text-sm"
        >
          <option value="Indoor Lounge">Indoor Lounge</option>
          <option value="Terracotta Patio">Terracotta Patio</option>
          <option value="Chef Counter">Chef Counter</option>
          <option value="Private Alcove">Private Alcove</option>
        </select>
        <button
          type="submit"
          className="btn-terracotta py-2.5 px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Add Table
        </button>
      </form>

      {/* Tables Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tables.map((t) => (
          <div key={t._id} className="theme-card rounded-2xl p-5 space-y-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Armchair className="w-5 h-5 text-[#C56E52]" />
                  <h3 className="font-serif-display text-xl font-bold">Table #{t.tableNumber}</h3>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${statusPill(t.status)}`}>
                  {t.status}
                </span>
              </div>
              <p className="text-xs text-muted-theme mt-1">
                {t.section} • {t.capacity} Seats
              </p>
              {t.currentGuestName && (
                <p className="text-xs font-semibold mt-2 text-[#C56E52]">
                  Guest: {t.currentGuestName}
                </p>
              )}
            </div>

            <div className="space-y-2 pt-3 border-t theme-border">
              {t.status === 'Available' ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Guest name..."
                    value={assignGuest[t._id] || ''}
                    onChange={(e) => setAssignGuest({ ...assignGuest, [t._id]: e.target.value })}
                    className="flex-1 px-3 py-1.5 rounded-xl theme-elevated text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleAssign(t._id)}
                    className="px-3 py-1.5 rounded-xl bg-[#C56E52] text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <UserCheck className="w-3.5 h-3.5" /> Seat
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleRelease(t._id)}
                  className="w-full py-2 rounded-xl bg-[#89927A] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Release Table (Available)
                </button>
              )}

              <div className="flex items-center justify-between gap-2">
                <select
                  value={t.status}
                  onChange={(e) => handleStatusChange(t._id, e.target.value)}
                  className="flex-1 px-2.5 py-1.5 rounded-xl theme-surface text-xs"
                >
                  <option value="Available">Available</option>
                  <option value="Reserved">Reserved</option>
                  <option value="Occupied">Occupied</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleDelete(t._id)}
                  className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10"
                  title="Delete Table"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
