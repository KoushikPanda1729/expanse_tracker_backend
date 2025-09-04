import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import passport from 'passport';
import connectDB from './config/database';
import routes from './routes';
import { errorHandler, notFound, globalLimiter } from './middleware';
import { config } from './utils';
import path from 'path';
import './config/passport';

// Validate environment variables
config.validate();

const app = express();
const PORT = process.env.PORT || 3000;

// Database connection
connectDB();

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// CORS configuration
const corsOptions = {
  origin: function (origin: string | undefined, callback: Function) {
    const allowedOrigins = process.env.CORS_ORIGIN 
      ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
      : ['http://localhost:3000', 'http://localhost:3001'];
    
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};

app.use(cors(corsOptions));

// Compression middleware
app.use(compression());

// Request logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('combined'));
} else {
  app.use(morgan('common'));
}

// Rate limiting
app.use(globalLimiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Cookie parsing middleware
app.use(cookieParser());

// Passport middleware
app.use(passport.initialize());

// Static file serving for uploads
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// API routes
app.use('/api', routes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to Montra Finance API',
    version: '1.0.0',
    documentation: '/api/health',
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      accounts: '/api/accounts',
      transactions: '/api/transactions',
      categories: '/api/categories',
      budgets: '/api/budgets',
      analytics: '/api/analytics',
      transfers: '/api/transfers',
      notifications: '/api/notifications',
      settings: '/api/settings',
      upload: '/api/upload',
      data: '/api/data'
    }
  });
});

// 404 handler - must be after all routes
app.use(notFound);

// Global error handler - must be last
app.use(errorHandler);

// Graceful shutdown handlers
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received. Shutting down gracefully...');
  process.exit(0);
});

// Unhandled promise rejection handler
process.on('unhandledRejection', (err: Error) => {
  console.error('Unhandled Promise Rejection:', err);
  process.exit(1);
});

// Uncaught exception handler
process.on('uncaughtException', (err: Error) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});

// Start server
app.listen(PORT, () => {
  console.log(`
🚀 Montra Finance API Server Started
🌍 Environment: ${process.env.NODE_ENV || 'development'}
📡 Port: ${PORT}
📊 Database: Connected
🔒 CORS: Enabled
🛡️  Security: Helmet enabled
📝 Logging: ${process.env.NODE_ENV === 'development' ? 'Verbose' : 'Standard'}

API Endpoints:
• Health Check: GET /api/health
• Authentication: /api/auth/*
• User Management: /api/users/*
• Accounts: /api/accounts/*
• Transactions: /api/transactions/*
• Categories: /api/categories/*
• Budgets: /api/budgets/*
• Analytics: /api/analytics/*
• Transfers: /api/transfers/*
• Notifications: /api/notifications/*
• Settings: /api/settings/*
• File Upload: /api/upload/*
• Data Import/Export: /api/data/*

Ready to accept connections! 🎉
`);
});

export default app;