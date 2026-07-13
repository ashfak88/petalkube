# System Design

This document covers the database models, concurrency strategy, and how transfers are kept atomic.

## Data Models

The system uses four MongoDB collections:

Users: Stores username (unique, lowercase), password (hashed with bcrypt), and role (either admin or shopper).
Products: Stores product name and its unique sku (uppercase).
Stores: Stores store name.
Stock: Connects product and store with a quantity field. A compound index on product and store prevents duplicate stock documents for the same product at the same store.

## Concurrency Control (Never-Negative Stock)

Instead of doing a read-then-write check in the Node.js application layer (which is prone to race conditions when multiple admins perform updates at the exact same time), safety is handled directly at the database query level.

1. When decrementing stock, we query using quantity: { $gte: decrementAmount }.
2. We then decrement the stock atomically using $inc operator.
3. If the stock level in the database is less than the requested decrement amount, the filter fails to match the document and nModified is 0.
4. If no document was modified, the application controller aborts the operation and returns a 400 Bad Request HTTP error.

This is verified by the concurrency tests which send 5 simultaneous requests trying to deplete a stock level of 10. Only 3 succeed, and 2 fail, leaving exactly 1 unit of stock without any race conditions.

## Atomicity of Transfers

To guarantee that transfers between two stores fully succeed or fully fail as a single unit, we use MongoDB sessions and transactions.

1. We start a transaction using startSession.
2. We try to decrement the quantity of the product at the source store using the never-negative filter above. If it fails (insufficient stock or no stock document), we immediately abort the transaction and rollback.
3. If the source store decrement succeeds, we increment the destination store's stock using an upsert (so if the stock document doesn't exist yet, it gets created automatically).
4. If both steps succeed, we commit the transaction.
5. If an error is thrown or any check fails, the transaction is rolled back completely via abortTransaction. This ensures that we never decrement the source without incrementing the destination.
