# Nero: Mini QR Ordering System

Nero is a modern, high-end, self-service restaurant QR ordering system designed with a premium dark-aesthetic theme ("Nero"). It provides a frictionless dining experience where customers scan a table-specific QR code, browse a digital menu catalog, add gourmet items to their cart, and complete a simulated electronic payment checkout. Orders are tracked and fulfilled in real-time by kitchen staff via an interactive Admin Dashboard.

---

## 🏗️ Architectural Overview & Design System

The system is built on a decoupled monorepo architecture consisting of a **React + TypeScript + Vite frontend client**, an **Express.js + Node.js backend server**, and a **MySQL relational database**. 

```mermaid
graph TD
    subgraph Client [Frontend React App]
        CU[Customer Menu UI] --> CC[Cart Context]
        CM[Checkout Modal] --> CC
        AD[Admin Dashboard] --> PM[QR Generator Utility]
    end
    subgraph Server [Backend Express API]
        R_Prod[Products Routes]
        R_Ord[Orders Routes]
        R_Auth[Admin Auth Routes]
    end
    subgraph DB [MySQL Database]
        T_Prod[(Products Table)]
        T_Ord[(Orders Table)]
        T_Items[(Order Items Table)]
        T_Users[(Users Table)]
    end

    CU -->|HTTP GET /api/products| R_Prod
    CM -->|HTTP POST /api/orders| R_Ord
    AD -->|HTTP GET/PUT /api/orders| R_Ord
    AD -->|HTTP POST /api/auth| R_Auth

    R_Prod --> T_Prod
    R_Ord --> T_Ord
    R_Ord --> T_Items
    R_Auth --> T_Users
```

### 🎨 Nero Design System
The visual style is defined by a luxurious, high-end dark bistro aesthetic utilizing:
*   **Colors**: Sleek dark slate base (`#090A0F`), modern surface panels (`#12131A`), and rich gold accents (`#D4AF37`) to create an immediate feeling of premium quality.
*   **Glassmorphism**: Backdrop blur effects (`blur(20px)`) and subtle border glows to make interactive items hover above the interface.
*   **Micro-animations**: Smooth hover transitions, list item slide-ins (`slideUp`), and glow pulses (`pulse`) to enhance the user experience.
*   **Typography**: Clean, geometric sans-serif (`Inter`) for data-heavy sections, and high-fashion display typography (`Outfit`) for headers and titles.

---

## 🌟 Core Features & Workflows

### 1. Locked Table Parameter Auto-Detection
*   **Mechanic**: When a customer scans a table QR code, they are directed to the website with a URL parameter (e.g. `http://localhost:5173/?table=5`).
*   **Security Lock**: The application automatically reads the `?table=5` URL query, locked-in to the user session, and explicitly displays **Table 5** in the header. The user cannot edit or modify their table number during the session, eliminating table mix-ups.
*   **Fallback**: If no URL parameter is detected (e.g., direct navigation), the app prompts the user to select their table number from a visual table selector modal before ordering.

### 2. Interactive Menu & Smart Cart
*   **Dynamic Catalog**: Pulls direct database items grouped by category ("Burgers", "Mains", "Drinks", "Desserts", "Sides").
*   **Instant Search**: Client-side filtering across names and descriptions.
*   **Floating Cart Drawer**: Slides open from the side containing item summaries, live subtotal calculators, and localized taxes/charges:
    *   **VAT**: 12% Government Tax
    *   **Service Charge**: 5% Restaurant Service Charge
    *   **Final Total**: Computed on the fly.

### 3. Payment Simulation & Gateways
*   Simulated integrations for **GCash** (e-wallet) and **Credit/Debit Card** checkout.
*   Includes a **payment outcome toggle** directly in the UI. Demonstrators can switch this toggle to "Success" or "Failure" to test how the system reacts to payment failures (displays clean alerts) versus payment success (submits order, shows success splash screen).

### 4. Admin Management Dashboard (Kitchen Console)
*   **Real-time Order Queue**: Displays orders in a clean grid showing the table number, customer name, date, total amount, and visual status badges.
*   **Accordion Details**: Tap an order to slide down and view the exact items ordered, quantities, unit prices, and custom notes/requests.
*   **State Machine Pipeline**: Staff can progress orders through their lifecycle:
    `Pending (Unpaid)` ➡️ `Preparing (In Kitchen)` ➡️ `Completed (Served)` or ➡️ `Cancelled`.
*   **Session Security**: Secure login screen protecting the Admin Dashboard using salted SHA-256 password hashing.

### 5. Table QR Code Generator Utility
*   Accessible inside the Admin Dashboard.
*   Generates custom high-resolution table QR codes on the fly pointing to `/?table=X`.
*   Includes an instant **Print Preview Sheet** formatting printable table standees (containing the QR code, table number, and instructions) in a printer-friendly CSS layout.

---

## 🛡️ Database & Backend Integrity

The backend API implements three crucial e-commerce security standards:
1.  **Server-Side Price Validation**: To prevent malicious users from tampering with prices in transit (e.g., using inspect element to modify cart item prices before sending), the frontend only sends product IDs and quantities. The Express backend fetches the actual prices from the database and recalculates all totals, taxes, and service charges server-side.
2.  **Transactional Consistency (ACID)**: Inserting an order requires writing to two database tables: `orders` and `order_items`. If writing an item fails (or database connection drops midway), the backend automatically **rolls back** the SQL transaction so no corrupted partial data is ever saved.
3.  **Price Snapshotting**: Menu prices change over time due to inflation or specials. The system copies the *current* unit price directly into `order_items` at checkout. This ensures historical sales records remain accurate even if the base product price in the `products` table is updated later.

---

## 📂 Project Directory Structure

```text
mini-qr-ordering-system/
├── backend/                  # Express.js REST API
│   ├── routes/               # API Router Handlers
│   │   ├── auth.js           # Admin Login Router
│   │   ├── orders.js         # Order Submission & Pipeline Router
│   │   └── products.js       # Menu Fetching Router
│   ├── utils/                # Hashing & Token Helpers
│   │   └── auth.js
│   ├── db.js                 # MySQL Pool Client Configuration
│   ├── server.js             # API Server Entry Point
│   ├── .env.example          # Environment Template
│   └── package.json          # Backend Dependencies
├── database/                 # Database Schema & Seed Data
│   └── schema.sql            # MySQL Database DDL & Seed Script
├── frontend/                 # React SPA (Vite + TypeScript)
│   ├── public/               # Static assets & menu photos
│   ├── src/                  # React Source Code
│   │   ├── components/       # Visual Modules
│   │   │   ├── AdminDashboard.tsx # Kitchen Panel & QR Print Utility
│   │   │   ├── CartDrawer.tsx     # Shopping Drawer
│   │   │   ├── CheckoutModal.tsx  # Payment Simulator Gateways
│   │   │   ├── Login.tsx          # Admin Access Form
│   │   │   ├── Menu.tsx           # Category Cards & Search Catalog
│   │   │   └── ProductCard.tsx    # Premium Item Cards
│   │   ├── context/          # State Context Providers
│   │   │   └── CartContext.tsx# Shopping Cart State Provider
│   │   ├── App.css           # General overrides
│   │   ├── App.tsx           # App Bootstrap Coordinator
│   │   ├── config.ts         # Server Endpoint Constants
│   │   ├── index.css         # Complete Nero CSS design system
│   │   ├── main.tsx          # Client Entry Point
│   │   └── types.ts          # Shared TypeScript Interfaces
│   ├── tsconfig.json         # TypeScript Settings
│   └── package.json          # Frontend Client Dependencies
├── qr_codes/                 # Root directory for generated QR pngs
├── generate-qrcodes.js       # Script to generate 10 high-res QR codes
├── run-network.js            # Smart script for Local Wi-Fi network testing
└── package.json              # Monorepo Scripts
```

---

## 🗄️ Database Schema Design

The MySQL schema (`qr_ordering`) is optimized with relational integrity constraints and cascading deletions:

### 1. `products`
Stores the gourmet menu items displayed to customers.
*   `id` (INT, Primary Key, Auto Increment)
*   `name` (VARCHAR(100), Not Null)
*   `description` (TEXT)
*   `price` (DECIMAL(10,2), Not Null)
*   `category` (VARCHAR(50), Not Null)
*   `image_url` (VARCHAR(255))
*   `is_available` (TINYINT(1), Default 1)

### 2. `orders`
Stores order parent records.
*   `id` (VARCHAR(36), Primary Key) - UUID generated to prevent order identifier guessing.
*   `table_number` (INT, Not Null)
*   `customer_name` (VARCHAR(100), Not Null)
*   `total_amount` (DECIMAL(10,2), Not Null)
*   `payment_method` (VARCHAR(50), Not Null)
*   `payment_status` (ENUM('pending', 'paid', 'failed'), Default 'pending')
*   `order_status` (ENUM('pending', 'preparing', 'completed', 'cancelled'), Default 'pending')
*   `notes` (TEXT)
*   `created_at` (TIMESTAMP, Default Current_Timestamp)

### 3. `order_items`
Intersection table resolving the Many-to-Many relationship between `orders` and `products`.
*   `id` (INT, Primary Key, Auto Increment)
*   `order_id` (VARCHAR(36), Foreign Key references `orders(id)` on delete cascade)
*   `product_id` (INT, Foreign Key references `products(id)` on delete restrict)
*   `quantity` (INT, Not Null)
*   `price` (DECIMAL(10,2), Not Null) - Unit price snapshot at purchase.

### 4. `users`
Admin staff console credentials.
*   `id` (INT, Primary Key, Auto Increment)
*   `username` (VARCHAR(50), Unique, Not Null)
*   `password_hash` (VARCHAR(255), Not Null) - Stored securely.
*   `role` (VARCHAR(20), Default 'admin')

---

## 🛠️ Step-by-Step Installation & Setup

### Prerequisites
*   [Node.js](https://nodejs.org/) (v16.0.0 or higher)
*   [MySQL Server](https://dev.mysql.com/downloads/installer/) (Running on localhost)

### Step 1: Initialize Database
1.  Open your MySQL Command Line Client or Workbench.
2.  Run the command below in your terminal from the project's root folder:
    *   **Windows PowerShell**:
        ```powershell
        Get-Content database/schema.sql | mysql -u root -p
        ```
    *   **Command Prompt (cmd)**:
        ```cmd
        mysql -u root -p < database/schema.sql
        ```
3.  Enter your database root password when prompted. This creates the database and populates it with 24 gourmet menu items and a default admin user.

### Step 2: Configure Environment Variables
1.  Navigate into the `backend/` directory:
2.  Duplicate the environment template file:
    *   Rename `backend/.env.example` to `backend/.env`.
3.  Open `backend/.env` and insert your actual MySQL root password:
    ```env
    PORT=5000
    DB_HOST=localhost
    DB_USER=root
    DB_PASSWORD=your_mysql_password_here
    DB_NAME=qr_ordering
    ```

### Step 3: Install Package Dependencies
From the project root folder, execute the following script pipeline to install all components:
```bash
# 1. Install root monorepo scripts
npm install

# 2. Install backend Express packages
npm run install:backend

# 3. Install frontend React-Vite packages
npm run install:frontend
```

---

## ⚙️ Running the Application

Choose one of the two modes below to launch the servers:

### Option A: Local Network Wi-Fi Testing Mode (Recommended 📱)
If you want to test the ordering flow using your mobile phone by scanning the QR codes, run this command in the root folder:
```bash
node run-network.js
```
*   **What this does**: It detects your computer's local IP address, configures the frontend client config automatically, updates the 10 QR code PNG files in `/qr_codes` pointing to that IP, and starts both Express and React concurrently.
*   **Testing**: Ensure your phone is connected to the same Wi-Fi network. Scan any QR code image inside the `/qr_codes` directory or navigate to `http://<YOUR_IP>:5173/?table=<NUMBER>`.

### Option B: Localhost Development Mode (Desktop Only 💻)
If you are only running and testing locally on your computer:
1.  **Start Backend API**:
    ```bash
    npm run dev:backend
    ```
    *(API will listen on `http://localhost:5000`)*
2.  **Start Frontend Client** (Open a second terminal window):
    ```bash
    npm run dev:frontend
    ```
    *(Vite server will start on `http://localhost:5173`)*

---

## 📋 Script Reference Table

Run these commands from the project root directory:

| Command | Action / Description |
| :--- | :--- |
| `node run-network.js` | Launches frontend/backend concurrently on your local Wi-Fi IP and regenerates QR codes. |
| `node generate-qrcodes.js` | Manually regenerates high-res QR codes for tables 1–10. |
| `npm run dev:backend` | Starts backend server in development mode (reloads on changes). |
| `npm run dev:frontend` | Starts Vite React client in development mode on localhost. |
| `npm run install:backend` | Installs backend dependencies. |
| `npm run install:frontend`| Installs frontend dependencies. |
| `npm run build:frontend` | Compiles the production build of the React app. |

---

## 🚀 Verification & Demo Walkthrough

Follow these steps to demonstrate the system end-to-end:

1.  **Initialize the UI Order Lock**:
    *   Navigate to `http://localhost:5173/?table=4`.
    *   Observe the navbar header displaying **Table 4** locked-in.
2.  **Browse and Select**:
    *   Filter products by clicking the **Burgers** or **Sides** tabs.
    *   Use the search bar to locate the *"Truffle Mushroom Swiss Burger"*.
    *   Click **Add to Cart** to view the item slide into the shopping cart.
3.  **Place Order (Simulate Checkout)**:
    *   Click **View Cart** ➡️ **Proceed to Checkout**.
    *   Input a customer name (e.g., "John Doe") and add special notes (e.g., "No onions").
    *   Select **GCash** as the payment method.
    *   Ensure the **Payment Outcome Toggle** is set to **Success** (Green).
    *   Click **Place Order**. A loading payment screen will simulate the gateway before showing the order confirmation.
4.  **Manage and Fulfill (Kitchen View)**:
    *   Click the **Gear Icon** in the top right of the customer view header to access the Admin Login.
    *   Enter the credentials:
        *   **Username**: `admin`
        *   **Password**: `admin123`
    *   The **Admin Console** will display the active order queue. You will see "John Doe" on **Table 4** marked as `Paid`.
    *   Click on the order card to expand and view the items.
    *   Click **Prepare** to progress the state to `Preparing` (in kitchen).
    *   Click **Complete** to serve the order and complete the transaction lifecycle.
5.  **Print Table Stands**:
    *   In the Admin sidebar, navigate to **Table QR Setup**.
    *   Select any table number, click **Generate**, and preview the printable standee.
    *   Click **Print Table Standees** to test the printer layout styles.
