import React, { useState, useEffect } from 'react';
import { suppliersAPI } from './api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Trash2, Edit2, Plus } from 'lucide-react';
import { toast } from 'react-hot-toast';

export function SuppliersManagement() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    address: '',
    tax_id: '',
    payment_terms: '',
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
      setSuppliers((current) => {
        if (editingId) {
          return current.map((supplier) => supplier.id === editingId ? savedSupplier : supplier);
        }
        return page === 1 ? [savedSupplier, ...current] : current;
      });
      setShowForm(false);
      setEditingId(null);
      setFormData({
        name: '',
        company: '',
        email: '',
        phone: '',
        address: '',
        tax_id: '',
        payment_terms: '',
      });
      await fetchSuppliers();
    } catch (error) {
      toast.error(error.message || 'Failed to save supplier');
    }
  };

  const handleEdit = (supplier) => {
    setFormData(supplier);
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
            });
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
                <th className="px-6 py-3 text-left text-sm font-semibold">Name</th>
                <th className="px-6 py-3 text-left text-sm font-semibold">Company</th>
                <th className="px-6 py-3 text-left text-sm font-semibold">Email</th>
                <th className="px-6 py-3 text-left text-sm font-semibold">Phone</th>
                <th className="px-6 py-3 text-left text-sm font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((supplier) => (
                <tr key={supplier.id} className="border-b border-border hover:bg-muted/50">
                  <td className="px-6 py-4">{supplier.name}</td>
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
