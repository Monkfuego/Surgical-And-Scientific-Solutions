import React, { useState, useEffect } from 'react';
import { productsAPI, suppliersAPI, categoriesAPI } from './api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Trash2, Edit2, Plus, X, Upload } from 'lucide-react';
import { toast } from 'react-hot-toast';

const AVAILABILITY_OPTIONS = ['In Stock', 'Out of Stock', 'Limited'];
const PRICING_TYPES = ['fixed', 'tiered'];

export function ProductsManagement() {
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({
    category: '',
    supplier: '',
    availability: '',
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    category_id: '',
    supplier_id: '',
    subcategory: '',
    supplier_sku: '',
    short_description: '',
    full_description: '',
    pricing_type: 'fixed',
    base_price: '',
    moq_enabled: false,
    moq_quantity: 1,
    stock_quantity: 0,
    availability: 'In Stock',
    featured: false,
    active: true,
    attributes: [],
    pricing_tiers: [],
  });
  const [newAttribute, setNewAttribute] = useState({ name: '', value: '' });
  const [newTier, setNewTier] = useState({ min_qty: '', max_qty: '', price: '' });
  const [uploadingImages, setUploadingImages] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [productsRes, suppliersRes, categoriesRes] = await Promise.all([
        productsAPI.getAll({ ...filters, q: search, page, limit: 20 }),
        suppliersAPI.getAll(1, 1000, ''),
        categoriesAPI.getAll(),
      ]);
      setProducts(Array.isArray(productsRes?.data?.items) ? productsRes.data.items : []);
      setTotalPages(productsRes?.data?.pagination?.pages || 1);
      setSuppliers(Array.isArray(suppliersRes?.data?.items) ? suppliersRes.data.items : []);
      setCategories(Array.isArray(categoriesRes?.data) ? categoriesRes.data : []);
    } catch (error) {
      toast.error(error.message || 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [page, search, filters]);

  const handleAddAttribute = () => {
    if (newAttribute.name && newAttribute.value) {
      setFormData({
        ...formData,
        attributes: [...formData.attributes, { ...newAttribute }],
      });
      setNewAttribute({ name: '', value: '' });
    }
  };

  const handleRemoveAttribute = (index) => {
    setFormData({
      ...formData,
      attributes: formData.attributes.filter((_, i) => i !== index),
    });
  };

  const handleAddTier = () => {
    if (newTier.min_qty && newTier.price) {
      setFormData({
        ...formData,
        pricing_tiers: [...formData.pricing_tiers, { ...newTier, max_qty: newTier.max_qty || null }],
      });
      setNewTier({ min_qty: '', max_qty: '', price: '' });
    }
  };

  const handleRemoveTier = (index) => {
    setFormData({
      ...formData,
      pricing_tiers: formData.pricing_tiers.filter((_, i) => i !== index),
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const submitData = {
        ...formData,
        base_price: formData.base_price ? parseFloat(formData.base_price) : null,
      };

      if (editingId) {
        await productsAPI.update(editingId, submitData);
        toast.success('Product updated successfully');
      } else {
        await productsAPI.create(submitData);
        toast.success('Product created successfully');
      }
      setShowForm(false);
      setEditingId(null);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.message || 'Failed to save product');
    }
  };

  const handleEdit = (product) => {
    setFormData({
      name: product.name,
      slug: product.slug,
      category_id: product.id,
      supplier_id: product.supplier?.id || '',
      subcategory: product.subcategory || '',
      supplier_sku: product.supplier_sku || '',
      short_description: product.short_description || '',
      full_description: product.full_description || '',
      pricing_type: product.pricing_type || 'fixed',
      base_price: product.base_price || '',
      moq_enabled: product.moq_enabled || false,
      moq_quantity: product.moq_quantity || 1,
      stock_quantity: product.stock_quantity || 0,
      availability: product.availability || 'In Stock',
      featured: product.featured || false,
      active: product.active !== false,
      attributes: product.attributes || [],
      pricing_tiers: product.pricing_tiers || [],
    });
    setEditingId(product.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure?')) return;
    try {
      await productsAPI.delete(id);
      toast.success('Product deleted');
      fetchData();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleUploadImages = async (productId, files) => {
    if (!files.length) return;
    try {
      setUploadingImages(true);
      await productsAPI.uploadImages(productId, files);
      toast.success('Images uploaded successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to upload images');
    } finally {
      setUploadingImages(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      slug: '',
      category_id: '',
      supplier_id: '',
      subcategory: '',
      supplier_sku: '',
      short_description: '',
      full_description: '',
      pricing_type: 'fixed',
      base_price: '',
      moq_enabled: false,
      moq_quantity: 1,
      stock_quantity: 0,
      availability: 'In Stock',
      featured: false,
      active: true,
      attributes: [],
      pricing_tiers: [],
    });
  };

  return (
    <div className="space-y-6">
      {/* Header and Filters */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:max-w-md">
            <Input
              id="product-search"
              label="Search products"
              placeholder="Search products..."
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
              resetForm();
            }}
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90 sm:ml-4 sm:w-auto"
          >
            <Plus size={18} className="mr-2" />
            Add Product
          </Button>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <FieldLabel htmlFor="product-filter-category" label="Category">
          <select id="product-filter-category"
            value={filters.category}
            onChange={(e) => {
              setFilters({ ...filters, category: e.target.value });
              setPage(1);
            }}
            className="rounded-lg border border-border bg-card px-3 py-2 text-sm"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
          </FieldLabel>

          <FieldLabel htmlFor="product-filter-supplier" label="Supplier">
          <select id="product-filter-supplier"
            value={filters.supplier}
            onChange={(e) => {
              setFilters({ ...filters, supplier: e.target.value });
              setPage(1);
            }}
            className="rounded-lg border border-border bg-card px-3 py-2 text-sm"
          >
            <option value="">All Suppliers</option>
            {suppliers.map((sup) => (
              <option key={sup.id} value={sup.id}>
                {sup.name}
              </option>
            ))}
          </select>
          </FieldLabel>

          <FieldLabel htmlFor="product-filter-availability" label="Availability">
          <select id="product-filter-availability"
            value={filters.availability}
            onChange={(e) => {
              setFilters({ ...filters, availability: e.target.value });
              setPage(1);
            }}
            className="rounded-lg border border-border bg-card px-3 py-2 text-sm"
          >
            <option value="">All Availability</option>
            {AVAILABILITY_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          </FieldLabel>
        </div>
      </div>

      {/* Product Form */}
      {showForm && (
        <ProductForm
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleSubmit}
          onCancel={() => {
            setShowForm(false);
            setEditingId(null);
            resetForm();
          }}
          suppliers={suppliers}
          categories={categories}
          newAttribute={newAttribute}
          setNewAttribute={setNewAttribute}
          onAddAttribute={handleAddAttribute}
          onRemoveAttribute={handleRemoveAttribute}
          newTier={newTier}
          setNewTier={setNewTier}
          onAddTier={handleAddTier}
          onRemoveTier={handleRemoveTier}
          editingId={editingId}
        />
      )}

      {/* Products Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
        {loading ? (
          <div className="p-6 text-center">Loading...</div>
        ) : products.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground">No products found</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-secondary/60">
              <tr>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Category</th>
                <th className="px-4 py-3 text-left">Supplier</th>
                <th className="px-4 py-3 text-left">Price</th>
                <th className="px-4 py-3 text-left">Stock</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id} className="border-b border-border hover:bg-muted/50">
                  <td className="px-4 py-3 font-medium">{product.name}</td>
                  <td className="px-4 py-3">{product.category_name}</td>
                  <td className="px-4 py-3">{product.supplier?.name || '-'}</td>
                  <td className="px-4 py-3">
                    {product.pricing_type === 'fixed'
                      ? `₹${product.base_price}`
                      : 'Tiered'}
                  </td>
                  <td className="px-4 py-3">{product.stock_quantity}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      product.active ? 'bg-green-100 text-green-800' : 'bg-primary/10 text-primary'
                    }`}>
                      {product.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 flex gap-2">
                    <button
                      onClick={() => handleEdit(product)}
                      className="text-primary hover:text-accent"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(product.id)}
                      className="text-primary hover:text-primary/75"
                    >
                      <Trash2 size={16} />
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

// Product Form Component
function ProductForm({
  formData,
  setFormData,
  onSubmit,
  onCancel,
  suppliers,
  categories,
  newAttribute,
  setNewAttribute,
  onAddAttribute,
  onRemoveAttribute,
  newTier,
  setNewTier,
  onAddTier,
  onRemoveTier,
  editingId,
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm max-h-[80vh] overflow-y-auto sm:p-6">
      <h3 className="text-lg font-bold mb-6">
        {editingId ? 'Edit Product' : 'Add New Product'}
      </h3>

      <form onSubmit={onSubmit} className="space-y-6">
        {/* Basic Info */}
        <div>
          <h4 className="font-semibold text-gray-900 mb-4">Basic Information</h4>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Product Name*"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
            <Input
              label="Slug*"
              value={formData.slug}
              onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
              required
            />
            <FieldLabel htmlFor="product-category" label="Category">
            <select id="product-category"
              className="px-3 py-2 border border-gray-300 rounded-lg"
              value={formData.category_id}
              onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
              required
            >
              <option value="">Select Category*</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            </FieldLabel>
            <Input
              label="Subcategory"
              value={formData.subcategory}
              onChange={(e) => setFormData({ ...formData, subcategory: e.target.value })}
            />
            <FieldLabel htmlFor="product-supplier" label="Supplier / Brand">
            <select id="product-supplier"
              className="px-3 py-2 border border-gray-300 rounded-lg"
              value={formData.supplier_id}
              onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })}
            >
              <option value="">Select Supplier/Brand</option>
              {suppliers.map((sup) => (
                <option key={sup.id} value={sup.id}>
                  {sup.name} ({sup.company})
                </option>
              ))}
            </select>
            </FieldLabel>
            <Input
              label="Supplier SKU"
              value={formData.supplier_sku}
              onChange={(e) => setFormData({ ...formData, supplier_sku: e.target.value })}
            />
          </div>
        </div>

        {/* Descriptions */}
        <div>
          <h4 className="font-semibold text-gray-900 mb-4">Description</h4>
          <Input
            label="Short Description"
            value={formData.short_description}
            onChange={(e) => setFormData({ ...formData, short_description: e.target.value })}
            className="mb-4"
          />
          <label htmlFor="product-full-description" className="mb-1.5 block text-sm font-medium text-foreground">Full Description</label>
          <textarea id="product-full-description"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            placeholder="Full Description"
            rows="4"
            value={formData.full_description}
            onChange={(e) => setFormData({ ...formData, full_description: e.target.value })}
          />
        </div>

        {/* Pricing Section */}
        <div>
          <h4 className="font-semibold text-gray-900 mb-4">Pricing</h4>
          <div className="grid grid-cols-1 gap-4 mb-4 sm:grid-cols-2">
            <div>
              <label htmlFor="product-pricing-type" className="block text-sm font-medium mb-2">Pricing Type</label>
              <select id="product-pricing-type"
                value={formData.pricing_type}
                onChange={(e) => {
                  setFormData({ ...formData, pricing_type: e.target.value });
                  if (e.target.value === 'tiered') {
                    setFormData(prev => ({ ...prev, base_price: '' }));
                  }

                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              >
                <option value="fixed">Fixed Price</option>
                <option value="tiered">Tiered Pricing</option>
              </select>
            </div>

            {formData.pricing_type === 'fixed' && (
              <Input
                label="Base Price"
                type="number"
                step="0.01"
                value={formData.base_price}
                onChange={(e) => setFormData({ ...formData, base_price: e.target.value })}
              />
            )}
          </div>

          {/* MOQ Toggle */}
          <div className="mb-4 p-3 bg-gray-50 rounded-lg">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.moq_enabled}
                onChange={(e) => setFormData({ ...formData, moq_enabled: e.target.checked })}
              />
              <span className="font-medium">Enable Minimum Order Quantity (MOQ)</span>
            </label>
            {formData.moq_enabled && (
              <Input
                label="MOQ Quantity"
                type="number"
                min="1"
                value={formData.moq_quantity}
                onChange={(e) => setFormData({ ...formData, moq_quantity: parseInt(e.target.value) })}
                className="mt-2"
              />
            )}
          </div>

          {/* Tiered Pricing */}
          {formData.pricing_type === 'tiered' && (
            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <h5 className="font-semibold mb-3">Pricing Tiers</h5>
              <div className="grid grid-cols-1 gap-2 mb-3 sm:grid-cols-3">
                <Input
                  label="Min Qty"
                  type="number"
                  value={newTier.min_qty}
                  onChange={(e) => setNewTier({ ...newTier, min_qty: e.target.value })}
                />
                <Input
                  label="Max Qty (leave blank for unlimited)"
                  type="number"
                  value={newTier.max_qty}
                  onChange={(e) => setNewTier({ ...newTier, max_qty: e.target.value })}
                />
                <Input
                  label="Price"
                  type="number"
                  step="0.01"
                  value={newTier.price}
                  onChange={(e) => setNewTier({ ...newTier, price: e.target.value })}
                />
              </div>
              <Button
                type="button"
                onClick={onAddTier}
                className="bg-blue-600 text-white mb-3 w-full"
              >
                Add Tier
              </Button>
              {formData.pricing_tiers.map((tier, idx) => (
                <div key={idx} className="flex justify-between items-center bg-white p-2 mb-2 rounded">
                  <span>
                    {tier.min_qty}-{tier.max_qty || '∞'}: ₹{tier.price}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveTier(idx)}
                    className="text-primary hover:text-primary/75"
                  >
                    <X size={18} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Inventory */}
        <div>
          <h4 className="font-semibold text-gray-900 mb-4">Inventory</h4>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Stock Quantity"
              type="number"
              value={formData.stock_quantity}
              onChange={(e) => setFormData({ ...formData, stock_quantity: parseInt(e.target.value) })}
            />
            <FieldLabel htmlFor="product-availability" label="Availability">
            <select id="product-availability"
              className="px-3 py-2 border border-gray-300 rounded-lg"
              value={formData.availability}
              onChange={(e) => setFormData({ ...formData, availability: e.target.value })}
            >
              {['In Stock', 'Out of Stock', 'Limited'].map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            </FieldLabel>
          </div>
        </div>

        {/* Attributes (Custom Fields) */}
        <div>
          <h4 className="font-semibold text-gray-900 mb-4">Product Attributes</h4>
          <div className="grid grid-cols-1 gap-2 mb-3 sm:grid-cols-2">
            <Input
              label="Attribute Name"
              placeholder="e.g., Warranty, Material, Size"
              value={newAttribute.name}
              onChange={(e) => setNewAttribute({ ...newAttribute, name: e.target.value })}
            />
            <div className="flex gap-2">
              <Input
                label="Value"
                placeholder="e.g., 2 years, Cotton, Medium"
                value={newAttribute.value}
                onChange={(e) => setNewAttribute({ ...newAttribute, value: e.target.value })}
              />
              <Button
                type="button"
                onClick={onAddAttribute}
                className="bg-green-600 text-white mt-[28px]"
              >
                Add
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            {formData.attributes.map((attr, idx) => (
              <div key={idx} className="flex justify-between items-center bg-gray-50 p-3 rounded">
                <span>
                  <strong>{attr.name}:</strong> {attr.value}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveAttribute(idx)}
                  className="text-primary hover:text-primary/75"
                >
                  <X size={18} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Status */}
        <div className="p-3 bg-gray-50 rounded-lg space-y-3">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.featured}
              onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
            />
            <span>Mark as Featured</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.active}
              onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
            />
            <span>Active</span>
          </label>
        </div>

        {/* Submit */}
        <div className="flex gap-2 pt-4 border-t">
          <Button type="submit" className="bg-green-600 text-white">
            {editingId ? 'Update' : 'Create'} Product
          </Button>
          <Button type="button" onClick={onCancel} variant="outline">
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}

function FieldLabel({ htmlFor, label, children }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-foreground">{label}</label>
      {React.cloneElement(children, { className: `${children.props.className || ""} w-full` })}
    </div>
  );
}
