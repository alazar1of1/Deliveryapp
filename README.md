# SwiftDrop — Delivery Management Web Application

A clean, responsive full-stack Delivery Management Web Application built with **React.js + Tailwind CSS** on the frontend and **Node.js + Express.js + MongoDB** on the backend, supporting **Admin**, **Customer**, and **Delivery Person** roles with **JWT + bcrypt** authentication and **Cash on Delivery** checkout.

## Folder Structure

```text
├── backend/
│   ├── config/db.js
│   ├── middleware/
│   │   ├── auth.js         # JWT verification & role-based access control
│   │   ├── upload.js       # Multer local image upload configuration
│   │   └── validate.js     # Express-validator error handler
│   ├── models/
│   │   ├── User.js
│   │   ├── Category.js
│   │   ├── Product.js
│   │   └── Order.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── categoryRoutes.js
│   │   ├── productRoutes.js
│   │   ├── orderRoutes.js
│   │   ├── adminRoutes.js
│   │   └── deliveryRoutes.js
│   ├── tests/api.test.js   # Integration tests with MongoDB
│   ├── app.js
│   ├── server.js
│   ├── seed.js             # Sample admin, delivery, customer, categories & products
│   └── .env.example
└── frontend/
    ├── public/images/      # Local hero & product illustrations
    ├── src/
    │   ├── api/axios.js
    │   ├── components/
    │   ├── context/
    │   ├── pages/
    │   │   ├── admin/
    │   │   └── delivery/
    │   └── utils/
    └── vite.config.js
```

## Setup & Running

### 1. Backend Setup

```bash
cd backend
npm install
```

Configure `backend/.env` (a default `.env` is already included):
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/delivery_management
JWT_SECRET=delivery_mgmt_dev_secret_2026
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Seed initial users, categories, and products into MongoDB:
```bash
npm run seed
```

Start the backend server:
```bash
npm run dev
```

*(Note: If you do not have a local MongoDB daemon installed and want to run an instant temporary in-memory MongoDB demo, set `USE_MEMORY_DB=true` before running `npm start`.)*

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Default Seeded Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@swiftdrop.com` | `password123` |
| Delivery Person | `delivery1@swiftdrop.com` | `password123` |
| Delivery Person | `delivery2@swiftdrop.com` | `password123` |
| Customer | `customer@swiftdrop.com` | `password123` |

## Testing

Run backend API + MongoDB integration tests:
```bash
cd backend
npm test
```

Build the frontend for production:
```bash
cd frontend
npm run build
```
