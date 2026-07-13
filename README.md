# Multi-Store Stock Movement Application

This is a full-stack MERN application to manage product inventory levels across multiple stores. It includes role-based access controls for Admin vs Shopper, concurrency-safe stock updates, and atomic stock transfers.

## Prerequisites

You need Node.js (v18 or higher) and MongoDB.

Note that MongoDB transactions require a Replica Set to work. If you run a local database, ensure it is configured as a replica set, or use MongoDB Atlas.

The integration tests spin up their own in-memory replica set automatically, so no database configuration is needed to run the tests.

## Running the Application

### 1. Backend Setup

First, go into the backend folder
cd backend

Install the node packages
npm install

Create a .env file in the backend folder and add your configuration:
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key

Start the dev server
npm run dev

The backend server runs on http://localhost:5000.

### 2. Frontend Setup

Go into the frontend folder
cd ../frontend

Install the node packages
npm install

Start the dev server
npm run dev

The frontend runs on http://localhost:5173 (or whatever port Vite prints in your console).

## Running the Tests

To run the integration tests:
1. Make sure you are in the backend directory.
2. Run the test command
npm test

This will automatically launch the database server, run the tests, and exit.

## Assumptions and Design Decisions

- We enforce the rule that stock cannot go negative directly inside MongoDB using quantity filter query conditions. This prevents race conditions under high concurrency.
- We use MongoDB transactions to ensure atomic stock transfers. If any error happens during the transfer, the entire operation is rolled back.
- We wrote standard CSS in index.css to build a clean and responsive dashboard without bloating the package size with utility-first libraries.
