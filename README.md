# 💰 Montra Finance - Complete Expense Tracker Backend

A comprehensive personal finance management API built with Node.js, Express, TypeScript, and MongoDB. Track expenses, manage budgets, analyze spending patterns, and gain financial insights.

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ 
- MongoDB Atlas account (or local MongoDB)
- Email service (Gmail recommended)

### Installation

1. **Clone and setup:**
   ```bash
   git clone <repository-url>
   cd expance_tracker_backend
   npm install
   ```

2. **Environment configuration:**
   ```bash
   # Copy and update .env file
   cp .env.example .env
   ```

3. **Start the server:**
   ```bash
   # Development
   npm run dev
   
   # Production
   npm run build
   npm start
   ```

## 📱 Complete Application Flow

### 🔐 **Phase 1: User Authentication & Setup**

#### Step 1: User Registration
**Endpoint:** `POST /api/auth/register`

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com", 
    "password": "SecurePass123",
    "phone": "+1234567890"
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully. Please check your email for verification code.",
  "data": {
    "user": {
      "id": "user_id_here",
      "name": "John Doe",
      "email": "john@example.com",
      "phone": "+1234567890",
      "isVerified": false
    }
  }
}
```

**📧 What happens next:**
- A 6-digit OTP is sent to the user's email
- User account is created but remains unverified
- Check your email inbox for the verification code

#### Step 2: Email Verification (OTP)
**Endpoint:** `POST /api/auth/verify-email`

**⚠️ Important:** Check the server console/logs for the OTP code during development.

```bash
curl -X POST http://localhost:3000/api/auth/verify-email \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "verificationCode": "123456"
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "Email verified successfully",
  "data": {
    "user": {
      "id": "user_id_here",
      "name": "John Doe", 
      "email": "john@example.com",
      "isVerified": true,
      "preferences": {
        "currency": "USD",
        "language": "EN",
        "theme": "light"
      }
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**✅ Account is now verified and ready to use!**

#### Step 3: Login (For Returning Users)
**Endpoint:** `POST /api/auth/login`

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "SecurePass123"
  }'
```

**💡 Save the tokens:** Store `accessToken` and `refreshToken` for API requests.

### 🏦 **Phase 2: Account Setup**

#### Step 4: Create Default Categories
**Endpoint:** `POST /api/categories/default`

```bash
curl -X POST http://localhost:3000/api/categories/default \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Response:** Creates 16 default categories (Food, Transportation, Salary, etc.)

#### Step 5: Create Financial Accounts
**Endpoint:** `POST /api/accounts`

```bash
# Create a wallet account
curl -X POST http://localhost:3000/api/accounts \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Wallet",
    "type": "wallet",
    "balance": 1000,
    "color": "#4CAF50",
    "icon": "💼"
  }'

# Create a bank account  
curl -X POST http://localhost:3000/api/accounts \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Chase Checking",
    "type": "bank", 
    "balance": 5000,
    "color": "#2196F3",
    "icon": "🏦"
  }'
```

### 💸 **Phase 3: Transaction Management**

#### Step 6: Record Transactions

**Add an Expense:**
```bash
curl -X POST http://localhost:3000/api/transactions \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "accountId": "ACCOUNT_ID_FROM_STEP_5",
    "categoryId": "FOOD_CATEGORY_ID",
    "type": "expense",
    "amount": 25.50,
    "description": "Lunch at Italian restaurant",
    "date": "2024-01-15T12:30:00.000Z"
  }'
```

**Add Income:**
```bash
curl -X POST http://localhost:3000/api/transactions \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "accountId": "ACCOUNT_ID_FROM_STEP_5",
    "categoryId": "SALARY_CATEGORY_ID",
    "type": "income",
    "amount": 3000,
    "description": "Monthly salary",
    "date": "2024-01-01T09:00:00.000Z"
  }'
```

**Transfer Between Accounts:**
```bash
curl -X POST http://localhost:3000/api/transfers \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "fromAccountId": "WALLET_ACCOUNT_ID",
    "toAccountId": "BANK_ACCOUNT_ID", 
    "amount": 100,
    "description": "Transfer to savings",
    "date": "2024-01-15T10:00:00.000Z"
  }'
```

#### Step 7: Upload Receipt (Optional)
```bash
curl -X POST http://localhost:3000/api/transactions/upload-receipt \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -F "receipt=@/path/to/receipt.jpg"
```

### 📊 **Phase 4: Budget Management**

#### Step 8: Create Budgets
```bash
curl -X POST http://localhost:3000/api/budgets \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Monthly Food Budget",
    "amount": 500,
    "period": "monthly",
    "categories": ["FOOD_CATEGORY_ID", "DINING_CATEGORY_ID"],
    "alertThreshold": 80,
    "startDate": "2024-01-01T00:00:00.000Z",
    "endDate": "2024-01-31T23:59:59.000Z"
  }'
```

#### Step 9: Monitor Budget Progress
```bash
curl -X GET http://localhost:3000/api/budgets/BUDGET_ID/progress \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### 📈 **Phase 5: Analytics & Insights**

#### Step 10: Access Financial Dashboard
```bash
curl -X GET "http://localhost:3000/api/analytics/dashboard?period=30d" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Response includes:**
- Total balance across all accounts
- Income vs expenses summary  
- Category-wise spending breakdown
- Recent transactions
- Budget progress
- Savings rate calculation

#### Step 11: Get Detailed Analytics

**Spending Summary:**
```bash
curl -X GET "http://localhost:3000/api/analytics/spending-summary?period=30d&groupBy=day" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Category Breakdown:**
```bash
curl -X GET "http://localhost:3000/api/analytics/category-breakdown?period=30d&type=expense" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Financial Health Score:**
```bash
curl -X GET http://localhost:3000/api/analytics/financial-health \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Trends Analysis:**
```bash
curl -X GET "http://localhost:3000/api/analytics/trends?period=90d" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### ⚙️ **Phase 6: Personalization**

#### Step 12: Customize Settings

**Update Currency:**
```bash
curl -X PUT http://localhost:3000/api/settings/currency \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"currency": "EUR"}'
```

**Update Theme:**
```bash
curl -X PUT http://localhost:3000/api/settings/theme \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"theme": "dark"}'
```

**Update Profile:**
```bash
curl -X PUT http://localhost:3000/api/users/profile \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Updated",
    "phone": "+1234567891"
  }'
```

### 🔔 **Phase 7: Notifications**

#### Step 13: Setup Push Notifications
```bash
curl -X POST http://localhost:3000/api/notifications/fcm-token \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"fcmToken": "your-fcm-token-here"}'
```

#### Step 14: Get Notifications
```bash
curl -X GET http://localhost:3000/api/notifications \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### 💾 **Phase 8: Data Management**

#### Step 15: Export Your Data
```bash
# Export as JSON
curl -X POST http://localhost:3000/api/data/export \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "format": "json",
    "dataTypes": ["accounts", "categories", "transactions", "budgets"]
  }'

# Export as CSV  
curl -X POST http://localhost:3000/api/data/export \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "format": "csv",
    "dataTypes": ["transactions"]
  }'
```

## 🔐 Authentication & Security

### Token Management

**Access Token:** Short-lived (15 minutes) - Used for API requests
**Refresh Token:** Long-lived (7 days) - Used to get new access tokens

### Refresh Access Token
```bash
curl -X POST http://localhost:3000/api/auth/refresh-token \
  -H "Content-Type: application/json" \
  -d '{"refreshToken": "YOUR_REFRESH_TOKEN"}'
```

### Password Reset Flow

1. **Request Reset:**
```bash
curl -X POST http://localhost:3000/api/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email": "john@example.com"}'
```

2. **Check email for reset link**

3. **Reset Password:**
```bash
curl -X POST http://localhost:3000/api/auth/reset-password/RESET_TOKEN \
  -H "Content-Type: application/json" \
  -d '{"password": "NewSecurePass123"}'
```

## 📊 Key Features Overview

### 💰 **Financial Management**
- **Multi-Account Support:** Wallet, Bank, PayPal, Chase, Citi
- **Transaction Types:** Income, Expense, Transfers
- **Categories:** 16+ default categories + custom categories
- **Receipt Management:** Upload and attach receipts to transactions
- **Recurring Transactions:** Set up automatic recurring income/expenses

### 📈 **Budgeting & Analytics**
- **Flexible Budgets:** Weekly, monthly, yearly periods
- **Budget Alerts:** Customizable threshold notifications
- **Financial Health Score:** AI-powered financial health assessment
- **Trend Analysis:** Track spending patterns over time
- **Category Insights:** Detailed breakdown of spending by category
- **Cash Flow Analysis:** Monitor money flow over time

### 🔧 **Customization**
- **Multi-Currency:** Support for USD, EUR, GBP, INR, JPY, CAD, AUD, CNY
- **Multi-Language:** English, Spanish, French, German, Italian, Portuguese, Russian, Japanese, Korean, Chinese
- **Themes:** Light, Dark, Device-default
- **Notifications:** Customizable push notification preferences

### 🛡️ **Security Features**
- **JWT Authentication:** Access and refresh token system
- **Email Verification:** OTP-based email verification
- **Password Security:** Bcrypt hashing with salt rounds
- **Rate Limiting:** Protection against API abuse
- **Input Validation:** Comprehensive request validation
- **File Upload Security:** Type and size restrictions

## 📱 Mobile App Integration

### Push Notifications
The API supports Firebase Cloud Messaging (FCM) for push notifications:

```bash
# Update FCM token
curl -X POST http://localhost:3000/api/notifications/fcm-token \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"fcmToken": "fcm-token-from-mobile-app"}'
```

### Real-time Updates
- Budget alerts when spending exceeds thresholds
- Transaction confirmations
- Weekly/monthly spending summaries
- Financial tips and insights

## 🧪 Testing with Postman

1. **Import Collection:** Use the provided Postman collection
2. **Set Environment:** Import and select the Montra Finance environment  
3. **Follow the Flow:** Start with registration → verification → login
4. **Auto-populated Variables:** IDs are automatically saved during testing

## 🚨 Important Notes

### OTP Verification During Development
- **Email OTP codes are logged to console** during development
- Check your server logs to see the verification code
- In production, users will receive emails with OTP codes

### Environment Variables
Required variables in `.env`:
```env
MONGODB_URI=your_mongodb_connection_string
JWT_ACCESS_SECRET=your_super_secret_access_key
JWT_REFRESH_SECRET=your_super_secret_refresh_key
EMAIL_HOST=smtp.gmail.com
EMAIL_USER=your_email@gmail.com  
EMAIL_PASS=your_app_password
```

### Rate Limits
- **General API:** 100 requests per 15 minutes
- **Auth Endpoints:** 5 requests per 15 minutes  
- **File Uploads:** 10 requests per 15 minutes

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Mobile App    │    │   Web App       │    │   Admin Panel   │
└─────────┬───────┘    └─────────┬───────┘    └─────────┬───────┘
          │                      │                      │
          └──────────────────────┼──────────────────────┘
                                 │
                    ┌─────────────▼───────────────┐
                    │     Montra Finance API      │
                    │   (Express + TypeScript)    │
                    └─────────────┬───────────────┘
                                 │
                    ┌─────────────▼───────────────┐
                    │       MongoDB Atlas         │
                    │     (Database + Storage)    │
                    └─────────────────────────────┘
```

## 🤝 Support

For issues and questions:
- Check the API health: `GET /api/health`
- Review server logs for debugging
- Test with Postman collection first
- Verify environment variables are set correctly

## 📄 License

This project is licensed under the ISC License.

---

## 🎯 Complete User Journey Example

Here's a complete example of a user's journey from registration to full app usage:

### Day 1: Setup
```bash
# 1. Register
POST /api/auth/register (user data)
# 2. Verify email  
POST /api/auth/verify-email (OTP from email/console)
# 3. Create default categories
POST /api/categories/default
# 4. Create accounts
POST /api/accounts (wallet, bank accounts)
```

### Day 1-30: Regular Usage  
```bash
# Daily: Add transactions
POST /api/transactions (expenses, income)
# Weekly: Check budget progress  
GET /api/budgets/budget-id/progress
# Monthly: Review analytics
GET /api/analytics/dashboard?period=30d
```

### Ongoing: Advanced Features
```bash
# Setup budgets
POST /api/budgets (monthly budgets)
# Export data
POST /api/data/export (backup)
# Customize settings
PUT /api/settings/* (preferences)
```

**Start your financial journey today! 💰📊🚀**