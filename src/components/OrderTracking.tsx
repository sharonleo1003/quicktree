import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Clock, MapPin, CheckCircle2, Package, Truck, Home, Navigation } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import polyline from '@mapbox/polyline';

// Fix for Leaflet default icons
const markerIcon = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png';
const markerShadow = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

// Helper to decode polyline from API response (e.g., Google Maps, OSRM)
const decodeRoute = (encodedPolyline: string): [number, number][] => {
  if (!encodedPolyline) return [];
  // polyline.decode returns [lat, lng] pairs
  return polyline.decode(encodedPolyline).map(([lat, lng]) => [lat, lng] as [number, number]);
};

interface OrderTrackingProps {
  order: any;
  key?: any;
}

const steps = [
  { id: 'Order Received', icon: Package, label: 'Received' },
  { id: 'Preparing', icon: Clock, label: 'Preparing' },
  { id: 'Out for Delivery', icon: Truck, label: 'On the way' },
  { id: 'Delivered', icon: Home, label: 'Delivered' },
];

// Helper to center map on markers
function MapController({ restaurant, user, driver, status }: any) {
  const map = useMap();
  useEffect(() => {
    const bounds = L.latLngBounds([restaurant, user]);
    if (driver && status === 'Out for Delivery') {
      bounds.extend(driver);
    }
    map.fitBounds(bounds, { padding: [50, 50] });
  }, [restaurant, user, driver, status, map]);
  return null;
}

export default function OrderTracking({ order }: OrderTrackingProps) {
  const currentStepIndex = steps.findIndex(s => s.id === order.status);

  // Default locations if not provided (Toy coordinates)
  const restaurantPos: [number, number] = [12.9716, 77.5946]; // Bangalore center
  const userPos: [number, number] = [12.9816, 77.6046];
  const driverPos: [number, number] = order.driverLocation 
    ? [order.driverLocation.lat, order.driverLocation.lng]
    : [12.9750, 77.5980];

  // Simulate an encoded polyline from an API response for demonstration
  // In a real app, this would come from a Directions API (Google, OSRM, Mapbox)
  const mockEncodedPolyline = order.routePolyline || polyline.encode([restaurantPos, driverPos, userPos]);
  const routePoints = decodeRoute(mockEncodedPolyline);

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
        <div>
          <h3 className="text-xl font-bold text-slate-900">Order Tracking</h3>
          <p className="text-sm text-slate-500">Order #{order.id.slice(-6).toUpperCase()}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400 uppercase font-bold tracking-wider">Estimated Arrival</p>
          <p className="text-2xl font-bold text-brand-primary">{order.eta} min</p>
        </div>
      </div>

      <div className="p-8">
        {/* Progress Bar */}
        <div className="relative flex justify-between mb-12">
          <div className="absolute top-5 left-0 w-full h-1 bg-slate-100 -z-10">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${(currentStepIndex / (steps.length - 1)) * 100}%` }}
              className="h-full bg-brand-primary"
            />
          </div>
          {steps.map((step, idx) => {
            const Icon = step.icon;
            const isActive = idx <= currentStepIndex;
            const isCurrent = idx === currentStepIndex;

            return (
              <div key={step.id} className="flex flex-col items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 ${
                  isActive ? 'bg-brand-primary text-white scale-110 shadow-lg shadow-green-200' : 'bg-white text-slate-300 border-2 border-slate-100'
                }`}>
                  {isActive && !isCurrent ? <CheckCircle2 size={20} /> : <Icon size={20} />}
                </div>
                <span className={`mt-3 text-xs font-bold ${isActive ? 'text-slate-900' : 'text-slate-400'}`}>
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Real Map View */}
        <div className="relative h-80 bg-slate-100 rounded-2xl overflow-hidden mb-6 border border-slate-200 z-0">
          <MapContainer 
            center={restaurantPos} 
            zoom={14} 
            style={{ height: '100%', width: '100%' }}
            zoomControl={false}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />
            
            <Marker position={restaurantPos}>
              <Popup>
                <div className="font-bold">{order.restaurantName}</div>
                <div className="text-xs">Preparing your order</div>
              </Popup>
            </Marker>

            <Marker position={userPos}>
              <Popup>
                <div className="font-bold">Your Home</div>
              </Popup>
            </Marker>

            {order.status === 'Out for Delivery' && (
              <>
                <Marker 
                  position={driverPos}
                  icon={L.divIcon({
                    className: 'custom-div-icon',
                    html: `<div class="bg-brand-primary p-2 rounded-full shadow-lg text-white animate-bounce"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="rotate-45"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg></div>`,
                    iconSize: [30, 30],
                    iconAnchor: [15, 15]
                  })}
                />
                <Polyline positions={routePoints} color="#22C55E" weight={4} opacity={0.6} dashArray="10, 10" />
              </>
            )}

            <MapController 
              restaurant={restaurantPos} 
              user={userPos} 
              driver={driverPos} 
              status={order.status} 
            />
          </MapContainer>

          {/* Status Message Overlay */}
          <div className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur p-3 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3 z-[1000]">
            <div className="w-10 h-10 bg-brand-primary/10 rounded-full flex items-center justify-center text-brand-primary">
              <Truck size={20} />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">{order.status}</p>
              <p className="text-xs text-slate-500">
                {order.status === 'Preparing' ? 'Chef is working their magic...' : 
                 order.status === 'Out for Delivery' ? 'Driver is heading your way!' : 
                 order.status === 'Delivered' ? 'Enjoy your meal!' : 'Waiting for restaurant...'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
