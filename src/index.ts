// Import and start the Express app
import { initializeDatabase } from './lib/database';
import express from 'express';
import cors from 'cors';
import { errorHandler, notFoundHandler, sanitizeInput } from './middleware';
import userRoutes from './routes/users';
import vehicleTypesRoutes from './routes/vehicleTypes';
import vehicleRoutes from './routes/vehicles';
import bookingRoutes from './routes/bookings';
import formRoutes from './routes/form';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(sanitizeInput);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API Routes
app.use('/api/vehicle-types', vehicleTypesRoutes);
app.use('/api/users', userRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/form', formRoutes);

// 404 handler for undefined routes
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(errorHandler);

// Start server
async function startServer(): Promise<void> {
  try {
    console.log('🚀 Starting Vehicle Management System...');

    // Initialize database connection
    await initializeDatabase();

    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/health`);
      console.log(
        `🚗 Vehicle Types API: http://localhost:${PORT}/api/vehicle-types`
      );
      console.log(`👥 Users API: http://localhost:${PORT}/api/users`);
      console.log(`🚙 Vehicles API: http://localhost:${PORT}/api/vehicles`);
      console.log(`📅 Bookings API: http://localhost:${PORT}/api/bookings`);
      console.log(`📝 Form API: http://localhost:${PORT}/api/form`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Start the server
startServer();
