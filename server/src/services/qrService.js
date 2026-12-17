import QRCode from 'qrcode';
import { QrMapping } from '../models/QrMapping.js';

export function resolveClientBaseUrl(req) {
  const envUrl = process.env.CLIENT_URL?.trim();
  if (envUrl) return envUrl.replace(/\/+$/, '');
  const origin = req?.headers?.origin;
  if (origin) return origin.replace(/\/+$/, '');
  return 'http://localhost:5173';
}

export async function generateTableQr(table, baseUrl) {
  const cleanBase = (baseUrl || process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
  const slug = `table-${table.tableNumber}`;
  const targetUrl = `${cleanBase}/qr-menu/${table.tableNumber}`;

  const qrDataUrl = await QRCode.toDataURL(targetUrl, {
    width: 420,
    margin: 2,
    color: {
      dark: '#382820',
      light: '#F8F3EC',
    },
    errorCorrectionLevel: 'M',
  });

  const mapping = await QrMapping.findOneAndUpdate(
    { tableId: table._id },
    {
      tableId: table._id,
      tableNumber: table.tableNumber,
      slug,
      targetUrl,
      qrDataUrl,
      isActive: true,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return mapping;
}
