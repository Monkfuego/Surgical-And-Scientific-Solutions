import React, { useState, useEffect, useMemo } from 'react';
import { MEDIA_BASE_URL, productsAPI, suppliersAPI, categoriesAPI } from './api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Trash2, Edit2, Plus, X, Upload, Package, AlertTriangle, Eye, Image as ImageIcon } from 'lucide-react';
import { toast } from 'react-hot-toast';

const AVAILABILITY_OPTIONS = ['In Stock', 'Out of Stock', 'Limited'];
const PRICING_TYPES = ['fixed', 'tiered'];
const MAX_PRODUCT_IMAGES = 6;
const PRODUCT_IMAGE_WIDTH = 1200;
const PRODUCT_IMAGE_HEIGHT = 900;
const IMAGE_RATIOS = [
  { id: 'product', label: 'Product', ratio: '4:3', width: PRODUCT_IMAGE_WIDTH, height: PRODUCT_IMAGE_HEIGHT },
  { id: 'hero', label: 'Hero', ratio: '8:3', width: 1800, height: 675 },
  { id: 'supply', label: 'Supply range', ratio: '4:3', width: 1200, height: 900 },
];

const getPrimaryImageUrl = (product) => {
  const image = product.image || product.images?.[0]?.image_url || product.images?.[0]?.url || '';
  return image.startsWith('/') ? `${MEDIA_BASE_URL}${image}` : image;
};

const cropProductImage = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onerror = () => reject(new Error('Could not read image'));
  reader.onload = () => {
    const source = new Image();
    source.onerror = () => reject(new Error('Could not load image'));
    source.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = PRODUCT_IMAGE_WIDTH;
      canvas.height = PRODUCT_IMAGE_HEIGHT;
      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error('Image processing is not supported in this browser'));
        return;
      }

      const sourceRatio = source.width / source.height;
      const targetRatio = PRODUCT_IMAGE_WIDTH / PRODUCT_IMAGE_HEIGHT;
      const cropWidth = sourceRatio > targetRatio ? source.height * targetRatio : source.width;
      const cropHeight = sourceRatio > targetRatio ? source.height : source.width / targetRatio;
      const cropX = (source.width - cropWidth) / 2;
      const cropY = (source.height - cropHeight) / 2;

      context.drawImage(source, cropX, cropY, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Could not process image'));
          return;
        }
        resolve(new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' }));
      }, 'image/jpeg', 0.88);
    };
    source.src = String(reader.result);
  };
  reader.readAsDataURL(file);
});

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
    mrp_price: '',
    selling_price: '',
    moq_enabled: false,
    moq_quantity: 1,
    stock_quantity: 0,
    availability: 'In Stock',
    featured: false,
    active: true,
    attributes: [],
    has_variants: false,
    variant_attributes: [],
    variants: [],
    pricing_tiers: [],
  });
  const [newAttribute, setNewAttribute] = useState({ name: '', value: '' });
  const [newTier, setNewTier] = useState({ min_qty: '', max_qty: '', price: '' });
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [savingProduct, setSavingProduct] = useState(false);
  const [selectedImages, setSelectedImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [existingImages, setExistingImages] = useState([]);

  useEffect(() => {
    if (!showForm) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setShowForm(false);
        setEditingId(null);
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [showForm]);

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

  const productStats = useMemo(() => ({
    total: products.length,
    active: products.filter((product) => product.active).length,
    lowStock: products.filter((product) => Number(product.stock_quantity || 0) > 0 && Number(product.stock_quantity || 0) < 10).length,
    outOfStock: products.filter((product) => product.availability === 'Out of Stock' || Number(product.stock_quantity || 0) === 0).length,
  }), [products]);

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
      setSavingProduct(true);
      const submitData = {
        ...formData,
        slug: formData.slug.trim() || formData.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        base_price: formData.base_price ? parseFloat(formData.base_price) : null,
        mrp_price: formData.mrp_price ? parseFloat(formData.mrp_price) : null,
        selling_price: formData.selling_price ? parseFloat(formData.selling_price) : null,
        moq_quantity: Number.isFinite(Number(formData.moq_quantity)) ? Number(formData.moq_quantity) : 1,
        stock_quantity: Number.isFinite(Number(formData.stock_quantity)) ? Number(formData.stock_quantity) : 0,
      };

      let savedProduct;
      if (editingId) {
        const response = await productsAPI.update(editingId, submitData);
        savedProduct = response?.data;
        toast.success('Product updated successfully');
      } else {
        const response = await productsAPI.create(submitData);
        savedProduct = response?.data;
        toast.success('Product created successfully');
      }
      const productId = editingId || savedProduct?.id;
      if (selectedImages.length && productId) {
        setUploadingImages(true);
        setUploadProgress(0);
        await productsAPI.uploadImages(productId, selectedImages, setUploadProgress);
        setUploadingImages(false);
      }
      setSavingProduct(false);
      setShowForm(false);
      setEditingId(null);
      resetForm();
      clearSelectedImages();
      setExistingImages([]);
      fetchData();
    } catch (error) {
      setUploadingImages(false);
      setSavingProduct(false);
      setUploadProgress(0);
      toast.error(error.message || 'Failed to save product');
    }
  };

  const handleEdit = async (product) => {
    let fullProduct = product;
    try {
      const response = await productsAPI.get(product.id);
      if (response?.data) {
        fullProduct = response.data;
      }
    } catch {
      // Fall back to the list-row product if the detail fetch fails
    }
    setFormData({
      name: fullProduct.name,
      slug: fullProduct.slug,
      category_id: fullProduct.category_id || categories.find((category) => category.slug === fullProduct.category)?.id || '',
      supplier_id: fullProduct.supplier?.id || '',
      subcategory: fullProduct.subcategory || '',
      supplier_sku: fullProduct.supplier_sku || '',
      short_description: fullProduct.short_description || '',
      full_description: fullProduct.full_description || '',
      pricing_type: fullProduct.pricing_type || 'fixed',
      base_price: fullProduct.base_price || '',
      mrp_price: fullProduct.mrp_price ?? fullProduct.base_price ?? '',
      selling_price: fullProduct.selling_price ?? fullProduct.base_price ?? '',
      moq_enabled: fullProduct.moq_enabled || false,
      moq_quantity: Number.isFinite(Number(fullProduct.moq_quantity)) ? Number(fullProduct.moq_quantity) : 1,
      stock_quantity: Number.isFinite(Number(fullProduct.stock_quantity)) ? Number(fullProduct.stock_quantity) : 0,
      availability: fullProduct.availability || 'In Stock',
      featured: fullProduct.featured || false,
      active: fullProduct.active !== false,
      attributes: fullProduct.attributes || [],
      has_variants: Boolean(fullProduct.has_variants),
      variant_attributes: fullProduct.variant_attributes || [],
      variants: fullProduct.variants || [],
      pricing_tiers: fullProduct.pricing_tiers || [],
    });
    setEditingId(fullProduct.id);
    clearSelectedImages();
    setExistingImages(fullProduct.images || []);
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
      setUploadProgress(0);
      await productsAPI.uploadImages(productId, files, setUploadProgress);
      toast.success('Images uploaded successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to upload images');
    } finally {
      setUploadingImages(false);
      setUploadProgress(0);
    }
  };

  const clearSelectedImages = () => {
    imagePreviews.forEach((preview) => URL.revokeObjectURL(preview));
    setSelectedImages([]);
    setImagePreviews([]);
  };

  const handleDeleteExistingImage = async (imageId) => {
    if (!editingId) return;
    try {
      await productsAPI.deleteImage(editingId, imageId);
      setExistingImages((current) => current.filter((image) => image.id !== imageId));
      toast.success('Image removed');
    } catch (error) {
      toast.error(error.message || 'Failed to remove image');
    }
  };

  const handleImageSelection = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length) return;

    const availableSlots = MAX_PRODUCT_IMAGES - selectedImages.length;
    if (files.length > availableSlots) {
      toast.error(`You can add up to ${MAX_PRODUCT_IMAGES} images per product`);
    }

    try {
      const croppedImages = await Promise.all(files.slice(0, availableSlots).map(cropProductImage));
      setSelectedImages((current) => [...current, ...croppedImages]);
      setImagePreviews((current) => [...current, ...croppedImages.map((file) => URL.createObjectURL(file))]);
    } catch (error) {
      toast.error(error.message || 'Could not process the selected image');
    }
  };

  const removeSelectedImage = (index) => {
    URL.revokeObjectURL(imagePreviews[index]);
    setSelectedImages((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setImagePreviews((current) => current.filter((_, itemIndex) => itemIndex !== index));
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
      mrp_price: '',
      selling_price: '',
      moq_enabled: false,
      moq_quantity: 1,
      stock_quantity: 0,
      availability: 'In Stock',
      featured: false,
      active: true,
      attributes: [],
      has_variants: false,
      variant_attributes: [],
      variants: [],
      pricing_tiers: [],
    });
  };

  return (
    <div className="space-y-6">
      {/* Header and Filters */}
      <div className="space-y-4">
        <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-end">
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
              clearSelectedImages();
              setExistingImages([]);
              resetForm();
            }}
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90 sm:ml-4 sm:w-auto"
          >
            <Plus size={18} className="mr-2" />
            Add Product
          </Button>
        </div>

        <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
          <MetricCard icon={Package} label="Products shown" value={productStats.total} tone="primary" />
          <MetricCard icon={Eye} label="Active listings" value={productStats.active} tone="emerald" />
          <MetricCard icon={AlertTriangle} label="Low stock" value={productStats.lowStock} tone="amber" />
          <MetricCard icon={Package} label="Needs attention" value={productStats.outOfStock} tone="rose" />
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
              <option key={cat.id || cat.slug} value={cat.slug}>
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
              <option key={sup.id || sup.email || sup.name} value={sup.id}>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-primary/35 p-2 backdrop-blur-[2px] sm:p-6" role="dialog" aria-modal="true" aria-label={editingId ? 'Edit product' : 'Add product'} onClick={(event) => {
          if (event.target === event.currentTarget) {
            setShowForm(false);
            setEditingId(null);
          }
        }}>
          <div className="w-full max-w-6xl" onClick={(event) => event.stopPropagation()}>
            <ProductForm
              formData={formData}
              setFormData={setFormData}
              onSubmit={handleSubmit}
              onCancel={() => {
                setShowForm(false);
                setEditingId(null);
                clearSelectedImages();
                setExistingImages([]);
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
              imagePreviews={imagePreviews}
              onImageSelection={handleImageSelection}
              onRemoveSelectedImage={removeSelectedImage}
              uploadingImages={uploadingImages}
              savingProduct={savingProduct}
              uploadProgress={uploadProgress}
              existingImages={existingImages}
              onDeleteExistingImage={handleDeleteExistingImage}
            />
          </div>
        </div>
      )}

      {/* Products Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
        {loading ? (
          <div className="divide-y divide-border p-2">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="flex animate-pulse items-center gap-3 p-4">
                <div className="h-12 w-12 rounded-lg bg-muted" />
                <div className="space-y-2"><div className="h-3 w-48 rounded bg-muted" /><div className="h-2 w-24 rounded bg-muted" /></div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground">No products found</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-secondary/60">
              <tr>
                <th className="px-4 py-3 text-left">Product</th>
                <th className="px-4 py-3 text-left">Category</th>
                <th className="px-4 py-3 text-left">Supplier</th>
                <th className="px-4 py-3 text-left">Price</th>
                <th className="px-4 py-3 text-left">Inventory</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product, index) => (
                <tr key={product.id} className="animate-fade-up border-b border-border hover:bg-muted/50" style={{ animationDelay: `${Math.min(index, 9) * 35}ms` }}>
                  <td className="px-4 py-3">
                    <div className="flex min-w-[220px] items-center gap-3">
                      {getPrimaryImageUrl(product) ? (
                        <img
                          src={getPrimaryImageUrl(product)}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="h-12 w-12 rounded-lg border border-border object-cover"
                        />
                      ) : (
                        <div className="grid h-12 w-12 place-items-center rounded-lg border border-dashed border-border bg-muted text-muted-foreground"><ImageIcon size={18} /></div>
                      )}
                      <div className="min-w-0"><p className="truncate font-semibold text-primary">{product.name}</p><p className="truncate text-xs text-muted-foreground">{product.supplier_sku || 'No SKU'}</p></div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{product.category_name || product.category || '-'}</td>
                  <td className="px-4 py-3 text-muted-foreground">{product.supplier?.name || '-'}</td>
                  <td className="px-4 py-3">
                    {product.pricing_type === 'fixed'
                      ? `₹${product.base_price}`
                      : 'Tiered'}
                  </td>
                  <td className="px-4 py-3"><span className={Number(product.stock_quantity || 0) < 10 ? 'font-semibold text-rose-700' : 'text-foreground'}>{product.stock_quantity}</span><span className="ml-1 text-xs text-muted-foreground">units</span></td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      product.active ? 'bg-green-100 text-green-800' : 'bg-primary/10 text-primary'
                    }`}>
                      {product.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 flex gap-2">
                    <button title="Edit product"
                      onClick={() => handleEdit(product)}
                      className="text-primary hover:text-accent"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button title="Delete product"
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

function MetricCard({ icon: Icon, label, value, tone }) {
  const tones = {
    primary: 'bg-primary/10 text-primary',
    emerald: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-700',
    rose: 'bg-rose-100 text-rose-700',
  };
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-sm sm:p-4">
      <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg sm:h-10 sm:w-10 ${tones[tone] || tones.primary}`}><Icon size={19} /></div>
      <div className="min-w-0"><p className="line-clamp-2 text-xs font-medium text-muted-foreground">{label}</p><p className="mt-0.5 truncate text-xl font-bold tabular-nums text-primary">{value}</p></div>
    </div>
  );
}

function VariantValueField({ attr, value, onChange }) {
  const options = (attr.values || []).filter(Boolean);
  const isColour = /colou?r/i.test(attr.name || '');
  if (!options.length) {
    return <Input label={attr.name || 'Attribute'} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Enter a value" />;
  }
  return (
    <FieldLabel label={attr.name || 'Attribute'}>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button type="button" key={option} onClick={() => onChange(option)} className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-2 text-xs ${value === option ? 'border-accent bg-accent/15 font-semibold text-primary' : 'border-border bg-background text-foreground/70'}`}>
            {isColour && <span className="h-3 w-3 rounded-full border border-border" style={{ backgroundColor: option.toLowerCase() }} />}
            {option}
          </button>
        ))}
      </div>
    </FieldLabel>
  );
}

function UploadProgress({ value, label }) {
  return (
    <div className="mt-3 rounded-md border border-accent/30 bg-accent/10 p-3">
      <div className="flex items-center justify-between gap-3 text-xs font-semibold text-primary"><span>{label}</span><span>{value}%</span></div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-background"><div className="h-full rounded-full bg-accent transition-[width] duration-200" style={{ width: `${value}%` }} /></div>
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
  imagePreviews,
  onImageSelection,
  onRemoveSelectedImage,
  uploadingImages,
  savingProduct,
  uploadProgress,
  existingImages,
  onDeleteExistingImage,
}) {
  const addVariantAttribute = () => setFormData((current) => ({
    ...current,
    variant_attributes: [...(current.variant_attributes || []), { name: '', values: [] }],
  }));
  const updateVariantAttribute = (index, patch) => setFormData((current) => ({
    ...current,
    variant_attributes: current.variant_attributes.map((item, i) => i === index ? { ...item, ...patch } : item),
  }));
  const removeVariantAttribute = (index) => setFormData((current) => ({
    ...current,
    variant_attributes: current.variant_attributes.filter((_, i) => i !== index),
  }));
  const addVariant = () => setFormData((current) => ({
    ...current,
    variants: [...(current.variants || []), { sku: '', mrp_price: '', selling_price: '', price: '', stock: 0, availability: 'In Stock', image: '', attributes: {} }],
  }));
  const updateVariant = (index, patch) => setFormData((current) => ({
    ...current,
    variants: current.variants.map((item, i) => i === index ? { ...item, ...patch } : item),
  }));
  const removeVariant = (index) => setFormData((current) => ({
    ...current,
    variants: current.variants.filter((_, i) => i !== index),
  }));
  const generateVariants = () => {
    const attributes = (formData.variant_attributes || [])
      .map((attr) => ({
        ...attr,
        name: String(attr.name || '').trim(),
        values: [...new Set((attr.values || []).map((value) => String(value).trim()).filter(Boolean))],
      }))
      .filter((attr) => attr.name && attr.values.length);
    if (!attributes.length) {
      toast.error('Add at least one attribute with a value before generating combinations');
      return;
    }
    const names = attributes.map((attribute) => attribute.name.toLowerCase());
    if (new Set(names).size !== names.length) {
      toast.error('Each variant attribute must have a unique name');
      return;
    }
    const combinations = attributes.reduce((result, attr) => result.flatMap((combination) => attr.values.map((value) => ({ ...combination, [attr.name]: value }))), [{}]);
    const existing = new Map((formData.variants || []).map((variant) => [JSON.stringify(variant.attributes || {}), variant]));
    setFormData((current) => ({
      ...current,
      variants: combinations.map((attributes) => existing.get(JSON.stringify(attributes)) || { sku: '', mrp_price: '', selling_price: '', price: '', stock: 0, availability: 'In Stock', image: '', attributes }),
    }));
  };
  return (
    <div className="flex max-h-[calc(100vh-1rem)] flex-col overflow-hidden rounded-xl border border-border bg-card p-4 shadow-2xl sm:max-h-[calc(100vh-3rem)] sm:p-6">
      <div className="mb-4 flex shrink-0 items-center justify-between gap-4 border-b border-border pb-4">
        <h3 className="text-lg font-bold">
        {editingId ? 'Edit Product' : 'Add New Product'}
        </h3>
        <button type="button" onClick={onCancel} aria-label="Close product form" className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-primary"><X size={20} /></button>
      </div>

      <form onSubmit={onSubmit} className="min-h-0 space-y-6 overflow-y-auto pr-1 sm:pr-2">
        {/* Basic Info */}
        <div>
          <label className="mb-4 flex items-start gap-3 rounded-lg border border-accent/30 bg-accent/10 p-4 text-sm font-semibold text-primary">
            <input type="checkbox" checked={formData.has_variants} onChange={(e) => setFormData({ ...formData, has_variants: e.target.checked, supplier_sku: e.target.checked ? '' : formData.supplier_sku })} />
            <span><span className="block">This product has variants</span><span className="mt-1 block text-xs font-normal text-muted-foreground">Turn this on before defining SKU, price, stock, colour, size, pack size, or any other option combinations.</span></span>
          </label>
          <h4 className="font-semibold text-gray-900 mb-4">Basic Information</h4>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Product Name*"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
            <Input
              label="Slug (optional)"
              value={formData.slug}
              onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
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
                <option key={cat.id || cat.slug} value={cat.id}>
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
                <option key={sup.id || sup.email || sup.name} value={sup.id}>
                  {sup.name} ({sup.company})
                </option>
              ))}
            </select>
            </FieldLabel>
            {!formData.has_variants && <Input
              label="Product SKU"
              value={formData.supplier_sku}
              onChange={(e) => setFormData({ ...formData, supplier_sku: e.target.value })}
            />}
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
            {!formData.has_variants && <div>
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
            </div>}

            {!formData.has_variants ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="MRP" type="number" min="0" step="0.01" value={formData.mrp_price} onChange={(e) => setFormData({ ...formData, mrp_price: e.target.value, base_price: e.target.value })} />
                  <Input label="SSS Price" type="number" min="0" step="0.01" value={formData.selling_price} onChange={(e) => setFormData({ ...formData, selling_price: e.target.value, base_price: e.target.value })} />
                </div>
              ) : (
                <p className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground sm:col-span-2">Prices are defined separately inside each variant combination below.</p>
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
                value={Number.isFinite(formData.moq_quantity) ? formData.moq_quantity : ''}
                onChange={(e) => setFormData({ ...formData, moq_quantity: e.target.value === '' ? '' : Math.max(1, Number(e.target.value)) })}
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
                  label="SSS Price"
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
              <p className="mb-3 text-xs text-blue-800">
                Suggestion: use progressively lower SSS prices for larger quantities, for example 1–9 at the standard price, 10–49 with a small reduction, and 50+ with your best institutional rate. Customers will see the next quantity threshold beside the tier price.
              </p>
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
              value={Number.isFinite(formData.stock_quantity) ? formData.stock_quantity : ''}
              onChange={(e) => setFormData({ ...formData, stock_quantity: e.target.value === '' ? '' : Math.max(0, Number(e.target.value)) })}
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

        {/* Product Images */}
        <div>
          <h4 className="font-semibold text-gray-900 mb-2">Product Images</h4>
          <p className="mb-3 text-sm text-muted-foreground">
            Add up to {MAX_PRODUCT_IMAGES} images. Product cards and detail galleries use a 4:3 ratio (1200 × 900px).
          </p>
          <div className="mb-3 flex flex-wrap gap-2">
            {IMAGE_RATIOS.map((item) => (
              <span key={item.id} className="border border-border bg-muted/40 px-2 py-1 text-xs text-muted-foreground">
                {item.label}: {item.ratio} ({item.width} × {item.height})
              </span>
            ))}
          </div>
          {existingImages.length > 0 && (
            <div className="mb-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Saved images</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {existingImages.map((image, index) => {
                  const imageUrl = image.image_url?.startsWith('/') ? `${MEDIA_BASE_URL}${image.image_url}` : image.image_url;
                  return (
                    <div key={image.id} className="group relative aspect-[4/3] overflow-hidden border border-border bg-muted">
                      <img src={imageUrl} alt={image.alt_text || `Saved product image ${index + 1}`} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => onDeleteExistingImage(image.id)}
                        className="absolute right-1 top-1 bg-background/90 p-1 text-primary opacity-0 transition-opacity group-hover:opacity-100"
                        aria-label={`Remove saved image ${index + 1}`}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          <label htmlFor="product-images" className="flex cursor-pointer items-center justify-center gap-2 border border-dashed border-primary/40 bg-primary/5 px-4 py-6 text-sm font-medium text-primary hover:bg-primary/10">
            <Upload size={18} />
            {uploadingImages ? 'Uploading images...' : 'Choose product images'}
            <input
              id="product-images"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={onImageSelection}
              onClick={(event) => event.stopPropagation()}
              disabled={uploadingImages || imagePreviews.length >= MAX_PRODUCT_IMAGES}
              className="sr-only"
            />
          </label>
          {imagePreviews.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {imagePreviews.map((preview, index) => (
                <div key={preview} className="group relative aspect-[4/3] overflow-hidden border border-border bg-muted">
                  <img src={preview} alt={`Product preview ${index + 1}`} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => onRemoveSelectedImage(index)}
                    className="absolute right-1 top-1 bg-background/90 p-1 text-primary opacity-0 transition-opacity group-hover:opacity-100"
                    aria-label={`Remove image ${index + 1}`}
                  >
                    <X size={14} />
                  </button>
                  {index === 0 && (
                    <span className="absolute bottom-0 left-0 bg-background/90 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-primary">
                      Primary
                    </span>
                  )}
                  {uploadingImages && <UploadProgress value={uploadProgress} label="Uploading product images" />}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Attributes (Custom Fields) */}
        <div className="rounded-lg border border-border bg-muted/30 p-4">
          {formData.has_variants && (
            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between"><h4 className="font-semibold">Variant attributes</h4><Button type="button" onClick={addVariantAttribute}>Add attribute</Button></div>
              {(formData.variant_attributes || []).map((attr, index) => (
                <div key={index} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                  <Input label="Attribute name" value={attr.name} onChange={(e) => updateVariantAttribute(index, { name: e.target.value })} placeholder="Size, Finish, Pack" />
                  <Input label="Values (comma separated)" value={(attr.values || []).join(', ')} onChange={(e) => updateVariantAttribute(index, { values: e.target.value.split(',').map((value) => value.trim()) })} />
                  <button type="button" onClick={() => removeVariantAttribute(index)} className="mb-0.5 inline-flex h-10 items-center justify-center rounded-md px-3 text-primary hover:bg-muted" aria-label={`Remove ${attr.name || 'variant attribute'}`}>
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-semibold">Variant combinations</h4><div className="flex gap-2"><Button type="button" onClick={generateVariants} className="bg-accent text-primary hover:bg-accent/90">Generate combinations</Button><Button type="button" onClick={addVariant}>Add custom variant</Button></div></div>
              <p className="text-xs text-muted-foreground">Define options such as Size = Small, Medium and Colour = Red, Green, Blue, then generate every combination. You can still edit or remove individual combinations.</p>
              {(formData.variants || []).map((variant, index) => (
                <div key={index} className="rounded border border-border bg-background p-3">
                  <div className="mb-2 flex justify-end">
                    <button type="button" onClick={() => removeVariant(index)} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-accent" aria-label={`Remove variant ${index + 1}`}>
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-6">
                    <Input label="SKU" value={variant.sku} onChange={(e) => updateVariant(index, { sku: e.target.value })} />
                    <Input label="MRP" type="number" min="0" step="0.01" value={variant.mrp_price ?? ''} onChange={(e) => updateVariant(index, { mrp_price: e.target.value, mrp: e.target.value })} />
                    <Input label="SSS Price" type="number" min="0" step="0.01" value={variant.selling_price ?? variant.price ?? ''} onChange={(e) => updateVariant(index, { selling_price: e.target.value, price: e.target.value })} />
                    <Input label="Stock" type="number" value={variant.stock} onChange={(e) => updateVariant(index, { stock: e.target.value })} />
                    <FieldLabel htmlFor={`variant-availability-${index}`} label="Availability"><select id={`variant-availability-${index}`} value={variant.availability} onChange={(e) => updateVariant(index, { availability: e.target.value })}><option>In Stock</option><option>Out of Stock</option><option>Limited</option></select></FieldLabel>
                    <Input label="Image URL (optional)" value={variant.image} onChange={(e) => updateVariant(index, { image: e.target.value })} />
                  </div>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {(formData.variant_attributes || []).map((attr) => <VariantValueField key={attr.name || `attribute-${index}`} attr={attr} value={variant.attributes?.[attr.name] || ''} onChange={(value) => updateVariant(index, { attributes: { ...(variant.attributes || {}), [attr.name]: value } })} />)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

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
          <Button type="submit" disabled={savingProduct} className="bg-green-600 text-white disabled:cursor-wait disabled:opacity-70">
            {savingProduct ? (uploadingImages ? `Uploading images (${uploadProgress}%)` : 'Saving product...') : `${editingId ? 'Update' : 'Create'} Product`}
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
