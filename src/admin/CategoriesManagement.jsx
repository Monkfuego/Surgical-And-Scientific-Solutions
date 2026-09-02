import React from "react";
import { Edit2, Plus, Trash2, X } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { categoriesAPI } from "./api";
import { toast } from "react-hot-toast";

const emptyForm = { name: "", slug: "", description: "", tagline: "", short: "" };

export function CategoriesManagement() {
  const [categories, setCategories] = React.useState([]);
  const [form, setForm] = React.useState(emptyForm);
  const [editingId, setEditingId] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const response = await categoriesAPI.getAll();
      setCategories(Array.isArray(response?.data) ? response.data : []);
    } catch (error) {
      toast.error(error.message || "Unable to load categories");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => { load(); }, [load]);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) return;
    try {
      if (editingId) await categoriesAPI.update(editingId, form);
      else await categoriesAPI.create(form);
      toast.success(editingId ? "Category updated" : "Category added");
      setForm(emptyForm);
      setEditingId(null);
      load();
    } catch (error) {
      toast.error(error.message || "Unable to save category");
    }
  };

  const edit = (category) => {
    setEditingId(category.id);
    setForm({
      name: category.name || "",
      slug: category.slug || "",
      description: category.description || "",
      tagline: category.tagline || "",
      short: category.short || "",
    });
  };

  const remove = async (category) => {
    if (!window.confirm(`Delete ${category.name}?`)) return;
    try {
      await categoriesAPI.delete(category.id);
      toast.success("Category deleted");
      load();
    } catch (error) {
      toast.error(error.message || "Unable to delete category");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="label-caps text-accent">Catalogue structure</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-primary">Categories</h1>
        <p className="mt-2 text-sm text-muted-foreground">Manage the categories shown in the navbar and product filters.</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <form onSubmit={submit} className="space-y-4 border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-primary">{editingId ? "Edit category" : "Add category"}</h2>
            {editingId && <button type="button" onClick={() => { setEditingId(null); setForm(emptyForm); }} aria-label="Cancel edit"><X size={18} /></button>}
          </div>
          <Input label="Category name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Input label="URL slug (optional)" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
          <Input label="Short label (optional)" value={form.short} onChange={(e) => setForm({ ...form, short: e.target.value })} />
          <Input label="Tagline (optional)" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
          <label className="block text-sm font-medium text-foreground">Description (optional)<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 min-h-24 w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-accent" /></label>
          <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90"><Plus size={16} /> {editingId ? "Save changes" : "Add category"}</Button>
        </form>
        <div className="border border-border bg-card shadow-sm">
          <div className="border-b border-border px-5 py-4"><h2 className="font-display text-lg font-semibold text-primary">Navbar categories</h2></div>
          {loading ? <div className="p-8 text-sm text-muted-foreground">Loading categories...</div> : (
            <div className="divide-y divide-border">
              {categories.map((category, index) => (
                <div key={category.id || category.slug} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="min-w-0"><p className="text-xs text-muted-foreground">#{index + 1}</p><p className="truncate font-semibold text-primary">{category.name}</p><p className="truncate text-xs text-muted-foreground">/products?category={category.slug}</p></div>
                  <div className="flex shrink-0 gap-2"><button type="button" onClick={() => edit(category)} className="p-2 text-primary hover:bg-muted" aria-label={`Edit ${category.name}`}><Edit2 size={16} /></button><button type="button" onClick={() => remove(category)} className="p-2 text-primary hover:bg-muted" aria-label={`Delete ${category.name}`}><Trash2 size={16} /></button></div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
