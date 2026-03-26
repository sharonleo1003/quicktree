import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Star, 
  Clock, 
  MapPin, 
  Search, 
  ShoppingCart, 
  Utensils, 
  TrendingUp, 
  X, 
  Plus, 
  Minus,
  ArrowRight,
  Zap,
  User,
  LogOut,
  Package,
  ChevronRight,
  Loader2
} from 'lucide-react';
import { supabase } from './supabaseClient';
import { User as SupabaseUser } from '@supabase/supabase-js';
import { TOY_DATA, predictETA, Restaurant, MenuItem, CartItem } from './constants';
import AuthModal from './components/AuthModal';
import OrderTracking from './components/OrderTracking';
import ReviewSection from './components/ReviewSection';
import InquiryForm from './components/InquiryForm';
import SmartAssistant from './components/SmartAssistant';
import LiveETAProgress from './components/LiveETAProgress';
import PaymentModal from './components/PaymentModal';
import UserDashboard from './components/UserDashboard';

export default function App() {
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeRestaurant, setActiveRestaurant] = useState<Restaurant | null>(null);
  const [traffic, setTraffic] = useState<'low' | 'medium' | 'high'>('medium');
  const [weather, setWeather] = useState<string>('sunny');
  const [orders, setOrders] = useState<any[]>([]);
  const [view, setView] = useState<'home' | 'orders' | 'dashboard'>('home');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [restaurantRatings, setRestaurantRatings] = useState<Record<string, { avg: number; count: number }>>({});
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationName, setLocationName] = useState<string>('Detecting location...');
  const [sortBy, setSortBy] = useState<'eta' | 'distance'>('eta');
  const [selectedItemForSuggestions, setSelectedItemForSuggestions] = useState<{ item: MenuItem; restaurant: Restaurant } | null>(null);
  const [justAddedItem, setJustAddedItem] = useState<{ item: MenuItem; restaurant: Restaurant } | null>(null);

  const fetchAddress = async (lat: number, lng: number) => {
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
      const data = await response.json();
      // Get a shorter version of the address
      const address = data.address;
      const shortAddress = address.road || address.suburb || address.city || address.town || data.display_name.split(',')[0];
      setLocationName(shortAddress);
    } catch (error) {
      setLocationName(`${lat.toFixed(4)}, ${lng.toFixed(4)}`);
    }
  };

  useEffect(() => {
    // Detect location on mount
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation({ lat: latitude, lng: longitude });
          fetchAddress(latitude, longitude);
        },
        (error) => {
          console.error('Error detecting location:', error);
          setLocationName('Location access denied');
        }
      );
    } else {
      setLocationName('Geolocation not supported');
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        // Fetch orders from Supabase if needed
        setOrders([]);
      } else {
        setOrders([]);
      }
    });

    // Fetch initial reviews to calculate ratings
    const fetchInitialRatings = async () => {
      const { data, error } = await supabase.from('reviews').select('restaurantId, rating');
      if (error) {
        console.error(error);
        return;
      }
      
      const ratings: Record<string, { sum: number; count: number }> = {};
      data.forEach(item => {
        if (!ratings[item.restaurantId]) {
          ratings[item.restaurantId] = { sum: 0, count: 0 };
        }
        ratings[item.restaurantId].sum += item.rating;
        ratings[item.restaurantId].count += 1;
      });

      const finalRatings: Record<string, { avg: number; count: number }> = {};
      Object.entries(ratings).forEach(([id, data]) => {
        finalRatings[id] = {
          avg: Number((data.sum / data.count).toFixed(1)),
          count: data.count
        };
      });
      setRestaurantRatings(finalRatings);
    };

    fetchInitialRatings();

    const reviewsChannel = supabase
      .channel('reviews-all')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reviews' }, () => {
        fetchInitialRatings();
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
      supabase.removeChannel(reviewsChannel);
    };
  }, []);

  // Order Status Simulation
  useEffect(() => {
    if (!user || orders.length === 0) return;

    const interval = setInterval(async () => {
      const activeOrders = orders.filter(o => o.status !== 'Delivered');
      if (activeOrders.length === 0) return;

      for (const order of activeOrders) {
        let nextStatus = order.status;
        const now = Date.now();
        const created = order.createdAt.toMillis();
        const elapsed = (now - created) / 1000; // seconds

        if (order.status === 'Order Received' && elapsed > 10) {
          nextStatus = 'Preparing';
        } else if (order.status === 'Preparing' && elapsed > 30) {
          nextStatus = 'Out for Delivery';
        } else if (order.status === 'Out for Delivery' && elapsed > 60) {
          nextStatus = 'Delivered';
        }

        const updates: any = { status: nextStatus };
        
        // Simulate driver moving if out for delivery
        if (nextStatus === 'Out for Delivery') {
          const progress = Math.min(1, (elapsed - 30) / 30); // 30s to deliver
          const start = order.restaurantLocation || { lat: 12.9716, lng: 77.5946 };
          const end = order.userLocation || { lat: 12.9816, lng: 77.6046 };
          
          updates.driverLocation = {
            lat: start.lat + (end.lat - start.lat) * progress,
            lng: start.lng + (end.lng - start.lng) * progress
          };
          
          // Update ETA based on progress
          updates.eta = Math.max(1, Math.round(order.eta * (1 - progress)));
        } else if (nextStatus === 'Delivered') {
          updates.eta = 0;
          updates.driverLocation = order.userLocation;
        }

        if (nextStatus !== order.status || updates.driverLocation) {
          try {
            const { error } = await supabase.from('orders').update(updates).eq('id', order.id);
            if (error) throw error;
          } catch (err) {
            console.error('Failed to update order status:', err);
          }
        }
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [user, orders]);

  const categories = ['All', 'Healthy', 'Burgers', 'Indian', 'Italian', 'Main', 'Sides', 'Drinks'];

  const formatArrivalTime = (minutes: number) => {
    const arrivalDate = new Date();
    arrivalDate.setMinutes(arrivalDate.getMinutes() + minutes);
    return arrivalDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const relatedSuggestions = useMemo(() => {
    if (!selectedItemForSuggestions) return [];
    const { item, restaurant: currentRes } = selectedItemForSuggestions;
    const currentEta = predictETA(currentRes.distance, currentRes.basePrepTime, traffic, weather);
    const results: { restaurant: Restaurant; item: MenuItem; eta: number }[] = [];
    
    TOY_DATA.forEach(res => {
      if (res.id === currentRes.id) return;
      
      // Find the same food item by name first (ignoring restaurant prefix)
      const dishName = item.name.replace(currentRes.name, '').trim();
      let related = res.menu.find(m => m.name.toLowerCase().includes(dishName.toLowerCase()));
      
      // Fallback to same category if exact name not found
      if (!related) {
        related = res.menu.find(m => m.category === item.category);
      }

      if (related) {
        const eta = predictETA(res.distance, res.basePrepTime, traffic, weather);
        // Only suggest if it's actually quicker or at least competitive
        if (eta < currentEta) {
          results.push({ restaurant: res, item: related, eta });
        }
      }
    });
    
    return results.sort((a, b) => a.eta - b.eta).slice(0, 5);
  }, [selectedItemForSuggestions, traffic, weather]);

  const filteredRestaurants = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return TOY_DATA
      .filter(r => {
        const matchesName = r.name.toLowerCase().includes(query);
        const matchesCuisine = r.cuisine.toLowerCase().includes(query);
        const matchesMenu = r.menu.some(m => m.name.toLowerCase().includes(query));
        const matchesCategory = selectedCategory === 'All' || 
                               r.cuisine.includes(selectedCategory) || 
                               r.menu.some(m => m.category === selectedCategory);
        
        return (matchesName || matchesCuisine || matchesMenu) && matchesCategory;
      })
      .sort((a, b) => {
        if (sortBy === 'distance') return a.distance - b.distance;
        const etaA = predictETA(a.distance, a.basePrepTime, traffic, weather);
        const etaB = predictETA(b.distance, b.basePrepTime, traffic, weather);
        return etaA - etaB;
      });
  }, [searchQuery, selectedCategory, traffic, weather, sortBy]);

  const addToCart = (item: MenuItem, restaurant: Restaurant) => {
    const eta = predictETA(restaurant.distance, restaurant.basePrepTime, traffic, weather);
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id && i.restaurantName === restaurant.name);
      if (existing) {
        return prev.map(i => i.id === item.id && i.restaurantName === restaurant.name 
          ? { ...i, quantity: i.quantity + 1 } 
          : i
        );
      }
      return [...prev, { ...item, restaurantName: restaurant.name, eta, quantity: 1 }];
    });
    setJustAddedItem({ item, restaurant });
    setSelectedItemForSuggestions({ item, restaurant });
    setTimeout(() => setJustAddedItem(null), 4000);
  };

  const removeFromCart = (id: string, restaurantName: string) => {
    setCart(prev => prev.filter(i => !(i.id === id && i.restaurantName === restaurantName)));
  };

  const updateQuantity = (id: string, restaurantName: string, delta: number) => {
    setCart(prev => prev.map(i => 
      i.id === id && i.restaurantName === restaurantName 
        ? { ...i, quantity: Math.max(1, i.quantity + delta) } 
        : i
    ));
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const cartMaxEta = useMemo(() => {
    if (cart.length === 0) return 0;
    const etas = cart.map(item => {
      const restaurant = TOY_DATA.find(r => r.name === item.restaurantName);
      if (!restaurant) return item.eta;
      return predictETA(restaurant.distance, restaurant.basePrepTime, traffic, weather);
    });
    return Math.max(...etas);
  }, [cart, traffic, weather]);

  const handlePlaceOrder = async () => {
    if (!user) return setIsAuthModalOpen(true);
    setIsPaymentModalOpen(true);
  };

  const completeOrderPlacement = async (paymentMethod: string) => {
    setIsPlacingOrder(true);
    try {
      const restaurant = TOY_DATA.find(r => r.name === cart[0].restaurantName);
      
      // Use detected user location or fallback to toy coordinates
      const dest = userLocation || { lat: 12.9816, lng: 77.6046 };
      // Toy coordinates for restaurant (in a real app, these would be in the restaurant data)
      const origin = { lat: 12.9716, lng: 77.5946 };

      const { error } = await supabase.from('orders').insert({
        userId: user.id,
        restaurantId: restaurant?.id || 'unknown',
        restaurantName: cart[0].restaurantName,
        cuisine: restaurant?.cuisine || 'Default',
        items: cart,
        total: cartTotal + 40,
        status: 'Order Received',
        eta: cartMaxEta,
        restaurantLocation: origin,
        userLocation: dest,
        driverLocation: origin, // Start at restaurant
        paymentMethod,
        paymentStatus: 'Paid'
      });

      if (error) throw error;
      setCart([]);
      setIsCartOpen(false);
      setView('orders');
    } catch (err) {
      console.error(err);
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const suggestions = useMemo(() => {
    const allItems: { item: MenuItem; restaurant: Restaurant; eta: number }[] = [];
    const query = searchQuery.toLowerCase();

    TOY_DATA.forEach(r => {
      r.menu.forEach(m => {
        const matchesQuery = !query || 
                            m.name.toLowerCase().includes(query) || 
                            r.name.toLowerCase().includes(query) || 
                            r.cuisine.toLowerCase().includes(query);
        
        if (matchesQuery) {
          allItems.push({ item: m, restaurant: r, eta: predictETA(r.distance, r.basePrepTime, traffic, weather) });
        }
      });
    });

    const grouped: Record<string, typeof allItems[0]> = {};
    allItems.forEach(entry => {
      if (!grouped[entry.item.name] || entry.eta < grouped[entry.item.name].eta) {
        grouped[entry.item.name] = entry;
      }
    });

    return Object.values(grouped).sort((a, b) => a.eta - b.eta).slice(0, 4);
  }, [traffic, weather, searchQuery]);

  return (
    <div className="min-h-screen bg-slate-50">
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
      
      {/* Navbar */}
      <nav className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => { setView('home'); setActiveRestaurant(null); }}>
              <div className="w-10 h-10 bg-brand-primary rounded-xl flex items-center justify-center text-white shadow-lg shadow-green-200">
                <Zap size={24} fill="currentColor" />
              </div>
              <span className="text-2xl font-bold tracking-tight text-slate-900">QUICK<span className="text-brand-primary">TREE</span></span>
            </div>

            <div className="flex-1 max-w-xl mx-4 md:mx-8">
              <div className="relative w-full group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand-primary transition-colors" size={20} />
                <input 
                  type="text" 
                  placeholder="Search for food, hotels, or cuisines..."
                  className="w-full pl-12 pr-10 py-3 bg-slate-100 border-2 border-transparent rounded-2xl focus:bg-white focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all outline-none text-slate-900 font-medium"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-200 rounded-full text-slate-400 transition-colors"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4">
              {user ? (
                <div className="flex items-center gap-4">
                  <button onClick={() => setView('orders')} className={`p-2 transition-colors ${view === 'orders' ? 'text-brand-primary' : 'text-slate-600 hover:text-brand-primary'}`}>
                    <Package size={24} />
                  </button>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => setView('dashboard')}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${view === 'dashboard' ? 'bg-brand-primary text-white shadow-lg' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                    >
                      <User size={18} />
                    </button>
                    <button onClick={() => supabase.auth.signOut()} className="text-slate-400 hover:text-red-500 transition-colors">
                      <LogOut size={18} />
                    </button>
                  </div>
                </div>
              ) : (
                <button 
                  onClick={() => setIsAuthModalOpen(true)}
                  className="px-4 py-2 bg-slate-900 text-white text-sm font-bold rounded-full hover:bg-slate-800 transition-all"
                >
                  Sign In
                </button>
              )}
              
              <button 
                onClick={() => setIsCartOpen(true)}
                className="relative p-2 text-slate-600 hover:text-brand-primary transition-colors"
              >
                <ShoppingCart size={24} />
                {cart.length > 0 && (
                  <span className="absolute top-0 right-0 w-5 h-5 bg-brand-secondary text-white text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-white">
                    {cart.reduce((sum, item) => sum + item.quantity, 0)}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </nav>

      <PaymentModal 
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        onSuccess={completeOrderPlacement}
        amount={cartTotal + 40}
      />

      {/* Location Bar */}
      <div className="bg-brand-primary/5 border-b border-brand-primary/10 py-2 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-600 text-sm">
            <MapPin size={16} className="text-brand-primary" />
            <span className="font-medium">Deliver to:</span>
            <span className="text-slate-900 font-bold">{locationName}</span>
          </div>
          <button 
            onClick={() => {
              setLocationName('Detecting...');
              navigator.geolocation.getCurrentPosition(
                (pos) => fetchAddress(pos.coords.latitude, pos.coords.longitude),
                () => setLocationName('Access denied')
              );
            }}
            className="text-xs font-bold text-brand-primary hover:underline"
          >
            Refresh Location
          </button>
        </div>

        {/* Just Added Dropdown */}
        <AnimatePresence>
          {justAddedItem && (
            <motion.div 
              initial={{ opacity: 0, y: -20, scale: 0.9 }} 
              animate={{ opacity: 1, y: 0, scale: 1 }} 
              exit={{ opacity: 0, y: -20, scale: 0.9 }}
              className="fixed top-20 left-1/2 -translate-x-1/2 w-full max-w-sm z-[100] px-4 pointer-events-none"
            >
              <div className="bg-white rounded-2xl shadow-2xl border border-brand-primary/20 p-4 flex items-center gap-4 pointer-events-auto">
                <div className="w-12 h-12 bg-brand-primary/10 rounded-xl flex items-center justify-center text-brand-primary">
                  <Zap size={24} fill="currentColor" />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-bold text-slate-900">Added to Cart!</h4>
                  <p className="text-xs text-slate-500 line-clamp-1">{justAddedItem.item.name} from {justAddedItem.restaurant.name}</p>
                </div>
                <button 
                  onClick={() => {
                    setIsCartOpen(true);
                    setJustAddedItem(null);
                  }}
                  className="px-3 py-1.5 bg-brand-primary text-white text-xs font-bold rounded-lg hover:bg-green-600 transition-colors"
                >
                  View Cart
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          {view === 'dashboard' && user ? (
            <motion.div key="dashboard-view" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
              <UserDashboard 
                user={user} 
                orders={orders} 
                onViewOrders={() => setView('orders')} 
                onClose={() => setView('home')} 
              />
            </motion.div>
          ) : view === 'orders' ? (
            <motion.div key="orders-view" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-3xl font-bold text-slate-900">My Orders</h2>
                <button onClick={() => setView('home')} className="text-brand-primary font-bold flex items-center gap-2">
                  Back to Menu <ChevronRight size={20} />
                </button>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {orders.length === 0 ? (
                  <div className="col-span-full py-20 text-center bg-white rounded-3xl border border-dashed border-slate-200">
                    <Package size={48} className="mx-auto text-slate-200 mb-4" />
                    <p className="text-slate-500">No orders yet. Time to eat!</p>
                  </div>
                ) : (
                  orders.map(order => (
                    <div key={order.id} className="space-y-6">
                      {order.status !== 'Delivered' && (
                        <LiveETAProgress 
                          orderId={order.id}
                          origin={order.restaurantLocation}
                          destination={order.userLocation}
                          category={order.cuisine}
                        />
                      )}
                      <OrderTracking order={order} />
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          ) : !activeRestaurant ? (
            <motion.div key="home" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
              {/* Hero Section */}
              <section className="relative rounded-3xl overflow-hidden bg-slate-900 text-white mb-12">
                <div className="absolute inset-0 opacity-40">
                  <img src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80&w=1920" alt="Hero" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-slate-900/60 to-transparent" />
                </div>
                <div className="relative px-8 py-16 md:py-24 max-w-2xl">
                  <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
                    <span className="inline-block px-3 py-1 bg-brand-primary/20 text-brand-primary rounded-full text-sm font-semibold mb-4 border border-brand-primary/30">Find Local Flavors</span>
                    <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">What's your <br /><span className="text-brand-primary italic">favorite cuisine?</span></h1>
                    <p className="text-lg text-slate-300 mb-8 max-w-lg">Enter your favorite cuisine below to discover the best local restaurants around you, delivered in record time.</p>
                    
                    <div className="relative max-w-md mb-8">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                      <input 
                        type="text" 
                        placeholder="e.g. Italian, Sushi, Burgers..."
                        className="w-full pl-12 pr-4 py-4 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl text-white placeholder:text-slate-400 focus:bg-white focus:text-slate-900 focus:ring-4 focus:ring-brand-primary/20 transition-all outline-none font-medium"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>

                    <div className="flex flex-wrap gap-3">
                      {['Italian', 'Burgers', 'Indian', 'Healthy'].map(cuisine => (
                        <button 
                          key={cuisine}
                          onClick={() => setSearchQuery(cuisine)}
                          className="px-4 py-2 bg-white/5 hover:bg-white/20 border border-white/10 rounded-full text-sm font-bold transition-all"
                        >
                          {cuisine}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                </div>
              </section>

              {/* Nearby Spotlight */}
              {filteredRestaurants.length > 0 && (
                <section className="mb-12">
                  <div className="flex items-center gap-2 mb-6">
                    <div className="p-2 bg-brand-primary/10 text-brand-primary rounded-lg">
                      <MapPin size={20} />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-900">Nearby You</h2>
                  </div>
                  <div 
                    className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-xl transition-all cursor-pointer flex flex-col md:flex-row gap-8 items-center"
                    onClick={() => setActiveRestaurant(filteredRestaurants.sort((a,b) => a.distance - b.distance)[0])}
                  >
                    <div className="w-full md:w-1/3 h-48 rounded-2xl overflow-hidden">
                      <img 
                        src={filteredRestaurants.sort((a,b) => a.distance - b.distance)[0].image} 
                        alt="Nearby" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="flex-1 text-center md:text-left">
                      <span className="inline-block px-3 py-1 bg-brand-primary/10 text-brand-primary rounded-full text-xs font-bold mb-3 uppercase tracking-wider">Closest to you</span>
                      <h3 className="text-2xl font-bold text-slate-900 mb-2">{filteredRestaurants.sort((a,b) => a.distance - b.distance)[0].name}</h3>
                      <p className="text-slate-500 mb-4">Just {filteredRestaurants.sort((a,b) => a.distance - b.distance)[0].distance} km away. Perfect for a quick bite!</p>
                      <div className="flex flex-wrap justify-center md:justify-start gap-4">
                        <div className="flex items-center gap-1 text-sm font-bold text-slate-700">
                          <Star size={16} className="text-yellow-400 fill-yellow-400" />
                          {filteredRestaurants.sort((a,b) => a.distance - b.distance)[0].rating}
                        </div>
                        <div className="flex items-center gap-1 text-sm font-bold text-brand-primary">
                          <Clock size={16} />
                          {predictETA(filteredRestaurants.sort((a,b) => a.distance - b.distance)[0].distance, filteredRestaurants.sort((a,b) => a.distance - b.distance)[0].basePrepTime, traffic, weather)} min
                        </div>
                      </div>
                    </div>
                    <button className="px-8 py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-brand-primary transition-all">
                      View Menu
                    </button>
                  </div>
                </section>
              )}

              {/* Nearby Hotels Section */}
              <section className="mb-12">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900">Nearby Hotels</h2>
                    <p className="text-slate-500">Predicted arrival time for your location</p>
                  </div>
                  <TrendingUp className="text-brand-primary" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {filteredRestaurants.map((res, idx) => (
                    <motion.div 
                      key={res.id} 
                      initial={{ opacity: 0, scale: 0.95 }} 
                      animate={{ opacity: 1, scale: 1 }} 
                      transition={{ delay: idx * 0.1 }} 
                      className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group cursor-pointer"
                      onClick={() => setActiveRestaurant(res)}
                    >
                      <div className="relative h-32 rounded-xl overflow-hidden mb-4">
                        <img src={res.image} alt={res.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" referrerPolicy="no-referrer" />
                        <div className="absolute bottom-2 right-2 bg-brand-primary text-white px-3 py-1 rounded-lg text-xs font-bold flex flex-col items-center gap-0.5 shadow-lg">
                          <div className="flex items-center gap-1"><Clock size={12} /> {predictETA(res.distance, res.basePrepTime, traffic, weather)} min</div>
                          <div className="text-[10px] opacity-90">Arrives by {formatArrivalTime(predictETA(res.distance, res.basePrepTime, traffic, weather))}</div>
                        </div>
                      </div>
                      <h3 className="font-bold text-slate-900 mb-1">{res.name}</h3>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          <MapPin size={12} /> {res.distance} km
                        </span>
                        <span className="text-xs font-bold text-brand-primary uppercase tracking-tighter">View Menu</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </section>

              {/* Category Filter & Sort */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar flex-1">
                  {categories.map(cat => (
                    <button key={cat} onClick={() => setSelectedCategory(cat)} className={`px-6 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${selectedCategory === cat ? 'bg-brand-primary text-white shadow-md shadow-green-100' : 'bg-white text-slate-600 border border-slate-200 hover:border-brand-primary'}`}>{cat}</button>
                  ))}
                </div>
                <div className="flex items-center gap-2 bg-white p-1 rounded-full border border-slate-200 self-start">
                  <button 
                    onClick={() => setSortBy('eta')}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${sortBy === 'eta' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900'}`}
                  >
                    Fastest ETA
                  </button>
                  <button 
                    onClick={() => setSortBy('distance')}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${sortBy === 'distance' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900'}`}
                  >
                    Nearest First
                  </button>
                </div>
              </div>

              {/* Restaurants List */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredRestaurants.map((res, idx) => (
                  <motion.div key={res.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.1 }} className="bg-white rounded-3xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-xl transition-all cursor-pointer group" onClick={() => setActiveRestaurant(res)}>
                    <div className="relative h-52">
                      <img src={res.image} alt={res.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" referrerPolicy="no-referrer" />
                      <div className="absolute top-4 left-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-bold text-slate-900 flex items-center gap-1 shadow-sm">
                        <Star size={14} className="text-yellow-400 fill-yellow-400" /> 
                        {restaurantRatings[res.id]?.avg || res.rating} ({restaurantRatings[res.id]?.count || res.reviews}+)
                      </div>
                    </div>
                    <div className="p-6">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="text-xl font-bold text-slate-900">{res.name}</h3>
                        <div className="flex flex-col items-end gap-0.5 text-brand-primary font-bold">
                          <div className="flex items-center gap-1"><Clock size={16} /><span>{predictETA(res.distance, res.basePrepTime, traffic, weather)} min</span></div>
                          <div className="text-[10px] text-slate-400 font-medium">Arrives by {formatArrivalTime(predictETA(res.distance, res.basePrepTime, traffic, weather))}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-slate-500 text-sm"><span className="flex items-center gap-1"><MapPin size={14} /> {res.distance} km</span><span className="w-1 h-1 bg-slate-300 rounded-full" /><span>{res.cuisine}</span></div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div key="restaurant-detail" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <button onClick={() => setActiveRestaurant(null)} className="mb-6 flex items-center gap-2 text-slate-500 hover:text-brand-primary transition-colors font-medium"><X size={20} /> Back to restaurants</button>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                <div className="lg:col-span-2">
                  <div className="relative h-64 md:h-80 rounded-3xl overflow-hidden mb-8">
                    <img src={activeRestaurant.image} alt={activeRestaurant.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <div className="absolute bottom-8 left-8 text-white">
                      <h1 className="text-4xl font-bold mb-2">{activeRestaurant.name}</h1>
                      <div className="flex items-center gap-4 text-sm font-medium">
                        <span className="flex items-center gap-1">
                          <Star size={16} className="text-yellow-400 fill-yellow-400" /> 
                          {restaurantRatings[activeRestaurant.id]?.avg || activeRestaurant.rating}
                        </span>
                        <span className="flex items-center gap-1"><Clock size={16} /> {predictETA(activeRestaurant.distance, activeRestaurant.basePrepTime, traffic, weather)} min (Arrives {formatArrivalTime(predictETA(activeRestaurant.distance, activeRestaurant.basePrepTime, traffic, weather))})</span>
                        <span className="flex items-center gap-1"><MapPin size={16} /> {activeRestaurant.distance} km away</span>
                      </div>
                    </div>
                  </div>
                  <h2 className="text-2xl font-bold text-slate-900 mb-6">Menu Items</h2>
                  <div className="space-y-6 mb-12">
                    {activeRestaurant.menu.map((item) => (
                      <div 
                        key={item.id} 
                        className={`bg-white p-4 rounded-2xl border transition-all flex gap-4 hover:shadow-md ${selectedItemForSuggestions?.item.id === item.id ? 'border-brand-primary ring-1 ring-brand-primary' : 'border-slate-100'}`}
                      >
                        <img src={item.image} alt={item.name} className="w-24 h-24 rounded-xl object-cover" referrerPolicy="no-referrer" />
                        <div className="flex-1">
                          <div className="flex justify-between items-start mb-1"><h4 className="font-bold text-slate-900">{item.name}</h4><span className="font-bold text-brand-primary">₹{item.price}</span></div>
                          <p className="text-sm text-slate-500 mb-4 line-clamp-2">{item.description}</p>
                          <div className="flex items-center justify-between">
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                addToCart(item, activeRestaurant);
                              }} 
                              className="px-4 py-2 bg-brand-primary text-white text-sm font-bold rounded-xl hover:bg-green-600 transition-all flex items-center gap-2 shadow-sm hover:shadow-md active:scale-95"
                            >
                              Add to Cart <Plus size={16} />
                            </button>
                            <button 
                              onClick={() => setSelectedItemForSuggestions({ item, restaurant: activeRestaurant })}
                              className="text-[10px] text-slate-400 font-medium italic flex items-center gap-1 hover:text-brand-primary transition-colors group/zap"
                            >
                              <Zap size={10} className="text-yellow-500 group-hover/zap:scale-125 transition-transform" /> Click to see quicker alternatives
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <AnimatePresence>
                    {selectedItemForSuggestions && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }} 
                        animate={{ opacity: 1, height: 'auto' }} 
                        exit={{ opacity: 0, height: 0 }}
                        className="mb-12 overflow-hidden"
                      >
                        <div className="p-6 bg-brand-primary/5 rounded-3xl border border-brand-primary/20 shadow-inner">
                          <div className="flex items-center justify-between mb-6">
                            <div>
                              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                <Zap className="text-brand-primary" size={20} /> 
                                Quicker Alternatives for "{selectedItemForSuggestions.item.name}"
                              </h3>
                              <p className="text-xs text-slate-500 mt-1">Found {relatedSuggestions.length} restaurants with faster delivery for this item</p>
                            </div>
                            <button onClick={() => setSelectedItemForSuggestions(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                              <X size={20} className="text-slate-400" />
                            </button>
                          </div>
                          
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {relatedSuggestions.length > 0 ? (
                              relatedSuggestions.map((sug, idx) => {
                                const currentEta = predictETA(activeRestaurant.distance, activeRestaurant.basePrepTime, traffic, weather);
                                const isQuicker = sug.eta < currentEta;
                                
                                return (
                                  <motion.div 
                                    key={`${sug.restaurant.id}-${sug.item.id}`}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: idx * 0.1 }}
                                    className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all cursor-pointer group"
                                    onClick={() => {
                                      setActiveRestaurant(sug.restaurant);
                                      setSelectedItemForSuggestions(null);
                                    }}
                                  >
                                    <div className="relative h-24 rounded-xl overflow-hidden mb-3">
                                      <img src={sug.item.image} alt={sug.item.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform" referrerPolicy="no-referrer" />
                                      {isQuicker && (
                                        <div className="absolute top-2 right-2 bg-green-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5 shadow-lg">
                                          <Zap size={10} /> Quicker
                                        </div>
                                      )}
                                    </div>
                                    <h4 className="font-bold text-sm text-slate-900 mb-1 line-clamp-1">{sug.item.name}</h4>
                                    <p className="text-[10px] text-slate-500 mb-2">{sug.restaurant.name}</p>
                                    <div className="flex items-center justify-between">
                                      <div className="flex flex-col">
                                        <span className="text-xs font-bold text-brand-primary">{sug.eta} min</span>
                                        <span className="text-[9px] text-slate-400">Arrives {formatArrivalTime(sug.eta)}</span>
                                      </div>
                                      <ChevronRight size={16} className="text-slate-300 group-hover:text-brand-primary transition-colors" />
                                    </div>
                                  </motion.div>
                                );
                              })
                            ) : (
                              <div className="col-span-full py-8 text-center text-slate-400 text-sm italic">
                                No quicker alternatives found for "{selectedItemForSuggestions.item.name}" at this time.
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <ReviewSection restaurantId={activeRestaurant.id} />
                </div>
                <div className="hidden lg:block">
                  <div className="sticky top-24 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                    <h3 className="text-xl font-bold mb-4">ETA Prediction</h3>
                    <div className="space-y-4">
                      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        <div className="flex justify-between text-sm text-slate-500 mb-1"><span>Distance</span><span>{activeRestaurant.distance} km</span></div>
                        <div className="flex justify-between text-sm text-slate-500 mb-1"><span>Prep Time</span><span>{activeRestaurant.basePrepTime} min</span></div>
                        <div className="flex justify-between text-sm text-slate-500 mb-3">
                          <span>Traffic</span>
                          <select 
                            value={traffic} 
                            onChange={(e) => setTraffic(e.target.value as any)}
                            className="bg-transparent font-bold text-slate-900 outline-none cursor-pointer"
                          >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                          </select>
                        </div>
                        <div className="flex justify-between text-sm text-slate-500 mb-3">
                          <span>Weather</span>
                          <select 
                            value={weather} 
                            onChange={(e) => setWeather(e.target.value)}
                            className="bg-transparent font-bold text-slate-900 outline-none cursor-pointer"
                          >
                            <option value="sunny">Sunny</option>
                            <option value="rainy">Rainy</option>
                          </select>
                        </div>
                        <div className="h-px bg-slate-200 mb-3" />
                        <div className="flex justify-between items-center"><span className="font-bold">Total ETA</span><span className="text-2xl font-bold text-brand-primary">{predictETA(activeRestaurant.distance, activeRestaurant.basePrepTime, traffic, weather)} min</span></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Inquiry Section */}
      {view === 'home' && !activeRestaurant && <InquiryForm />}

      {/* Smart AI Assistant */}
      {view === 'home' && !activeRestaurant && (
        <SmartAssistant 
          location={locationName} 
          restaurants={TOY_DATA} 
        />
      )}

      {/* Cart Drawer */}
      <AnimatePresence>
        {isCartOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsCartOpen(false)} className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50" />
            <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 200 }} className="fixed right-0 top-0 h-full w-full max-w-md bg-white z-50 shadow-2xl flex flex-col">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <div className="flex items-center gap-2"><ShoppingCart className="text-brand-primary" /><h2 className="text-xl font-bold">Your Cart</h2></div>
                <button onClick={() => setIsCartOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><X size={24} /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400"><Utensils size={64} className="mb-4 opacity-20" /><p>Your cart is empty</p></div>
                ) : (
                  <>
                    <div className="space-y-6">
                      {cart.map((item) => (
                        <div key={`${item.id}-${item.restaurantName}`} className="flex gap-4">
                          <img src={item.image} alt={item.name} className="w-20 h-20 rounded-xl object-cover" referrerPolicy="no-referrer" />
                          <div className="flex-1">
                            <div className="flex justify-between mb-1"><h4 className="font-bold text-sm">{item.name}</h4><button onClick={() => removeFromCart(item.id, item.restaurantName)} className="text-slate-400 hover:text-red-500"><X size={16} /></button></div>
                            <p className="text-xs text-slate-500 mb-2">
                              {item.restaurantName} • {
                                (() => {
                                  const res = TOY_DATA.find(r => r.name === item.restaurantName);
                                  return res ? predictETA(res.distance, res.basePrepTime, traffic, weather) : item.eta;
                                })()
                              } min ETA
                            </p>
                            <div className="flex justify-between items-center">
                              <div className="flex items-center gap-3 bg-slate-100 rounded-lg px-2 py-1"><button onClick={() => updateQuantity(item.id, item.restaurantName, -1)} className="p-1 hover:text-brand-primary"><Minus size={14} /></button><span className="text-sm font-bold w-4 text-center">{item.quantity}</span><button onClick={() => updateQuantity(item.id, item.restaurantName, 1)} className="p-1 hover:text-brand-primary"><Plus size={14} /></button></div>
                              <span className="font-bold text-brand-primary">₹{(item.price * item.quantity).toFixed(2)}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Quicker Alternatives in Cart */}
                    {relatedSuggestions.length > 0 && (
                      <div className="mt-8 pt-8 border-t border-slate-100">
                        <div className="flex items-center gap-2 mb-4">
                          <Zap size={18} className="text-brand-primary" />
                          <h3 className="font-bold text-slate-900">Quicker Alternatives for "{selectedItemForSuggestions?.item.name || 'Your Item'}"</h3>
                        </div>
                        <div className="space-y-3">
                          {relatedSuggestions.map((sug) => {
                            const currentItemInCart = cart.find(i => i.name === sug.item.name);
                            const currentEta = currentItemInCart?.eta || 999;
                            const isQuicker = sug.eta < currentEta;

                            if (!isQuicker) return null;

                            return (
                              <div 
                                key={sug.item.id} 
                                className="p-3 bg-green-50 rounded-xl border border-green-100 flex gap-3 cursor-pointer hover:bg-green-100 transition-all group"
                                onClick={() => {
                                  setActiveRestaurant(sug.restaurant);
                                  setIsCartOpen(false);
                                  setSelectedItemForSuggestions({ item: sug.item, restaurant: sug.restaurant });
                                }}
                              >
                                <img src={sug.item.image} alt={sug.item.name} className="w-12 h-12 rounded-lg object-cover" referrerPolicy="no-referrer" />
                                <div className="flex-1">
                                  <div className="flex justify-between items-start">
                                    <h4 className="text-xs font-bold text-slate-900">{sug.item.name}</h4>
                                    <span className="text-[10px] font-bold text-green-600">{sug.eta} min</span>
                                  </div>
                                  <p className="text-[10px] text-slate-500 mb-1">{sug.restaurant.name}</p>
                                  <div className="flex items-center justify-between">
                                    <span className="text-[9px] text-green-600 font-bold">Save {currentEta - sug.eta} min!</span>
                                    <ChevronRight size={12} className="text-green-400 group-hover:translate-x-1 transition-transform" />
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
              {cart.length > 0 && (
                <div className="p-6 border-t border-slate-100 bg-slate-50">
                  <div className="space-y-2 mb-6">
                    <div className="flex justify-between text-slate-500"><span>Subtotal</span><span>₹{cartTotal.toFixed(2)}</span></div>
                    <div className="flex justify-between text-slate-500"><span>Delivery Fee</span><span>₹40.00</span></div>
                    <div className="flex justify-between text-brand-primary font-bold">
                      <span className="flex items-center gap-1"><Clock size={16} /> Estimated Delivery</span>
                      <span>{cartMaxEta} min ({formatArrivalTime(cartMaxEta)})</span>
                    </div>
                    <div className="flex justify-between text-xl font-bold text-slate-900 pt-2 border-t border-slate-200"><span>Total</span><span>₹{(cartTotal + 40).toFixed(2)}</span></div>
                  </div>
                  <button onClick={handlePlaceOrder} disabled={isPlacingOrder} className="w-full py-4 bg-brand-primary hover:bg-green-600 text-white font-bold rounded-2xl transition-all shadow-lg shadow-green-200 flex items-center justify-center gap-2 disabled:opacity-50">
                    {isPlacingOrder ? <Loader2 className="animate-spin" /> : <>Checkout <ArrowRight size={20} /></>}
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-12 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-2 mb-4"><div className="w-8 h-8 bg-brand-primary rounded-lg flex items-center justify-center text-white"><Zap size={18} fill="currentColor" /></div><span className="text-xl font-bold tracking-tight text-slate-900">QUICK<span className="text-brand-primary">TREE</span></span></div>
              <p className="text-slate-500 max-w-sm">The world's first AI-powered food delivery platform that predicts your ETA with 99% accuracy.</p>
            </div>
            <div><h4 className="font-bold mb-4">Quick Links</h4><ul className="space-y-2 text-slate-500 text-sm"><li><a href="#" className="hover:text-brand-primary">About Us</a></li><li><a href="#" className="hover:text-brand-primary">Partner with us</a></li></ul></div>
            <div><h4 className="font-bold mb-4">Contact</h4><ul className="space-y-2 text-slate-500 text-sm"><li>support@quicktree.com</li><li>1-800-QUICK-TREE</li></ul></div>
          </div>
          <div className="mt-12 pt-8 border-t border-slate-100 text-center text-slate-400 text-xs">© 2026 Quick Tree Delivery. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
}

