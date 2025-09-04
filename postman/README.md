# Montra Finance API - Postman Collection

This folder contains the complete Postman collection and environment files for testing the Montra Finance API.

## Files Included

1. **`Montra Finance API.postman_collection.json`** - Complete API collection with all endpoints
2. **`Montra Finance Environment.postman_environment.json`** - Environment variables for the API
3. **`README.md`** - This documentation file

## How to Import

### 1. Import Collection
1. Open Postman
2. Click **Import** button
3. Select **`Montra Finance API.postman_collection.json`**
4. Click **Import**

### 2. Import Environment
1. Click the **Environment** dropdown (top-right)
2. Click **Import**
3. Select **`Montra Finance Environment.postman_environment.json`**
4. Click **Import**
5. Select **"Montra Finance Environment"** from the dropdown

## Environment Variables

| Variable | Description | Auto-populated |
|----------|-------------|----------------|
| `baseUrl` | API base URL | ✅ Set to `http://localhost:3000/api` |
| `accessToken` | JWT access token | ✅ Auto-set on login |
| `refreshToken` | JWT refresh token | ✅ Auto-set on login |
| `userId` | Current user ID | ✅ Auto-set on login |
| `accountId` | Sample account ID | ✅ Auto-set on account creation |
| `categoryId` | Sample category ID | ✅ Auto-set on category creation |
| `transactionId` | Sample transaction ID | ✅ Auto-set on transaction creation |
| `budgetId` | Sample budget ID | ✅ Auto-set on budget creation |
| `notificationId` | Sample notification ID | ✅ Auto-set on notification creation |

## API Testing Flow

### 🚀 Quick Start (Recommended Order)

1. **Health Check** - Test if API is running
2. **Register User** - Create a new user account
3. **Verify Email** - Verify the user email (use verification code from logs)
4. **Login User** - Login and get authentication tokens
5. **Create Default Categories** - Set up default expense/income categories
6. **Create Account** - Create a financial account (wallet, bank, etc.)
7. **Create Transaction** - Add income/expense transactions
8. **Create Budget** - Set up a budget for spending categories
9. **Get Dashboard** - View comprehensive analytics
10. **Explore Other Endpoints** - Test remaining functionality

### 🔐 Authentication Flow

The collection includes automatic token management:

- **Login** requests automatically save `accessToken` and `refreshToken`
- **Refresh Token** requests automatically update tokens
- All protected endpoints use the `{{accessToken}}` variable
- Collection-level auth is set up with Bearer token

### 📊 Available Endpoint Categories

#### **Authentication** (`/auth`)
- Register, login, logout
- Email verification & password reset
- Token refresh & user profile

#### **Users** (`/users`)
- Profile management
- Preferences & security settings
- Avatar upload

#### **Accounts** (`/accounts`)
- Create & manage financial accounts
- Account balance history
- Account-specific transactions

#### **Categories** (`/categories`)
- Expense & income categories
- Default categories setup
- Custom category management

#### **Transactions** (`/transactions`)
- Income, expense & transfer transactions
- Receipt uploads
- Transaction search
- Bulk operations
- Recurring transactions

#### **Budgets** (`/budgets`)
- Budget creation & management
- Budget progress tracking
- Budget alerts
- Budget reset functionality

#### **Analytics** (`/analytics`)
- Financial dashboard
- Spending & income summaries
- Category breakdowns
- Financial trends
- Health scoring
- Cash flow analysis

#### **Transfers** (`/transfers`)
- Money transfers between accounts
- Transfer history

#### **Notifications** (`/notifications`)
- Push notification management
- FCM token updates
- Read/unread status

#### **Settings** (`/settings`)
- Currency & language settings
- Theme preferences
- Notification settings

#### **Data Management** (`/data`)
- Data export (JSON/CSV)
- Data import with validation
- Import templates

#### **System** (`/system`)
- Health checks
- API information

## Sample Test Data

### User Registration
```json
{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "Password123",
    "phone": "+1234567890"
}
```

### Account Creation
```json
{
    "name": "My Wallet",
    "type": "wallet",
    "balance": 1000,
    "color": "#4CAF50",
    "icon": "💼"
}
```

### Expense Transaction
```json
{
    "accountId": "{{accountId}}",
    "categoryId": "{{categoryId}}",
    "type": "expense",
    "amount": 25.50,
    "description": "Lunch at restaurant",
    "date": "2024-01-15T12:30:00.000Z"
}
```

### Budget Creation
```json
{
    "name": "Monthly Food Budget",
    "amount": 500,
    "period": "monthly",
    "categories": ["{{categoryId}}"],
    "alertThreshold": 80,
    "startDate": "2024-01-01T00:00:00.000Z",
    "endDate": "2024-01-31T23:59:59.000Z"
}
```

## Response Examples

### Successful Login Response
```json
{
    "success": true,
    "message": "Login successful",
    "data": {
        "user": {
            "id": "user_id_here",
            "name": "John Doe",
            "email": "john@example.com",
            "preferences": {
                "currency": "USD",
                "theme": "light"
            }
        },
        "accessToken": "jwt_access_token_here",
        "refreshToken": "jwt_refresh_token_here"
    }
}
```

### Dashboard Analytics Response
```json
{
    "success": true,
    "data": {
        "overview": {
            "totalBalance": 1000,
            "totalIncome": 3000,
            "totalExpenses": 500,
            "netSavings": 2500,
            "savingsRate": 83.33
        },
        "categoryBreakdown": [...],
        "recentTransactions": [...],
        "budgetProgress": [...]
    }
}
```

## Error Handling

The API returns consistent error responses:

```json
{
    "success": false,
    "message": "Error description",
    "errors": [
        {
            "field": "email",
            "message": "Email is required",
            "value": ""
        }
    ]
}
```

## Rate Limiting

The API includes rate limiting:
- **General endpoints**: 100 requests per 15 minutes
- **Authentication endpoints**: 5 requests per 15 minutes
- **Upload endpoints**: 10 requests per 15 minutes

## Notes

- Make sure the server is running on `http://localhost:3000` before testing
- The collection includes automatic token management via test scripts
- File upload endpoints use `form-data` format
- All dates should be in ISO 8601 format
- Monetary amounts are in decimal format (e.g., 25.50)

## Support

If you encounter any issues:
1. Ensure the server is running (`npm run dev`)
2. Check the console for error messages
3. Verify environment variables are set correctly
4. Test the health check endpoint first

Happy testing! 🚀