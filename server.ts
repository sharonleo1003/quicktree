import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Senior Full-Stack Engineer - Logistics Module
 * ETA Prediction System using Google Maps Routes API (v2)
 */

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  /**
   * Helper to determine prep time based on restaurant category
   * @param {string} category - Restaurant category
   * @returns {number} Preparation time in minutes
   */
  const getPrepTime = (category: string): number => {
    const prepTimes: Record<string, number> = {
      'Fast Food': 10,
      'Pizza': 15,
      'Fine Dining': 25,
      'Default': 15
    };
    return prepTimes[category] || prepTimes['Default'];
  };

  /**
   * @route POST /api/get-delivery-eta
   * @description Calculates total delivery ETA using Google Maps Routes API v2
   */
  app.post('/api/get-delivery-eta', async (req, res) => {
    const { origin, destination, category } = req.body;

    if (!origin || !destination) {
      return res.status(400).json({ error: 'Origin and destination coordinates are required.' });
    }

    try {
      const apiKey = process.env.GOOGLE_MAPS_API_KEY;
      if (!apiKey) {
        throw new Error('GOOGLE_MAPS_API_KEY is not configured.');
      }

      // Google Maps Routes API v2 Endpoint
      const url = 'https://routes.googleapis.com/directions/v2:computeRoutes';

      /**
       * X-Goog-FieldMask Optimization:
       * We only request 'routes.duration' and 'routes.distanceMeters'.
       * This reduces latency by preventing the server from calculating unnecessary data (like polyline points)
       * and minimizes billing costs as per Google's pricing model for Routes API v2.
       */
      const headers = {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters'
      };

      const body = {
        origin: {
          location: {
            latLng: {
              latitude: origin.lat,
              longitude: origin.lng
            }
          }
        },
        destination: {
          location: {
            latLng: {
              latitude: destination.lat,
              longitude: destination.lng
            }
          }
        },
        travelMode: 'TWO_WHEELER', // Superior for urban density: filters through traffic and uses narrow lanes.
        routingPreference: 'TRAFFIC_AWARE_OPTIMAL',
        computeAlternativeRoutes: false,
        routeModifiers: {
          avoidTolls: false,
          avoidHighways: false,
          avoidFerries: false
        },
        languageCode: 'en-US',
        units: 'METRIC'
      };

      const response = await axios.post(url, body, { headers });
      const route = response.data.routes?.[0];

      if (!route) {
        return res.status(404).json({ error: 'No route found between coordinates.' });
      }

      const distanceKm = route.distanceMeters / 1000;
      
      // Validation: Distance check
      if (distanceKm > 15) {
        return res.status(400).json({ error: 'Distance too far for delivery. (Max 15km)' });
      }

      // Extract travel time from duration string (e.g., "1200s")
      const travelTimeSeconds = parseInt(route.duration.replace('s', ''));
      const travelTimeMinutes = Math.ceil(travelTimeSeconds / 60);

      const prepTime = getPrepTime(category);
      const buffer = 5; // 5-minute buffer for handover/parking
      
      const totalETA = prepTime + travelTimeMinutes + buffer;

      res.json({
        totalETA,
        breakdown: {
          prepTime,
          travelTime: travelTimeMinutes,
          buffer,
          distanceKm: parseFloat(distanceKm.toFixed(2))
        }
      });

    } catch (error: any) {
      console.error('ETA Prediction Error:', error.response?.data || error.message);
      res.status(500).json({ 
        error: 'Failed to calculate delivery ETA.',
        details: error.response?.data?.error?.message || error.message 
      });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Logistics Server running on http://localhost:${PORT}`);
  });
}

startServer();
