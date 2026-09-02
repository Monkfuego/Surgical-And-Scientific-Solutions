import React, { useState, useEffect } from 'react';
import { productsAPI, categoriesAPI, suppliersAPI } from '../api';
import { Package, Users, MessageSquare, TrendingUp } from 'lucide-react';

export function Dashboard() {
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalSuppliers: 0,
    totalCategories: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [products, suppliers, categories] = await Promise.all([
          productsAPI.getAll({ limit: 1 }),
          suppliersAPI.getAll(1, 1),
          categoriesAPI.getAll(),
        ]);
        
        setStats({
          totalProducts: products.data.pagination?.total || 0,
          totalSuppliers: suppliers.data.pagination?.total || 0,
          totalCategories: categories.data?.length || 0,
        });
      } catch (error) {
        console.error('Failed to fetch stats:', error);
      }
    };

    fetchStats();
  }, []);

  const statCards = [
    {
      title: 'Total Products',
      value: stats.totalProducts,
      icon: Package,
      color: 'blue',
    },
    {
      title: 'Total Suppliers',
      value: stats.totalSuppliers,
      icon: TrendingUp,
      color: 'green',
    },
    {
      title: 'Total Categories',
      value: stats.totalCategories,
      icon: Users,
      color: 'purple',
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">Welcome to Admin Panel</h1>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-6">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          const colorClasses = {
            blue: 'bg-blue-50 text-blue-600',
            green: 'bg-green-50 text-green-600',
            purple: 'bg-purple-50 text-purple-600',
          };

          return (
            <div key={idx} className="bg-white p-6 rounded-lg border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm font-medium">{card.title}</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{card.value}</p>
                </div>
                <div className={`p-4 rounded-lg ${colorClasses[card.color]}`}>
                  <Icon size={24} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="bg-white p-6 rounded-lg border border-gray-200">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Start</h2>
        <div className="grid grid-cols-3 gap-4">
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200 text-center cursor-pointer hover:shadow-md transition">
            <Package className="mx-auto mb-2 text-blue-600" size={24} />
            <p className="font-semibold text-gray-900">Add Products</p>
            <p className="text-sm text-gray-600 mt-1">Create and manage your products</p>
          </div>
          <div className="p-4 bg-green-50 rounded-lg border border-green-200 text-center cursor-pointer hover:shadow-md transition">
            <TrendingUp className="mx-auto mb-2 text-green-600" size={24} />
            <p className="font-semibold text-gray-900">Manage Suppliers</p>
            <p className="text-sm text-gray-600 mt-1">Track brands and suppliers</p>
          </div>
          <div className="p-4 bg-purple-50 rounded-lg border border-purple-200 text-center cursor-pointer hover:shadow-md transition">
            <MessageSquare className="mx-auto mb-2 text-purple-600" size={24} />
            <p className="font-semibold text-gray-900">View Enquiries</p>
            <p className="text-sm text-gray-600 mt-1">Check customer enquiries</p>
          </div>
        </div>
      </div>

      {/* Features Info */}
      <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
        <h2 className="text-xl font-bold text-blue-900 mb-4">Features Available</h2>
        <ul className="grid grid-cols-2 gap-4 text-blue-800">
          <li>✓ Flexible product pricing (fixed or tiered)</li>
          <li>✓ Minimum Order Quantity (MOQ) toggle</li>
          <li>✓ Custom product attributes</li>
          <li>✓ Multiple product images</li>
          <li>✓ Supplier/Brand filtering</li>
          <li>✓ Advanced search functionality</li>
          <li>✓ Inventory management</li>
          <li>✓ Featured products toggle</li>
        </ul>
      </div>
    </div>
  );
}
