import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Upload, Eye, EyeOff } from 'lucide-react';
import { apiRequest } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import DishImage from '../../components/DishImage';

const EMPTY_FORM = {
  name: '',
  description: '',
  category: 'Main Course',
  price: '',
  isVeg: true,
  spiceLevel: 'Medium',
  prepTimeMinutes: 15,
  isPopular: false,
  isChefSpecial: false,
  tags: '',
  imageUrl: '',
};

export default function OwnerMenuPage() {
  const { ownerToken } = useAuth();
  const [items, setItems] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const loadMenu = () => {
    apiRequest('/api/menu')
      .then((res) => setItems(res.items || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadMenu();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (imageFile) {
        fd.append('image', imageFile);
      }

      const res = editingId
        ? await apiRequest(`/api/menu/${editingId}`, {
            method: 'PUT',
            token: ownerToken,
            body: fd,
            isFormData: true,
          })
        : await apiRequest('/api/menu', {
            method: 'POST',
            token: ownerToken,
            body: fd,
            isFormData: true,
          });

      setMsg(res.message);
      setForm(EMPTY_FORM);
      setImageFile(null);
      setEditingId(null);
      setShowForm(false);
      loadMenu();
    } catch (err) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (item) => {
    setEditingId(item._id);
    setForm({
      name: item.name,
      description: item.description,
      category: item.category,
      price: item.price,
      isVeg: item.isVeg,
      spiceLevel: item.spiceLevel || 'Medium',
      prepTimeMinutes: item.prepTimeMinutes || 15,
      isPopular: item.isPopular,
      isChefSpecial: item.isChefSpecial,
      tags: (item.tags || []).join(', '),
      imageUrl: item.imageUrl || '',
    });
    setImageFile(null);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleAvailability = async (item) => {
    try {
      const res = await apiRequest(`/api/menu/${item._id}/availability`, {
        method: 'PATCH',
        token: ownerToken,
        body: { isAvailable: !item.isAvailable },
      });
      setMsg(res.message);
      loadMenu();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await apiRequest(`/api/menu/${id}`, {
        method: 'DELETE',
        token: ownerToken,
      });
      setMsg(res.message);
      loadMenu();
    } catch (err) {
      setMsg(err.message);
    }
  };

  return (
    <div className="space-y-6 animate-page-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C56E52] font-bold">
            Culinary Catalog
          </p>
          <h1 className="font-serif-display text-3xl font-bold mt-1">Menu Management</h1>
          <p className="text-xs text-secondary-theme mt-1">
            Changes sync automatically across the Digital Menu and all Table QR Menus.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setForm(EMPTY_FORM);
            setImageFile(null);
            setShowForm((s) => !s);
          }}
          className="btn-terracotta px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 self-start"
        >
          <Plus className="w-4 h-4" /> {showForm ? 'Close Form' : 'Add New Dish'}
        </button>
      </div>

      {msg && (
        <div className="px-4 py-2.5 rounded-2xl theme-surface text-xs font-semibold text-[#C56E52]">
          {msg}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="theme-card rounded-3xl p-6 space-y-4 animate-chat-in">
          <h2 className="font-serif-display text-xl font-bold">
            {editingId ? 'Edit Menu Item' : 'Add New Dish'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <input
              type="text"
              required
              placeholder="Dish Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="px-4 py-2.5 rounded-xl theme-elevated text-sm"
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="px-4 py-2.5 rounded-xl theme-elevated text-sm"
            >
              <option value="Starters">Starters</option>
              <option value="Main Course">Main Course</option>
              <option value="Desserts">Desserts</option>
              <option value="Beverages">Beverages</option>
            </select>
            <input
              type="number"
              required
              min="1"
              placeholder="Price (₹)"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="px-4 py-2.5 rounded-xl theme-elevated text-sm"
            />
            <select
              value={form.spiceLevel}
              onChange={(e) => setForm({ ...form, spiceLevel: e.target.value })}
              className="px-4 py-2.5 rounded-xl theme-elevated text-sm"
            >
              <option value="None">No Spice</option>
              <option value="Mild">Mild</option>
              <option value="Medium">Medium</option>
              <option value="Spicy">Spicy</option>
            </select>
            <input
              type="text"
              placeholder="Tags (comma separated: smoky, creamy)"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              className="px-4 py-2.5 rounded-xl theme-elevated text-sm"
            />
            <input
              type="text"
              placeholder="Image URL (optional if uploading file)"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              className="px-4 py-2.5 rounded-xl theme-elevated text-sm"
            />
          </div>

          <textarea
            rows="2"
            required
            placeholder="Appetizing dish description..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl theme-elevated text-sm"
          />

          <div className="flex flex-wrap items-center gap-5 text-sm">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isVeg}
                onChange={(e) => setForm({ ...form, isVeg: e.target.checked })}
                className="accent-[#C56E52]"
              />
              Vegetarian
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPopular}
                onChange={(e) => setForm({ ...form, isPopular: e.target.checked })}
                className="accent-[#C56E52]"
              />
              Popular Dish
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isChefSpecial}
                onChange={(e) => setForm({ ...form, isChefSpecial: e.target.checked })}
                className="accent-[#C56E52]"
              />
              Chef’s Special
            </label>

            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl theme-surface text-xs font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-[#C56E52]" />
              {imageFile ? imageFile.name : 'Upload Dish Photo'}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-terracotta px-6 py-2.5 rounded-full text-sm font-semibold"
          >
            {saving ? 'Saving...' : editingId ? 'Update Dish' : 'Create Dish'}
          </button>
        </form>
      )}

      {/* Menu Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => (
          <div key={item._id} className="theme-card rounded-2xl overflow-hidden flex flex-col">
            <div className="h-40 relative">
              <DishImage
                src={item.imageUrl}
                alt={item.name}
                category={item.category}
                className="w-full h-full object-cover"
              />
              <span
                className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  item.isAvailable
                    ? 'bg-emerald-600 text-white'
                    : 'bg-rose-700 text-white'
                }`}
              >
                {item.isAvailable ? 'Available' : 'Unavailable'}
              </span>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-serif-display font-bold text-base">{item.name}</h3>
                  <span className="font-bold text-[#C56E52] text-sm">₹{item.price}</span>
                </div>
                <p className="text-xs text-muted-theme mt-0.5">
                  {item.category} • {item.isVeg ? 'Veg' : 'Non-Veg'}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t theme-border">
                <button
                  type="button"
                  onClick={() => toggleAvailability(item)}
                  className="flex-1 py-1.5 rounded-xl theme-surface text-xs font-semibold inline-flex items-center justify-center gap-1"
                >
                  {item.isAvailable ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {item.isAvailable ? 'Mark Sold Out' : 'Mark Available'}
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  className="p-2 rounded-xl theme-surface hover:text-[#C56E52]"
                  title="Edit"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item._id)}
                  className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10"
                  title="Delete"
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
