# Design Document: Multi-Store Stock Movement

This document describes the data model, concurrency strategy, and atomicity guarantees implemented in this application.

## Data Model

The application defines four main collections in MongoDB:

1. **Users (`User`)**:
   - `username` (unique, lowercase, trimmed string)
   - `password` (securely hashed using bcrypt)
   - `role` (enum: `admin`, `shopper`)

2. **Products (`Product`)**:
   - `name` (trimmed string)
   - `sku` (unique, uppercase, trimmed string)

3. **Stores (`Store`)**:
   - `name` (unique, trimmed string)

4. **Stock (`Stock`)**:
   - `product` (reference to Product)
   - `store` (reference to Store)
   - `quantity` (number, minimum value: 0)
   - **Indices**: A compound unique index on `{ product: 1, store: 1 }` prevents duplicate stock records for a product at the same store.

---

## Concurrency Control: Never-Negative Stock Guarantee

To ensure stock levels never drop below zero, even under heavy concurrent requests, the system enforces safety at the database level rather than using read-then-write logic in application code:

1. **Atomic Mongo Queries**:
   - When decrementing stock (either during negative adjustments or transfers), the database query filters by `quantity: { $gte: decrementAmount }`.
   - The update is executed using the `$inc` operator: `{ $inc: { quantity: -decrementAmount } }`.
2. **Result Verification**:
   - MongoDB matches and updates the document atomically using write locks.
   - If the current stock is less than `decrementAmount`, the query filter matches 0 documents. The update operation returns `nModified: 0`.
   - In the application code, we check the modified count. If no documents were modified, we abort the operation and return an appropriate HTTP status code (`400 Bad Request`) with a structured JSON error.

---

## Atomicity of Transfers

To guarantee that transfers are completely atomic (all-or-nothing), we use **MongoDB Transactions**:

1. **Session Setup**:
   - A Mongoose/MongoDB session is started (`mongoose.startSession()`), and a transaction is initiated (`session.startTransaction()`).
2. **Operations Flow**:
   - First, decrement the source store's stock using the atomic concurrency filter:
     ```javascript
     Stock.findOneAndUpdate(
       { product: productId, store: sourceStoreId, quantity: { $gte: transferQty } },
       { $inc: { quantity: -transferQty } },
       { session }
     )
     ```
   - If this operation returns null (due to insufficient stock or non-existent stock record), we immediately abort the transaction, rollback any changes, and return an error.
   - Second, increment the destination store's stock (using an upsert if the record does not exist):
     ```javascript
     Stock.findOneAndUpdate(
       { product: productId, store: destinationStoreId },
       { $inc: { quantity: transferQty } },
       { upsert: true, session }
     )
     ```
   - If both operations succeed, we commit the transaction (`session.commitTransaction()`).
   - If any error or validation failure occurs at any point, the catch block aborts the transaction (`session.abortTransaction()`), ensuring that no partial state (such as decrementing source without incrementing destination) is saved.
