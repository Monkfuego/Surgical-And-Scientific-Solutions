import React, { useState, useEffect } from 'react';
import { suppliersAPI } from './api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Trash2, Edit2, Plus, Upload, Image as ImageIcon } from 'lucide-react';
import { toast } from 'react-hot-toast';

export function SuppliersManagement() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoProgress, setLogoProgress] = useState(0);
  const [formData, setFormData] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    address: '',
    tax_id: '',
    payment_terms: '',
    logo_url: '',
  });

  const fetchSuppliers = async () => {
    try {
      setLoading(true);
      const res = await suppliersAPI.getAll(page, 20, search);
      setSuppliers(Array.isArray(res?.data?.items) ? res.data.items : []);
      setTotalPages(res?.data?.pagination?.pages || 1);
    } catch (error) {
      toast.error(error.message || 'Failed to fetch suppliers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, [page, search]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      let savedSupplier;
      if (editingId) {
        const response = await suppliersAPI.update(editingId, formData);
        savedSupplier = response?.data;
        toast.success('Supplier updated successfully');
      } else {
        const response = await suppliersAPI.create(formData);
        savedSupplier = response?.data;
        toast.success('Supplier created successfully');
      }
      if (!savedSupplier) {
        throw new Error('The supplier could not be saved');
      }
      if (logoFile) {
        setUploadingLogo(true);
        setLogoProgress(0);
        const logoResponse = await suppliersAPI.uploadLogo(savedSupplier.id, logoFile, setLogoProgress);
        savedSupplier = logoResponse?.data || savedSupplier;
        setUploadingLogo(false);
      }
      setSuppliers((current) => {
        if (editingId) {
          return current.map((supplier) => supplier.id === editingId ? savedSupplier : supplier);
        }
        return page === 1 ? [savedSupplier, ...current] : current;
      });
      setShowForm(false);
      setEditingId(null);
      setLogoFile(null);
      setLogoPreview('');
      setLogoProgress(0);
      setFormData({
        name: '',
        company: '',
        email: '',
        phone: '',
        address: '',
        tax_id: '',
        payment_terms: '',
        logo_url: '',
      });
      await fetchSuppliers();
    } catch (error) {
      setUploadingLogo(false);
      toast.error(error.message || 'Failed to save supplier');
    }
  };

  const handleEdit = (supplier) => {
    setFormData(supplier);
    setLogoFile(null);
    setLogoPreview(supplier.logo_url || '');
    setEditingId(supplier.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this supplier?')) return;
    try {
      await suppliersAPI.delete(id);
      toast.success('Supplier deleted successfully');
      fetchSuppliers();
    } catch (error) {
      toast.error(error.message || 'Failed to delete supplier');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-md">
          <Input
            id="supplier-search"
            label="Search suppliers"
            placeholder="Search suppliers..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Button
          onClick={() => {
            setShowForm(true);
            setEditingId(null);
            setFormData({
              name: '',
              company: '',
              email: '',
              phone: '',
              address: '',
              tax_id: '',
              payment_terms: '',
              logo_url: '',
            });
            setLogoFile(null);
            setLogoPreview('');
          }}
          className="w-full bg-primary text-primary-foreground hover:bg-primary/90 sm:w-auto"
        >
          <Plus size={18} className="mr-2" />
          Add Supplier
        </Button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6">
          <h3 className="mb-4 text-lg font-bold text-primary">
            {editingId ? 'Edit Supplier' : 'Add New Supplier'}
          </h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Name*"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
            <Input
              label="Company*"
              value={formData.company}
              onChange={(e) => setFormData({ ...formData, company: e.target.value })}
              required
            />
            <Input
              label="Email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
            <Input
              label="Phone"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
            <Input
              label="Address"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="sm:col-span-2"
            />
            <Input
              label="Tax ID"
              value={formData.tax_id}
              onChange={(e) => setFormData({ ...formData, tax_id: e.target.value })}
            />
            <Input
              label="Payment Terms"
              value={formData.payment_terms}
              onChange={(e) => setFormData({ ...formData, payment_terms: e.target.value })}
            />
            <div className="sm:col-span-2">
              <label htmlFor="supplier-logo" className="block text-sm font-medium text-foreground">Optional brand / supplier logo</label>
              <div className="mt-2 flex flex-wrap items-center gap-4">
                <div className="grid h-16 w-28 place-items-center overflow-hidden rounded-md border border-border bg-muted/40">
                  {logoPreview ? <img src={logoPreview} alt="" className="max-h-full max-w-full object-contain" /> : <ImageIcon size={22} className="text-muted-foreground" />}
                </div>
                <label htmlFor="supplier-logo" className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-semibold text-primary hover:border-accent">
                  <Upload size={16} /> Choose logo
                  <input id="supplier-logo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    setLogoFile(file);
                    setLogoPreview(URL.createObjectURL(file));
                  }} />
                </label>
                <span className="text-xs text-muted-foreground">Optional. PNG, JPG, WebP or SVG.</span>
              </div>
              {uploadingLogo && <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${logoProgress}%` }} /></div>}
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" className="bg-primary text-primary-foreground hover:bg-primary/90">
                {editingId ? 'Update' : 'Create'}
              </Button>
              <Button
                type="button"
                onClick={() => setShowForm(false)}
                variant="outline"
              >
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
        {loading ? (
          <div className="p-6 text-center">Loading...</div>
        ) : suppliers.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground">No suppliers found</div>
        ) : (
          <table className="w-full">
            <thead className="border-b border-border bg-secondary/60">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold">Brand</th>
                <th className="px-6 py-3 text-left text-sm font-semibold">Company</th>
                <th className="px-6 py-3 text-left text-sm font-semibold">Email</th>
                <th className="px-6 py-3 text-left text-sm font-semibold">Phone</th>
                <th className="px-6 py-3 text-left text-sm font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((supplier) => (
                <tr key={supplier.id} className="border-b border-border hover:bg-muted/50">
                  <td className="px-6 py-4"><div className="flex items-center gap-3"><div className="grid h-10 w-16 place-items-center overflow-hidden rounded border border-border bg-muted/30">{supplier.logo_url ? <img src={supplier.logo_url} alt="" className="max-h-full max-w-full object-contain" /> : <ImageIcon size={16} className="text-muted-foreground" />}</div><span>{supplier.name}</span></div></td>
                  <td className="px-6 py-4">{supplier.company}</td>
                  <td className="px-6 py-4">{supplier.email || '-'}</td>
                  <td className="px-6 py-4">{supplier.phone || '-'}</td>
                  <td className="px-6 py-4 flex gap-2">
                    <button
                      onClick={() => handleEdit(supplier)}
                      className="text-primary hover:text-accent"
                      title="Edit"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button
                      onClick={() => handleDelete(supplier.id)}
                      className="text-primary hover:text-primary/75"
                      title="Delete"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            variant="outline"
          >
            Previous
          </Button>
          <span className="px-4 py-2">Page {page} of {totalPages}</span>
          <Button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            variant="outline"
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
