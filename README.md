# Multi-Store Stock Movement (MERN)

This is a full-stack MERN application designed to manage product stock levels across multiple stores with role-based access control, atomic transfers, and a dynamic real-time inventory matrix.

---

## Features

1. **Authentication & Authorization**:
   - Register and login with secure bcrypt password hashing and JWT token authentication.
   - Dual roles: `admin` (can create products/stores, adjust stock, and transfer stock) and `shopper` (read-only view of products and stock).
2. **Atomic Transfers**:
   - Multi-document transactions using MongoDB Sessions to guarantee all-or-nothing transfers.
3. **Concurrency Safety**:
   - Enforced never-negative stock levels at the data layer using atomic conditional MongoDB updates.
4. **Low-Stock Filtering**:
   - Easily query stock levels at or below a user-defined threshold computed on the backend.
5. **Modern Dashboard UI**:
   - A glassmorphic dark-theme UI with Outfit typography and real-time product-store matrix grid.

---

## Prerequisites

- **Node.js**: Version 18 or higher.
- **MongoDB**: A local or cloud MongoDB database instance.
  - **Important**: To run atomic transfers, MongoDB requires a **Replica Set** to support transactions. You can use MongoDB Atlas (which runs replica sets automatically) or initialize a local replica set.
  - *Note*: The automated test suite starts an in-memory replica set automatically, so no external MongoDB setup is required to run the tests.

---

## Installation & Setup

### 1. Clone the Repository & Environment Configuration

1. In the `backend` folder, copy the example environment file:
   ```bash
   cp backend/.env.example backend/.env
   ```
2. Configure the following environment variables in `backend/.env` (a default configured `.env` has been created for you):
   - `PORT`: Server port (default `5000`).
   - `MONGO_URI`: MongoDB connection string (must be a replica set URL, e.g., `mongodb://localhost:27017/multistore_stock` or MongoDB Atlas link).
   - `JWT_SECRET`: Random secret key for JWT token hashing.
   - `NODE_ENV`: Set to `development` or `production`.

### 2. Run the Backend

1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Install the backend dependencies:
   ```bash
   npm install
   ```
3. Start the backend development server:
   ```bash
   npm run dev
   ```
   The backend will be running at `http://localhost:5000`.

### 3. Run the Frontend

1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install the frontend dependencies:
   ```bash
   npm install
   ```
3. Start the frontend development server:
   ```bash
   npm run dev
   ```
   The frontend will be running at `http://localhost:3000` (or the port specified in `vite.config.js`).

---

## Running Automated Tests

The backend includes integration tests covering authentication, role verification, positive/negative adjustments, correct end-to-end atomic transfers, transfer boundary conditions, and concurrent request safety (never-negative stock verification).

To run tests:
1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Run the test suite:
   ```bash
   npm test
   ```
   *Note: The test suite uses `mongodb-memory-server` to automatically spin up a temporary, in-memory MongoDB replica set. You do not need to have a running database instance to run tests.*

---

## Assumptions & Trade-offs

1. **MongoDB Transactions**: Using transactions is standard for ensuring atomicity of transfers between separate store stock documents. To make this locally run without requiring manual setup from a clean clone, we configured the integration tests to use an in-memory replica set.
2. **Compound Unique Index**: We added a compound unique index on `{ product: 1, store: 1 }` in the `Stock` schema. This simplifies queries and ensures there is only ever one stock record per product/store combination.
3. **No Frontend CSS Libraries**: We styled the frontend with pure Vanilla CSS, utilizing modern visual aesthetics like glassmorphism and custom CSS variables, keeping the bundle fast and free of external visual dependencies.
