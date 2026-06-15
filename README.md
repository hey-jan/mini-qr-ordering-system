# Bistro Noir: Mini QR Ordering System

Bistro Noir is a modern, premium self-service restaurant QR ordering system designed with a high-end dark-aesthetic theme ("Bistro Noir"). It provides a frictionless dining experience where customers scan a QR code placed on their table, browse the menu, add items to their cart, and complete a simulated electronic payment checkout. Orders are tracked in real-time by kitchen staff via an interactive Admin Dashboard.

---

## Key Features

1.  **Customer Menu View (Mobile Responsive):**
    *   Responsive design mimicking a native mobile web application, centered on desktop screens.
    *   Interactive menu catalog fetching real-time items from the backend database.
    *   Category filters ("All", "Burgers", "Drinks", "Desserts", "Sides") and a dynamic search box.
    *   Loading skeleton states and error boundaries.
2.  **Shopping Cart Drawer:**
    *   Floating cart button with live count.
    *   Slide-out drawer containing cart items, quantity triggers, and item removal actions.
    *   Subtotal, 12% VAT, 5% Service Charge, and final checkout total calculations.
3.  **QR Table Parameter Auto-Detection:**
    *   URL parameters (e.g. `?table=5`) are automatically read.
    *   The detected table number is locked into the customer ordering process and cannot be modified, preventing dining mix-ups.
    *   Manual table selection fallback is triggered if no table param is scanned.
4.  **Mock Payment Gateways & Simulation:**
    *   Simulated payment processors for **GCash** and **Credit/Debit Card** transactions.
    *   Allows toggling **Success** or **Failure** outcomes in the UI for interview demonstration.
    *   Includes dynamic spinner loading gateways.
5.  **Admin Management Dashboard:**
    *   Real-time queue tracking active customer orders and table numbers.
    *   Order detail dropdowns showing quantity lists and special notes.
    *   Actions to mark payments as paid, update order state (Pending -> Preparing -> Completed), or cancel orders.
6.  **Interactive Table QR Code Generator:**
    *   Staff utility inside the Admin Console to generate table-specific QR codes (pointing to `/?table=X`).
    *   Instant canvas rendering and image download capability.

---

## Architectural Highlights

*   **Transactional Order Security:** The system processes order submissions using SQL Transactions. If inserting items or logging parent totals fails at any stage, the transaction automatically rolls back to ensure zero database corruption.
*   **Server-Side Pricing Validation:** To prevent client-side price tampering (e.g. modifying total amounts in transit), the server fetches product costs directly from the MySQL database and computes all final invoice amounts.
*   **Price Snapshotting:** To maintain accurate financial auditing, product prices at checkout are saved directly into the `order_items` schema, preserving record history if items undergo pricing updates in the future.

---

## Installation & Setup Guide

### Prerequisites
*   [Node.js](https://nodejs.org/) (Version 16 or higher)
*   [MySQL Server](https://www.mysql.com/)

---

### Step 1: Database Setup
1.  Open your MySQL command line client or Workbench.
2.  Import the database schema and seed data by running the following command in your terminal from the project's root folder:
    *   **In PowerShell (Windows):**
        ```powershell
        Get-Content database/schema.sql | mysql -u root -p
        ```
    *   **In standard Command Prompt (`cmd`):**
        ```cmd
        mysql -u root -p < database/schema.sql
        ```
    *(Type your database password when prompted and press Enter).*
This will create a database named `qr_ordering` and set up the tables (`products`, `orders`, `order_items`) populated with gourmet menu items.

---

### Step 2: Backend Configuration
1.  Navigate to the `backend/` folder and duplicate the environment template:
    *   Rename `backend/.env.example` to `backend/.env`.
2.  Open `backend/.env` and update your MySQL password:
    ```env
    PORT=5000
    DB_HOST=localhost
    DB_USER=root
    DB_PASSWORD=your_mysql_password_here
    DB_NAME=qr_ordering
    ```

---

### Step 3: Package Installation
In the root directory, run the following commands to install dependencies:
```bash
# 1. Install root script runners
npm install

# 2. Install backend dependencies
npm run install:backend

# 3. Install frontend dependencies
npm run install:frontend
```

---

### Step 4: Running the Application
You can run both the frontend and backend servers concurrently. Open your terminal in the root directory and start them:

1.  **Start the Backend API:**
    ```bash
    npm run dev:backend
    ```
    *Starts the Express server on `http://localhost:5000`. You should see `[Database] Connection successful.` in the terminal logs.*

2.  **Start the Frontend Client (Open a second terminal):**
    ```bash
    npm run dev:frontend
    ```
    *Starts the React-Vite app on `http://localhost:5173`.*

---

## Verification & Usage Guide

1.  **Scanning simulation:** Open `http://localhost:5173/?table=7`. Notice how the header locks to **Table 7**.
2.  **Checkout Flow:** Add the *Angus Burger* and *Truffle Fries* to your cart. Click **View Cart** -> **Proceed to Checkout**. Enter your name, select **GCash**, toggle the simulation switch to green (Success), and click **Place Order**.
3.  **Fulfillment View:** Look at the top right of the header and click the **Settings icon** (Admin Dashboard). The order placed in Step 2 will appear in real-time under Table 7. Start cooking by clicking **Prepare**, and complete the transaction by clicking **Complete**.
4.  **QR Printing:** Go to the **Table QR Setup** panel in the admin sidebar, select a new table number (e.g. 12), click **Generate**, and click **Download** to save the QR code!
