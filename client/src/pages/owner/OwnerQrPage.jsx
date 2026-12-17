import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QrCode, Download, Printer, RefreshCw, ExternalLink } from 'lucide-react';
import { apiRequest } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';

export default function OwnerQrPage() {
  const { ownerToken } = useAuth();
  const [qrTables, setQrTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const loadQrs = () => {
    if (!ownerToken) return;
    apiRequest('/api/qr/admin', { token: ownerToken })
      .then((res) => setQrTables(res.qrTables || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadQrs();
  }, [ownerToken]);

  const regenerateAll = async () => {
    try {
      const res = await apiRequest('/api/qr/admin/generate-all', {
        method: 'POST',
        token: ownerToken,
        body: { baseUrl: window.location.origin },
      });
      setQrTables(res.qrTables || []);
      setMsg(res.message);
    } catch (err) {
      setMsg(err.message);
    }
  };

  const regenerateSingle = async (tableId) => {
    try {
      const res = await apiRequest(`/api/qr/admin/generate/${tableId}`, {
        method: 'POST',
        token: ownerToken,
        body: { baseUrl: window.location.origin },
      });
      setMsg(res.message);
      loadQrs();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const downloadQr = (qr, tableNumber) => {
    const a = document.createElement('a');
    a.href = qr.qrDataUrl;
    a.download = `DINEZY-Table-${tableNumber}-QR.png`;
    a.click();
  };

  return (
    <div className="space-y-6 animate-page-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">
            Contactless Table Experience
          </p>
          <h1 className="font-serif-display text-3xl font-bold mt-1">QR Code Management</h1>
          <p className="text-xs text-secondary-theme mt-1">
            Each QR code links directly to this site’s live menu for that table. Menu edits update automatically without reprinting!
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={regenerateAll}
            className="px-4 py-2 rounded-full theme-surface text-xs font-semibold inline-flex items-center gap-1.5 hover:text-[#C56E52]"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Sync All to Current URL
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-terracotta px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" /> Print QR Cards
          </button>
        </div>
      </div>

      {msg && (
        <div className="px-4 py-2.5 rounded-2xl theme-surface text-xs font-semibold text-[#C56E52] no-print">
          {msg}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 rounded-3xl theme-card animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {qrTables.map(({ table, qr }) => (
            <div
              key={table._id}
              className="theme-card rounded-3xl p-6 flex flex-col items-center text-center space-y-4 break-inside-avoid"
            >
              <div className="flex items-center justify-between w-full">
                <span className="font-serif-display font-bold text-lg flex items-center gap-1.5">
                  <QrCode className="w-4 h-4 text-[#C56E52]" /> Table #{table.tableNumber}
                </span>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full theme-surface text-muted-theme">
                  {qr.scanCount || 0} scans
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-[#F8F3EC] border border-[#382820]/10">
                <img
                  src={qr.qrDataUrl}
                  alt={`QR Code for Table #${table.tableNumber}`}
                  className="w-44 h-44 object-contain"
                />
              </div>

              <div className="text-xs space-y-0.5">
                <p className="font-semibold">
                  {table.section} • {table.capacity} Seats
                </p>
                <p className="text-[11px] text-muted-theme break-all">{qr.targetUrl}</p>
              </div>

              <div className="w-full flex flex-wrap gap-2 pt-2 border-t theme-border no-print">
                <button
                  type="button"
                  onClick={() => downloadQr(qr, table.tableNumber)}
                  className="flex-1 py-2 rounded-xl theme-surface text-xs font-semibold inline-flex items-center justify-center gap-1 hover:text-[#C56E52]"
                >
                  <Download className="w-3.5 h-3.5" /> PNG
                </button>
                <button
                  type="button"
                  onClick={() => regenerateSingle(table._id)}
                  className="py-2 px-3 rounded-xl theme-surface text-xs font-semibold inline-flex items-center gap-1 hover:text-[#C56E52]"
                  title="Regenerate QR"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <Link
                  to={`/qr-menu/${table.tableNumber}`}
                  target="_blank"
                  className="flex-1 py-2 rounded-xl bg-[#C56E52] text-white text-xs font-semibold inline-flex items-center justify-center gap-1"
                >
                  Preview <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
