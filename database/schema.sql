-- Mini QR Ordering System
-- Database Schema for MySQL

CREATE DATABASE IF NOT EXISTS `qr_ordering`;
USE `qr_ordering`;

-- Drop existing tables in reverse order of foreign key dependencies
DROP TABLE IF EXISTS `order_items`;
DROP TABLE IF EXISTS `orders`;
DROP TABLE IF EXISTS `products`;
DROP TABLE IF EXISTS `users`;

-- 1. Products Table
CREATE TABLE IF NOT EXISTS `products` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `description` TEXT,
  `price` DECIMAL(10, 2) NOT NULL,
  `category` VARCHAR(50) NOT NULL,
  `image_url` VARCHAR(255) NULL,
  `is_available` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Orders Table
CREATE TABLE IF NOT EXISTS `orders` (
  `id` VARCHAR(36) PRIMARY KEY, -- Using UUID for unique and secure order tracking
  `table_number` INT NOT NULL,
  `customer_name` VARCHAR(100) NOT NULL,
  `total_amount` DECIMAL(10, 2) NOT NULL,
  `payment_method` VARCHAR(50) NOT NULL, -- e.g., 'gcash', 'card', 'cash'
  `payment_status` ENUM('pending', 'paid', 'failed') DEFAULT 'pending',
  `order_status` ENUM('pending', 'preparing', 'completed', 'cancelled') DEFAULT 'pending',
  `notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Order Items Table (Relationship between orders and products)
CREATE TABLE IF NOT EXISTS `order_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_id` VARCHAR(36) NOT NULL,
  `product_id` INT NOT NULL,
  `quantity` INT NOT NULL,
  `price` DECIMAL(10, 2) NOT NULL, -- Unit price at the time of purchase
  FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Users Table (Admin accounts)
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(50) UNIQUE NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` VARCHAR(20) DEFAULT 'admin',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seeding Products (Mock Data)
INSERT INTO `products` (`name`, `description`, `price`, `category`, `image_url`, `is_available`) VALUES
('Signature Angus Burger', '100% flame-grilled Angus beef patty, melted cheddar, house sauce, caramelized onions, toasted brioche bun.', 280.00, 'Burgers', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&auto=format&fit=crop&q=80', 1),
('Crispy Truffle Fries', 'Golden hand-cut potatoes tossed in white truffle oil, grated parmesan cheese, and fresh parsley, served with garlic aioli.', 150.00, 'Sides', 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600&auto=format&fit=crop&q=80', 1),
('Artisanal Pepperoni Pizza', 'Neapolitan-style crust, signature marinara, mozzarella di bufala, and premium cured pepperoni, drizzled with hot honey.', 390.00, 'Mains', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&auto=format&fit=crop&q=80', 1),
('Grilled Chicken Caesar', 'Crisp romaine lettuce, herb-grilled chicken breast, garlic butter croutons, shaved parmesan, house Caesar dressing.', 220.00, 'Mains', 'https://images.unsplash.com/photo-1550304943-4f24f54ddde9?w=600&auto=format&fit=crop&q=80', 1),
('Ceremonial Uji Matcha Latte', 'Premium grade stone-ground matcha whisked with velvety steamed oat milk, lightly sweetened.', 160.00, 'Drinks', 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=600&auto=format&fit=crop&q=80', 1),
('Cold Brew Coffee Tonic', '24-hour slow steeped single-origin cold brew, premium tonic water, citrus twist.', 140.00, 'Drinks', 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=600&auto=format&fit=crop&q=80', 1),
('Chocolate Lava Fondant', 'Warm Belgian chocolate cake with a molten liquid center, served with single-origin vanilla bean gelato.', 180.00, 'Desserts', 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600&auto=format&fit=crop&q=80', 1),
('Fresh Mint Lemonade', 'Freshly squeezed lemons, crushed garden mint leaves, organic honey, and sparkling soda.', 110.00, 'Drinks', 'https://images.unsplash.com/photo-1534353436294-0dbd4bdac845?w=600&auto=format&fit=crop&q=80', 1);

-- Seeding Default Admin Account (password is 'admin123')
INSERT INTO `users` (`username`, `password_hash`, `role`) VALUES
('admin', '0f55fff21ca000a95cf1910c27aa25da:a27dedd49614170d536d7b2bb7c11064ae42650829c537deb8268a4021a58e633d56b67c49bdbd35239a31e60b008e17ab6c793889d58e915d4d7d35ffbb91c1', 'admin');
