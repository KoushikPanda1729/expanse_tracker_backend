# Montra Finance API - Expense Tracker Backend

A comprehensive expense tracking REST API built with Node.js, TypeScript, Express, and MongoDB.

## Features

- 🔐 Authentication & Authorization (JWT + OAuth Google)
- 👤 User Management
- 💰 Account Management
- 📊 Transaction Tracking
- 🏷️ Category Management
- 💳 Budget Planning
- 📈 Analytics & Reports
- 🔄 Money Transfers
- 🔔 Notifications
- 📁 File Upload (Cloudinary)
- 📤 Data Import/Export (CSV)

## Prerequisites

- Node.js (v18+ recommended)
- MongoDB
- PM2 (for production deployment)

## Local Development

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd expance_tracker_backend
```

2. **Install dependencies**
```bash
npm install
```

3. **Create environment file**
```bash
cp .env.example .env
```

4. **Configure environment variables** (see Environment Configuration section)

5. **Run in development mode**
```bash
npm run dev
```

6. **Build for production**
```bash
npm run build
npm start
```

## AWS Ubuntu Deployment Guide

### 1. Server Setup

**Update system packages:**
```bash
sudo apt update
sudo apt upgrade -y
```

**Install Node.js (using NodeSource repository):**
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
```

**Install PM2 globally:**
```bash
sudo npm install -g pm2
```

**Install MongoDB:**
```bash
wget -qO - https://www.mongodb.org/static/pgp/server-7.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
sudo apt-get update
sudo apt-get install -y mongodb-org
sudo systemctl start mongod
sudo systemctl enable mongod
```

**Install Nginx (optional - for reverse proxy):**
```bash
sudo apt install nginx -y
sudo systemctl start nginx
sudo systemctl enable nginx
```

### 2. Deploy Application

**Clone your repository:**
```bash
cd /home/ubuntu
git clone <your-repo-url> expance-tracker-api
cd expance-tracker-api
```

**Install dependencies:**
```bash
npm install
```

**Create production environment file:**
```bash
sudo nano .env
```

**Build the application:**
```bash
npm run build
```

**Create PM2 ecosystem file:**
```bash
nano ecosystem.config.js
```

Add the following configuration:
```javascript
module.exports = {
  apps: [{
    name: 'expance-tracker-api',
    script: 'dist/index.js',
    cwd: '/home/ubuntu/expanse-tracker-api',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
};
```

**Create logs directory:**
```bash
mkdir logs
```

**Start the application with PM2:**
```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

### 3. Configure Nginx (Optional but Recommended)

**Create Nginx configuration:**
```bash
sudo nano /etc/nginx/sites-available/expanse-tracker-api
```

Add the following configuration:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

**Enable the site:**
```bash
sudo ln -s /etc/nginx/sites-available/expanse-tracker-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 4. SSL Certificate (Optional but Recommended)

**Install Certbot:**
```bash
sudo apt install certbot python3-certbot-nginx -y
```

**Get SSL certificate:**
```bash
sudo certbot --nginx -d your-domain.com
```

### 5. Firewall Configuration

**Configure UFW:**
```bash
sudo ufw enable
sudo ufw allow ssh
sudo ufw allow 'Nginx Full'
sudo ufw allow 3000  # If not using Nginx
```

## Environment Configuration

Create a `.env` file with the following variables:

```env
# Server Configuration
NODE_ENV=production
PORT=3000

# Database
MONGODB_URI=mongodb://localhost:27017/expanse_tracker

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters
JWT_REFRESH_SECRET=your-super-secret-refresh-key-minimum-32-characters
JWT_EXPIRES_IN=1d
JWT_REFRESH_EXPIRES_IN=7d

# CORS Configuration
CORS_ORIGIN=https://your-frontend-domain.com,https://your-app-domain.com

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_CALLBACK_URL=https://your-domain.com/api/auth/google/callback

# Email Configuration (Nodemailer)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=your-email@gmail.com

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret

# File Upload Configuration
MAX_FILE_SIZE=10485760  # 10MB in bytes
UPLOAD_PATH=./uploads
```

## Production Deployment Scripts

**Create deployment script:**
```bash
nano deploy.sh
```

```bash
#!/bin/bash
set -e

echo "🚀 Starting deployment..."

# Pull latest changes
git pull origin main

# Install dependencies
npm install

# Build application
npm run build

# Restart PM2 process
pm2 restart expance-tracker-api

echo "✅ Deployment completed successfully!"
```

Make it executable:
```bash
chmod +x deploy.sh
```

## Monitoring and Maintenance

**View PM2 status:**
```bash
pm2 status
pm2 logs expance-tracker-api
```

**Monitor system resources:**
```bash
pm2 monit
```

**Restart application:**
```bash
pm2 restart expance-tracker-api
```

**View MongoDB logs:**
```bash
sudo journalctl -u mongod
```

**Check Nginx logs:**
```bash
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | API information |
| GET | `/api/health` | Health check |
| POST | `/api/auth/register` | User registration |
| POST | `/api/auth/login` | User login |
| GET | `/api/auth/google` | Google OAuth |
| GET | `/api/users/profile` | Get user profile |
| GET | `/api/accounts` | Get user accounts |
| POST | `/api/transactions` | Create transaction |
| GET | `/api/transactions` | Get transactions |
| GET | `/api/categories` | Get categories |
| POST | `/api/budgets` | Create budget |
| GET | `/api/analytics` | Get analytics |

## Security Considerations

- Use strong JWT secrets (minimum 32 characters)
- Enable HTTPS in production
- Configure proper CORS origins
- Use environment variables for sensitive data
- Enable MongoDB authentication
- Regular security updates
- Monitor application logs
- Use PM2 for process management
- Configure proper firewall rules

## Troubleshooting

**Application won't start:**
- Check PM2 logs: `pm2 logs expance-tracker-api`
- Verify environment variables
- Check MongoDB connection

**Database connection issues:**
- Verify MongoDB is running: `sudo systemctl status mongod`
- Check MongoDB URI in environment
- Ensure network connectivity

**File upload issues:**
- Check Cloudinary configuration
- Verify upload directory permissions
- Check file size limits

## Frontend Integration

### Base URL
```
Development: http://localhost:3000/api
Production: https://your-domain.com/api
```

### Authentication
The API uses JWT tokens for authentication. Include the token in the Authorization header:
```
Authorization: Bearer <access_token>
```

## 📋 Table of Contents

- [Authentication Flow](#authentication-flow)
- [API Endpoints](#api-endpoints)
  - [Authentication](#authentication)
  - [Users](#users)
  - [Accounts](#accounts)
  - [Transactions](#transactions)
  - [Categories](#categories)
  - [Budgets](#budgets)
  - [Analytics](#analytics)
  - [File Upload](#file-upload)
  - [Data Import/Export](#data-importexport)
- [Data Models](#data-models)
- [Error Handling](#error-handling)
- [Rate Limiting](#rate-limiting)

## 🔐 Authentication Flow

### 1. User Registration
```javascript
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}

// Response
{
  "success": true,
  "message": "Registration successful. Please verify your email.",
  "data": {
    "user": {
      "id": "64f8a123b456c789d012e345",
      "name": "John Doe",
      "email": "john@example.com",
      "isVerified": false
    }
  }
}
```

### 2. Email Verification
```javascript
POST /api/auth/verify-email
Content-Type: application/json

{
  "email": "john@example.com",
  "verificationCode": "123456"
}

// Response
{
  "success": true,
  "message": "Email verified successfully"
}
```

### 3. User Login
```javascript
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}

// Response
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "64f8a123b456c789d012e345",
      "name": "John Doe",
      "email": "john@example.com",
      "isVerified": true
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
  }
}
```

### 4. Token Refresh
```javascript
POST /api/auth/refresh-token
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}

// Response
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

## 📚 API Endpoints

### Authentication

#### Register User
- **POST** `/api/auth/register`
- **Body:** `{ name, email, password }`
- **Response:** User object without password

#### Verify Email
- **POST** `/api/auth/verify-email`
- **Body:** `{ email, verificationCode }`

#### Login
- **POST** `/api/auth/login`
- **Body:** `{ email, password }`
- **Response:** User object + tokens

#### Forgot Password
- **POST** `/api/auth/forgot-password`
- **Body:** `{ email }`

#### Reset Password
- **POST** `/api/auth/reset-password/:token`
- **Body:** `{ password }`

#### Logout
- **POST** `/api/auth/logout`
- **Auth:** Required

#### Get Current User
- **GET** `/api/auth/me`
- **Auth:** Required

### Users

#### Get Profile
```javascript
GET /api/users/profile
Authorization: Bearer <token>

// Response
{
  "success": true,
  "data": {
    "user": {
      "id": "64f8a123b456c789d012e345",
      "name": "John Doe",
      "email": "john@example.com",
      "phone": "+1234567890",
      "profileImage": "https://cloudinary.com/image.jpg",
      "preferences": {
        "currency": "USD",
        "language": "EN",
        "theme": "light",
        "notifications": {
          "expenseAlert": true,
          "budgetAlert": true,
          "tipsTricks": true
        },
        "security": {
          "pinEnabled": false,
          "fingerprintEnabled": false,
          "faceIdEnabled": false
        }
      }
    }
  }
}
```

#### Update Profile
```javascript
PUT /api/users/profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "John Smith",
  "phone": "+1987654321"
}
```

#### Update Preferences
```javascript
PUT /api/users/preferences
Authorization: Bearer <token>
Content-Type: application/json

{
  "currency": "EUR",
  "language": "ES",
  "theme": "dark",
  "notifications": {
    "expenseAlert": false,
    "budgetAlert": true,
    "tipsTricks": false
  },
  "security": {
    "pinEnabled": true,
    "fingerprintEnabled": true,
    "faceIdEnabled": false
  }
}
```

#### Upload Avatar
```javascript
POST /api/users/upload-avatar
Authorization: Bearer <token>
Content-Type: multipart/form-data

FormData: avatar (file)
```

### Accounts

#### Get All Accounts
```javascript
GET /api/accounts
Authorization: Bearer <token>

// Response
{
  "success": true,
  "data": {
    "accounts": [
      {
        "id": "64f8a123b456c789d012e345",
        "name": "Main Wallet",
        "type": "wallet",
        "balance": 2500.50,
        "color": "#4CAF50",
        "icon": "wallet",
        "isActive": true,
        "createdAt": "2023-09-06T10:30:00.000Z",
        "updatedAt": "2023-09-06T10:30:00.000Z"
      }
    ],
    "totalBalance": 2500.50
  }
}
```

#### Create Account
```javascript
POST /api/accounts
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Savings Account",
  "type": "bank",
  "balance": 1000.00,
  "color": "#2196F3",
  "icon": "bank"
}
```

#### Get Account by ID
```javascript
GET /api/accounts/:id
Authorization: Bearer <token>

// Response
{
  "success": true,
  "data": {
    "account": {
      "id": "64f8a123b456c789d012e345",
      "name": "Main Wallet",
      "type": "wallet",
      "balance": 2500.50,
      "color": "#4CAF50",
      "icon": "wallet",
      "isActive": true
    }
  }
}
```

#### Update Account
```javascript
PUT /api/accounts/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Updated Wallet",
  "color": "#FF9800",
  "icon": "credit-card"
}
```

#### Delete Account
```javascript
DELETE /api/accounts/:id
Authorization: Bearer <token>
```

#### Get Account Transactions
```javascript
GET /api/accounts/:id/transactions?page=1&limit=10&startDate=2023-09-01&endDate=2023-09-30
Authorization: Bearer <token>
```

### Transactions

#### Get All Transactions
```javascript
GET /api/transactions?page=1&limit=10&startDate=2023-09-01&endDate=2023-09-30&type=expense
Authorization: Bearer <token>

// Response
{
  "success": true,
  "data": {
    "transactions": [
      {
        "id": "64f8a123b456c789d012e345",
        "accountId": "64f8a123b456c789d012e344",
        "categoryId": "64f8a123b456c789d012e343",
        "type": "expense",
        "amount": 50.00,
        "description": "Grocery shopping",
        "date": "2023-09-06T14:30:00.000Z",
        "attachments": [],
        "isRecurring": false,
        "account": {
          "name": "Main Wallet",
          "type": "wallet"
        },
        "category": {
          "name": "Food",
          "color": "#FF5722"
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 25,
      "pages": 3
    },
    "summary": {
      "totalIncome": 3000.00,
      "totalExpense": 1250.00,
      "netAmount": 1750.00
    }
  }
}
```

#### Create Transaction
```javascript
POST /api/transactions
Authorization: Bearer <token>
Content-Type: application/json

{
  "accountId": "64f8a123b456c789d012e344",
  "categoryId": "64f8a123b456c789d012e343",
  "type": "expense",
  "amount": 75.50,
  "description": "Dinner at restaurant",
  "date": "2023-09-06T19:30:00.000Z"
}
```

#### Create Transaction with Attachment
```javascript
POST /api/transactions/with-attachment
Authorization: Bearer <token>
Content-Type: multipart/form-data

FormData:
- accountId: "64f8a123b456c789d012e344"
- categoryId: "64f8a123b456c789d012e343"
- type: "expense"
- amount: 75.50
- description: "Dinner with receipt"
- date: "2023-09-06T19:30:00.000Z"
- attachment: (file)
```

#### Bulk Create Transactions
```javascript
POST /api/transactions/bulk
Authorization: Bearer <token>
Content-Type: application/json

{
  "transactions": [
    {
      "accountId": "64f8a123b456c789d012e344",
      "categoryId": "64f8a123b456c789d012e343",
      "type": "expense",
      "amount": 25.00,
      "description": "Coffee",
      "date": "2023-09-06T08:00:00.000Z"
    },
    {
      "accountId": "64f8a123b456c789d012e344",
      "categoryId": "64f8a123b456c789d012e342",
      "type": "income",
      "amount": 500.00,
      "description": "Freelance payment",
      "date": "2023-09-06T10:00:00.000Z"
    }
  ]
}
```

#### Search Transactions
```javascript
GET /api/transactions/search?query=coffee&limit=10
Authorization: Bearer <token>
```

#### Get Recurring Transactions
```javascript
GET /api/transactions/recurring
Authorization: Bearer <token>
```

### Categories

#### Get All Categories
```javascript
GET /api/categories?type=expense
Authorization: Bearer <token>

// Response
{
  "success": true,
  "data": {
    "categories": [
      {
        "id": "64f8a123b456c789d012e345",
        "name": "Food & Dining",
        "type": "expense",
        "color": "#FF5722",
        "icon": "restaurant",
        "isDefault": false,
        "transactionCount": 25,
        "totalAmount": 750.00
      }
    ]
  }
}
```

#### Create Category
```javascript
POST /api/categories
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Entertainment",
  "type": "expense",
  "color": "#9C27B0",
  "icon": "movie"
}
```

#### Get Default Categories
```javascript
GET /api/categories/default
Authorization: Bearer <token>

// Response
{
  "success": true,
  "data": {
    "categories": [
      {
        "name": "Food",
        "type": "expense",
        "color": "#FF5722",
        "icon": "restaurant"
      },
      {
        "name": "Transportation",
        "type": "expense",
        "color": "#2196F3",
        "icon": "car"
      }
    ]
  }
}
```

#### Create Default Categories
```javascript
POST /api/categories/default
Authorization: Bearer <token>
```

#### Bulk Create Categories
```javascript
POST /api/categories/bulk-create
Authorization: Bearer <token>
Content-Type: application/json

{
  "categories": [
    {
      "name": "Health",
      "type": "expense",
      "color": "#4CAF50",
      "icon": "medical"
    },
    {
      "name": "Education",
      "type": "expense",
      "color": "#FF9800",
      "icon": "school"
    }
  ]
}
```

### Budgets

#### Get All Budgets
```javascript
GET /api/budgets?isActive=true&period=monthly
Authorization: Bearer <token>

// Response
{
  "success": true,
  "data": {
    "budgets": [
      {
        "id": "64f8a123b456c789d012e345",
        "name": "Monthly Food Budget",
        "amount": 500.00,
        "spent": 275.50,
        "remaining": 224.50,
        "percentage": 55.1,
        "period": "monthly",
        "startDate": "2023-09-01T00:00:00.000Z",
        "endDate": "2023-09-30T23:59:59.000Z",
        "categories": ["64f8a123b456c789d012e343"],
        "isActive": true,
        "alertThreshold": 80
      }
    ]
  }
}
```

#### Create Budget
```javascript
POST /api/budgets
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Monthly Entertainment Budget",
  "amount": 200.00,
  "period": "monthly",
  "categories": ["64f8a123b456c789d012e341", "64f8a123b456c789d012e342"],
  "alertThreshold": 75,
  "startDate": "2023-09-01T00:00:00.000Z",
  "endDate": "2023-09-30T23:59:59.000Z"
}
```

#### Get Budget Progress
```javascript
GET /api/budgets/:id/progress
Authorization: Bearer <token>

// Response
{
  "success": true,
  "data": {
    "budget": {
      "id": "64f8a123b456c789d012e345",
      "name": "Monthly Food Budget",
      "amount": 500.00,
      "spent": 275.50,
      "remaining": 224.50,
      "percentage": 55.1,
      "dailyAverage": 9.18,
      "projectedSpending": 276.54,
      "status": "on_track",
      "daysRemaining": 24,
      "transactions": [
        {
          "date": "2023-09-06",
          "amount": 45.50,
          "description": "Grocery store"
        }
      ]
    }
  }
}
```

#### Get Budget Alerts
```javascript
GET /api/budgets/alerts
Authorization: Bearer <token>

// Response
{
  "success": true,
  "data": {
    "alerts": [
      {
        "budgetId": "64f8a123b456c789d012e345",
        "budgetName": "Monthly Food Budget",
        "type": "warning",
        "message": "You've spent 85% of your food budget",
        "percentage": 85.2,
        "amount": 426.00,
        "remaining": 74.00
      }
    ]
  }
}
```

### Analytics

#### Get Dashboard Data
```javascript
GET /api/analytics/dashboard?period=30d
Authorization: Bearer <token>

// Response
{
  "success": true,
  "data": {
    "overview": {
      "totalIncome": 5000.00,
      "totalExpense": 3250.00,
      "netAmount": 1750.00,
      "savingsRate": 35.0
    },
    "accountBalances": [
      {
        "accountId": "64f8a123b456c789d012e344",
        "name": "Main Wallet",
        "balance": 2500.50,
        "percentage": 62.5
      }
    ],
    "categoryBreakdown": [
      {
        "categoryId": "64f8a123b456c789d012e343",
        "name": "Food",
        "amount": 750.00,
        "percentage": 23.1,
        "transactionCount": 25
      }
    ],
    "recentTransactions": [],
    "budgetStatus": [
      {
        "budgetId": "64f8a123b456c789d012e345",
        "name": "Monthly Food Budget",
        "spent": 275.50,
        "amount": 500.00,
        "percentage": 55.1,
        "status": "on_track"
      }
    ]
  }
}
```

#### Get Spending Summary
```javascript
GET /api/analytics/spending-summary?period=30d&groupBy=category
Authorization: Bearer <token>

// Response
{
  "success": true,
  "data": {
    "totalSpending": 3250.00,
    "breakdown": [
      {
        "category": {
          "id": "64f8a123b456c789d012e343",
          "name": "Food & Dining",
          "color": "#FF5722"
        },
        "amount": 750.00,
        "percentage": 23.1,
        "transactionCount": 25,
        "averageTransaction": 30.00
      }
    ],
    "trends": {
      "previousPeriod": 2800.00,
      "change": 450.00,
      "changePercentage": 16.1
    }
  }
}
```

#### Get Income Summary
```javascript
GET /api/analytics/income-summary?period=30d
Authorization: Bearer <token>
```

#### Get Category Breakdown
```javascript
GET /api/analytics/category-breakdown?period=30d&type=expense
Authorization: Bearer <token>
```

#### Get Financial Trends
```javascript
GET /api/analytics/trends?period=6m&groupBy=month
Authorization: Bearer <token>

// Response
{
  "success": true,
  "data": {
    "trends": [
      {
        "period": "2023-04",
        "income": 4500.00,
        "expense": 2800.00,
        "net": 1700.00
      },
      {
        "period": "2023-05",
        "income": 4800.00,
        "expense": 3100.00,
        "net": 1700.00
      }
    ],
    "summary": {
      "averageIncome": 4650.00,
      "averageExpense": 2950.00,
      "averageNet": 1700.00,
      "trend": "stable"
    }
  }
}
```

#### Get Financial Health
```javascript
GET /api/analytics/financial-health
Authorization: Bearer <token>

// Response
{
  "success": true,
  "data": {
    "healthScore": 75,
    "metrics": {
      "savingsRate": {
        "value": 35.0,
        "target": 20.0,
        "status": "good",
        "score": 85
      },
      "expenseRatio": {
        "value": 65.0,
        "target": 70.0,
        "status": "good",
        "score": 80
      },
      "budgetAdherence": {
        "value": 92.0,
        "target": 80.0,
        "status": "excellent",
        "score": 95
      },
      "diversification": {
        "value": 60.0,
        "target": 70.0,
        "status": "fair",
        "score": 65
      }
    },
    "recommendations": [
      "Consider increasing your emergency fund",
      "Your budget adherence is excellent, keep it up!",
      "Try to diversify your expense categories"
    ]
  }
}
```

### File Upload

#### Upload Receipt
```javascript
POST /api/upload/receipt
Authorization: Bearer <token>
Content-Type: multipart/form-data

FormData: receipt (file)

// Response
{
  "success": true,
  "data": {
    "file": {
      "public_id": "receipts/abc123def456",
      "secure_url": "https://res.cloudinary.com/...",
      "resource_type": "image",
      "format": "jpg",
      "bytes": 154832,
      "file_type": "image",
      "original_name": "receipt_20230906.jpg"
    }
  }
}
```

#### Upload Avatar
```javascript
POST /api/upload/avatar
Authorization: Bearer <token>
Content-Type: multipart/form-data

FormData: avatar (file)
```

### Data Import/Export

#### Export Data
```javascript
GET /api/data/export?format=csv&type=transactions&startDate=2023-01-01&endDate=2023-12-31
Authorization: Bearer <token>

// Response: CSV file download
```

#### Import Data
```javascript
POST /api/data/import
Authorization: Bearer <token>
Content-Type: multipart/form-data

FormData: file (CSV file)

// Response
{
  "success": true,
  "data": {
    "imported": 150,
    "failed": 2,
    "errors": [
      {
        "row": 5,
        "error": "Invalid date format"
      },
      {
        "row": 12,
        "error": "Category not found"
      }
    ]
  }
}
```

## 📊 Data Models

### User
```typescript
interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  profileImage?: string;
  isVerified: boolean;
  preferences: {
    currency: 'USD' | 'EUR' | 'GBP' | 'INR' | 'JPY' | 'CAD' | 'AUD' | 'CNY';
    language: 'EN' | 'ES' | 'FR' | 'DE' | 'IT' | 'PT' | 'RU' | 'JA' | 'KO' | 'ZH';
    theme: 'light' | 'dark' | 'device';
    notifications: {
      expenseAlert: boolean;
      budgetAlert: boolean;
      tipsTricks: boolean;
    };
    security: {
      pinEnabled: boolean;
      fingerprintEnabled: boolean;
      faceIdEnabled: boolean;
    };
  };
  createdAt: string;
  updatedAt: string;
}
```

### Account
```typescript
interface Account {
  id: string;
  userId: string;
  name: string;
  type: 'wallet' | 'bank' | 'chase' | 'paypal' | 'citi';
  balance: number;
  color?: string;
  icon?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
```

### Transaction
```typescript
interface Transaction {
  id: string;
  userId: string;
  accountId: string;
  categoryId: string;
  type: 'income' | 'expense' | 'transfer';
  amount: number;
  description?: string;
  date: string;
  attachments: Attachment[];
  isRecurring: boolean;
  recurringConfig?: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
    interval: number;
    endDate?: string;
  };
  transferToAccountId?: string;
  createdAt: string;
  updatedAt: string;
}
```

### Category
```typescript
interface Category {
  id: string;
  userId: string;
  name: string;
  type: 'income' | 'expense';
  color?: string;
  icon?: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}
```

### Budget
```typescript
interface Budget {
  id: string;
  userId: string;
  name: string;
  amount: number;
  spent: number;
  remaining: number;
  percentage: number;
  period: 'weekly' | 'monthly' | 'yearly';
  startDate: string;
  endDate: string;
  categories: string[];
  alertThreshold: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
```

## ⚠️ Error Handling

The API returns consistent error responses:

```javascript
// Validation Error (400)
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "Please provide a valid email address"
    }
  ]
}

// Authentication Error (401)
{
  "success": false,
  "message": "Authentication required"
}

// Authorization Error (403)
{
  "success": false,
  "message": "Access denied"
}

// Not Found Error (404)
{
  "success": false,
  "message": "Resource not found"
}

// Server Error (500)
{
  "success": false,
  "message": "Internal server error"
}
```

## 🚦 Rate Limiting

- **Authentication endpoints:** 5 requests per 15 minutes per IP
- **Upload endpoints:** 10 requests per hour per user
- **Global limit:** 1000 requests per hour per user

When rate limited, the API returns:
```javascript
{
  "success": false,
  "message": "Too many requests, please try again later",
  "retryAfter": 900
}
```

## 💡 Frontend Integration Tips

### 1. Token Management
```javascript
// Store tokens securely
localStorage.setItem('accessToken', data.tokens.accessToken);
localStorage.setItem('refreshToken', data.tokens.refreshToken);

// Axios interceptor for automatic token attachment
axios.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;

// Handle token refresh
axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      try {
        const refreshToken = localStorage.getItem('refreshToken');
        const response = await axios.post('/api/auth/refresh-token', {
          refreshToken
        });
        const newAccessToken = response.data.data.accessToken;
        localStorage.setItem('accessToken', newAccessToken);
        axios.defaults.headers.common['Authorization'] = `Bearer ${newAccessToken}`;
        return axios.request(error.config);
      } catch (refreshError) {
        // Redirect to login
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);
```

### 2. File Uploads
```javascript
const uploadReceipt = async (file) => {
  const formData = new FormData();
  formData.append('receipt', file);
  
  try {
    const response = await axios.post('/api/upload/receipt', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.data.file;
  } catch (error) {
    console.error('Upload failed:', error);
  }
};
```

### 3. Pagination
```javascript
const getTransactions = async (page = 1, limit = 10, filters = {}) => {
  const params = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
    ...filters
  });
  
  const response = await axios.get(`/api/transactions?${params}`);
  return response.data.data;
};
```

### 4. Real-time Updates
Consider implementing WebSocket connections for real-time budget alerts and transaction updates.

### 5. Offline Support
Implement caching strategies for essential data like categories and account information.

## 🔧 Environment Configuration

Required environment variables for frontend:
```
REACT_APP_API_URL=http://localhost:3000/api
REACT_APP_UPLOAD_MAX_SIZE=10485760
REACT_APP_SUPPORTED_CURRENCIES=USD,EUR,GBP,INR,JPY,CAD,AUD,CNY
```

## 📱 Mobile Considerations

- Use secure storage for tokens (Keychain/Keystore)
- Implement biometric authentication flow
- Handle network connectivity issues
- Optimize for offline scenarios

---

**Need help?** Contact the backend team or check the API health endpoint: `GET /api/health`