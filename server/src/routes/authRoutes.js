import express from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { requireCustomer, signToken } from '../middleware/auth.js';

const router = express.Router();

function serializeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    dietaryPreference: user.dietaryPreference,
    spicePreference: user.spicePreference,
    preferredCategories: user.preferredCategories,
    budgetMax: user.budgetMax,
    favoriteDishes: user.favoriteDishes,
    createdAt: user.createdAt,
  };
}

router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, phone, dietaryPreference, spicePreference } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      phone: phone?.trim() || '',
      dietaryPreference: dietaryPreference || 'Any',
      spicePreference: spicePreference || 'Medium',
    });

    const token = signToken({ id: user._id, type: 'customer' });
    res.status(201).json({ token, user: serializeUser(user) });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create account.', error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).populate('favoriteDishes');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken({ id: user._id, type: 'customer' });
    res.json({ token, user: serializeUser(user) });
  } catch (err) {
    res.status(500).json({ message: 'Login failed.', error: err.message });
  }
});

router.get('/me', requireCustomer, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('favoriteDishes');
    res.json({ user: serializeUser(user) });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load profile.', error: err.message });
  }
});

router.put('/profile', requireCustomer, async (req, res) => {
  try {
    const { name, phone, dietaryPreference, spicePreference, preferredCategories, budgetMax } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = String(name).trim();
    if (phone !== undefined) updates.phone = String(phone).trim();
    if (dietaryPreference !== undefined) updates.dietaryPreference = dietaryPreference;
    if (spicePreference !== undefined) updates.spicePreference = spicePreference;
    if (Array.isArray(preferredCategories)) updates.preferredCategories = preferredCategories;
    if (budgetMax !== undefined) updates.budgetMax = Number(budgetMax);

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    }).populate('favoriteDishes');

    res.json({ message: 'Profile updated successfully.', user: serializeUser(user) });
  } catch (err) {
    res.status(400).json({ message: 'Could not update profile.', error: err.message });
  }
});

router.post('/favorites/:dishId', requireCustomer, async (req, res) => {
  try {
    const { dishId } = req.params;
    const user = await User.findById(req.user._id);
    const exists = user.favoriteDishes.some((id) => String(id) === String(dishId));

    if (exists) {
      user.favoriteDishes = user.favoriteDishes.filter((id) => String(id) !== String(dishId));
    } else {
      user.favoriteDishes.push(dishId);
    }

    await user.save();
    await user.populate('favoriteDishes');

    res.json({
      isFavorite: !exists,
      favoriteDishes: user.favoriteDishes,
      user: serializeUser(user),
    });
  } catch (err) {
    res.status(400).json({ message: 'Could not update favorites.', error: err.message });
  }
});

export default router;
