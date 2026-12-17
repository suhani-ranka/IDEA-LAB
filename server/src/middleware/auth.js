import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { Admin } from '../models/Admin.js';

const getJwtSecret = () => process.env.JWT_SECRET || 'dinezy_dev_secret_key';

export function signToken(payload, expiresIn = '7d') {
  return jwt.sign(payload, getJwtSecret(), { expiresIn });
}

export async function requireCustomer(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      return res.status(401).json({ message: 'Authentication required. Please log in.' });
    }
    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.type !== 'customer') {
      return res.status(403).json({ message: 'Customer access required.' });
    }
    const user = await User.findById(decoded.id).select('-passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'Account not found.' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired session. Please log in again.' });
  }
}

export async function optionalCustomer(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (token) {
      const decoded = jwt.verify(token, getJwtSecret());
      if (decoded.type === 'customer') {
        const user = await User.findById(decoded.id).select('-passwordHash');
        if (user) req.user = user;
      }
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
}

export async function requireOwner(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      return res.status(401).json({ message: 'Owner authentication required.' });
    }
    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.type !== 'owner') {
      return res.status(403).json({ message: 'Restaurant owner privileges required.' });
    }
    const admin = await Admin.findById(decoded.id).select('-passwordHash');
    if (!admin) {
      return res.status(401).json({ message: 'Owner account not found.' });
    }
    req.admin = admin;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired owner session.' });
  }
}
