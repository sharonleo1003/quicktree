import React from 'react';
import { motion } from 'motion/react';
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Calendar, 
  Package, 
  ChevronRight, 
  LogOut, 
  ShieldCheck, 
  Settings,
  CreditCard,
  Bell
} from 'lucide-react';
import { User as SupabaseUser } from '@supabase/supabase-js';
import { supabase } from '../supabaseClient';

interface UserDashboardProps {
  user: SupabaseUser;
  orders: any[];
  onViewOrders: () => void;
  onClose: () => void;
}

export default function UserDashboard({ user, orders, onViewOrders, onClose }: UserDashboardProps) {
  const handleLogout = () => {
    supabase.auth.signOut();
    onClose();
  };

  const stats = [
    { label: 'Total Orders', value: orders.length, icon: Package, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Active Orders', value: orders.filter(o => o.status !== 'Delivered').length, icon: Calendar, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Saved Places', value: 3, icon: MapPin, color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row gap-8">
        {/* Sidebar / Profile Info */}
        <div className="w-full md:w-1/3 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8 text-center">
            <div className="relative inline-block mb-4">
              <div className="w-24 h-24 bg-brand-primary/10 rounded-full flex items-center justify-center text-brand-primary mx-auto">
                {user.user_metadata?.avatar_url || user.user_metadata?.photoURL ? (
                  <img src={user.user_metadata?.avatar_url || user.user_metadata?.photoURL} alt={user.user_metadata?.full_name || 'User'} className="w-full h-full rounded-full object-cover" />
                ) : (
                  <User size={48} />
                )}
              </div>
              <div className="absolute bottom-0 right-0 w-8 h-8 bg-white border-2 border-slate-50 rounded-full flex items-center justify-center text-brand-primary shadow-sm">
                <ShieldCheck size={16} />
              </div>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-1">{user.user_metadata?.full_name || 'QuickTree User'}</h2>
            <p className="text-sm text-slate-500 mb-6">Member since {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'recently'}</p>
            
            <div className="space-y-3 text-left">
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                <Mail size={18} className="text-slate-400" />
                <div className="overflow-hidden">
                  <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Email</p>
                  <p className="text-sm font-bold text-slate-700 truncate">{user.email || 'Not provided'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                <Phone size={18} className="text-slate-400" />
                <div>
                  <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Phone</p>
                  <p className="text-sm font-bold text-slate-700">{user.phone || 'Not provided'}</p>
                </div>
              </div>
            </div>

            <button 
              onClick={handleLogout}
              className="w-full mt-8 py-3 flex items-center justify-center gap-2 text-red-500 font-bold hover:bg-red-50 rounded-xl transition-colors"
            >
              <LogOut size={18} />
              Sign Out
            </button>
          </div>

          <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-xl shadow-slate-200">
            <h3 className="font-bold mb-4 flex items-center gap-2">
              <Settings size={18} className="text-brand-primary" />
              Account Settings
            </h3>
            <div className="space-y-4">
              <button className="w-full flex items-center justify-between text-sm hover:text-brand-primary transition-colors">
                <span>Notification Preferences</span>
                <ChevronRight size={16} />
              </button>
              <button className="w-full flex items-center justify-between text-sm hover:text-brand-primary transition-colors">
                <span>Payment Methods</span>
                <ChevronRight size={16} />
              </button>
              <button className="w-full flex items-center justify-between text-sm hover:text-brand-primary transition-colors">
                <span>Privacy & Security</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 space-y-8">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {stats.map((stat, idx) => (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                key={stat.label} 
                className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm"
              >
                <div className={`w-12 h-12 ${stat.bg} ${stat.color} rounded-2xl flex items-center justify-center mb-4`}>
                  <stat.icon size={24} />
                </div>
                <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                <p className="text-sm text-slate-500">{stat.label}</p>
              </motion.div>
            ))}
          </div>

          {/* Recent Orders Preview */}
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-900">Recent Activity</h3>
              <button onClick={onViewOrders} className="text-sm font-bold text-brand-primary hover:underline">View All</button>
            </div>
            <div className="p-6">
              {orders.length > 0 ? (
                <div className="space-y-4">
                  {orders.slice(0, 3).map((order) => (
                    <div key={order.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-brand-primary shadow-sm">
                          <Package size={24} />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{order.restaurantName}</p>
                          <p className="text-xs text-slate-500">{new Date(order.created_at).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-brand-primary">₹{order.total.toFixed(2)}</p>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 bg-green-100 text-green-700 rounded-full">
                          {order.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-slate-400 mb-4">No orders yet</p>
                  <button onClick={onClose} className="px-6 py-2 bg-brand-primary text-white font-bold rounded-xl">Order Now</button>
                </div>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button className="p-6 bg-white rounded-3xl border border-slate-100 shadow-sm hover:border-brand-primary transition-all text-left group">
              <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <CreditCard size={20} />
              </div>
              <h4 className="font-bold text-slate-900 mb-1">Payment Methods</h4>
              <p className="text-xs text-slate-500">Manage your cards and UPI IDs</p>
            </button>
            <button className="p-6 bg-white rounded-3xl border border-slate-100 shadow-sm hover:border-brand-primary transition-all text-left group">
              <div className="w-10 h-10 bg-orange-50 text-orange-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Bell size={20} />
              </div>
              <h4 className="font-bold text-slate-900 mb-1">Notifications</h4>
              <p className="text-xs text-slate-500">Stay updated on your deliveries</p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
