import express from 'express';
import { MenuItem } from '../models/MenuItem.js';
import { requireOwner } from '../middleware/auth.js';
import { uploadDishImage } from '../middleware/upload.js';
import { getRecommendations } from '../services/aiRecommendation.js';
import { emitEvent } from '../services/socketService.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { category, search, isVeg, maxPrice, popular, availableOnly, sort } = req.query;
    const filter = {};

    if (category && category !== 'All') filter.category = category;
    if (isVeg === 'true') filter.isVeg = true;
    if (isVeg === 'false') filter.isVeg = false;
    if (maxPrice) filter.price = { $lte: Number(maxPrice) };
    if (popular === 'true') filter.isPopular = true;
    if (availableOnly === 'true') filter.isAvailable = true;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $elemMatch: { $regex: search, $options: 'i' } } },
      ];
    }

    let sortObj = { isPopular: -1, orderCount: -1, createdAt: -1 };
    if (sort === 'price_asc') sortObj = { price: 1 };
    if (sort === 'price_desc') sortObj = { price: -1 };
    if (sort === 'rating') sortObj = { rating: -1 };

    const items = await MenuItem.find(filter).sort(sortObj).lean();
    res.json({ items });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load menu.', error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const item = await MenuItem.findById(req.params.id).lean();
    if (!item) {
      return res.status(404).json({ message: 'Dish not found.' });
    }
    const similar = await getRecommendations({ seedDishId: item._id, limit: 4 });
    res.json({ item, similarDishes: similar.items });
  } catch (err) {
    res.status(404).json({ message: 'Dish not found.', error: err.message });
  }
});

router.post('/', requireOwner, uploadDishImage.single('image'), async (req, res) => {
  try {
    const {
      name,
      description,
      category,
      price,
      isVeg,
      spiceLevel,
      prepTimeMinutes,
      isAvailable,
      isPopular,
      isChefSpecial,
      tags,
      imageUrl,
      calories,
    } = req.body;

    if (!name || !description || !category || !price) {
      return res.status(400).json({ message: 'Name, description, category, and price are required.' });
    }

    const finalImageUrl = req.file
      ? `/uploads/${req.file.filename}`
      : imageUrl || '/images/main-makhani.jpg';

    const parsedTags = Array.isArray(tags)
      ? tags
      : typeof tags === 'string'
        ? tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [];

    const item = await MenuItem.create({
      name: name.trim(),
      description: description.trim(),
      category,
      price: Number(price),
      isVeg: isVeg === true || isVeg === 'true',
      spiceLevel: spiceLevel || 'Medium',
      prepTimeMinutes: Number(prepTimeMinutes) || 15,
      isAvailable: isAvailable === undefined ? true : isAvailable === true || isAvailable === 'true',
      isPopular: isPopular === true || isPopular === 'true',
      isChefSpecial: isChefSpecial === true || isChefSpecial === 'true',
      tags: parsedTags,
      imageUrl: finalImageUrl,
      calories: Number(calories) || 320,
    });

    emitEvent('menu:updated', { action: 'created', item });
    res.status(201).json({ message: 'Dish added to menu.', item });
  } catch (err) {
    res.status(400).json({ message: 'Could not add menu item.', error: err.message });
  }
});

router.put('/:id', requireOwner, uploadDishImage.single('image'), async (req, res) => {
  try {
    const existing = await MenuItem.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Dish not found.' });
    }

    const {
      name,
      description,
      category,
      price,
      isVeg,
      spiceLevel,
      prepTimeMinutes,
      isAvailable,
      isPopular,
      isChefSpecial,
      tags,
      imageUrl,
      calories,
    } = req.body;

    if (name !== undefined) existing.name = name.trim();
    if (description !== undefined) existing.description = description.trim();
    if (category !== undefined) existing.category = category;
    if (price !== undefined) existing.price = Number(price);
    if (isVeg !== undefined) existing.isVeg = isVeg === true || isVeg === 'true';
    if (spiceLevel !== undefined) existing.spiceLevel = spiceLevel;
    if (prepTimeMinutes !== undefined) existing.prepTimeMinutes = Number(prepTimeMinutes);
    if (isAvailable !== undefined) existing.isAvailable = isAvailable === true || isAvailable === 'true';
    if (isPopular !== undefined) existing.isPopular = isPopular === true || isPopular === 'true';
    if (isChefSpecial !== undefined) existing.isChefSpecial = isChefSpecial === true || isChefSpecial === 'true';
    if (calories !== undefined) existing.calories = Number(calories);

    if (tags !== undefined) {
      existing.tags = Array.isArray(tags)
        ? tags
        : String(tags)
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
    }

    if (req.file) {
      existing.imageUrl = `/uploads/${req.file.filename}`;
    } else if (imageUrl) {
      existing.imageUrl = imageUrl;
    }

    await existing.save();
    emitEvent('menu:updated', { action: 'updated', item: existing });
    res.json({ message: 'Dish updated.', item: existing });
  } catch (err) {
    res.status(400).json({ message: 'Could not update menu item.', error: err.message });
  }
});

router.patch('/:id/availability', requireOwner, async (req, res) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Dish not found.' });

    item.isAvailable =
      req.body.isAvailable !== undefined ? Boolean(req.body.isAvailable) : !item.isAvailable;
    await item.save();

    emitEvent('menu:updated', { action: 'availability', item });
    res.json({ message: `${item.name} is now ${item.isAvailable ? 'Available' : 'Unavailable'}.`, item });
  } catch (err) {
    res.status(400).json({ message: 'Failed to update availability.', error: err.message });
  }
});

router.delete('/:id', requireOwner, async (req, res) => {
  try {
    const deleted = await MenuItem.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Dish not found.' });
    emitEvent('menu:updated', { action: 'deleted', id: req.params.id });
    res.json({ message: 'Dish removed from menu.' });
  } catch (err) {
    res.status(400).json({ message: 'Failed to delete dish.', error: err.message });
  }
});

export default router;
