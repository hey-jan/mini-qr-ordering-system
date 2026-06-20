-- Mini QR Ordering System
-- Database Schema for MySQL

CREATE DATABASE IF NOT EXISTS `qr_ordering`;
USE `qr_ordering`;

SET NAMES utf8mb4;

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
-- Burgers
('Signature Angus Burger', '100% flame-grilled Angus beef patty, melted cheddar, house sauce, caramelized onions, toasted brioche bun.', 280.00, 'Burgers', '/images/angus-burger.png', 1),
('Spicy Jalapeño Crispy Chicken Burger', 'Crispy hand-breaded chicken breast, spicy jalapeño slices, melted cheddar, house hot sauce, and garlic mayo on a toasted bun.', 250.00, 'Burgers', '/images/jalapeno-chicken-burger.png', 1),
('Truffle Mushroom Swiss Burger', 'Gourmet Angus beef patty, Swiss cheese, sautéed wild mushrooms, and truffle-infused aioli sauce.', 310.00, 'Burgers', '/images/truffle-mushroom-burger.png', 1),
('Classic Smash Cheeseburger', 'Double smashed beef patties, double American cheese, dill pickles, minced onions, and our signature burger sauce.', 190.00, 'Burgers', '/images/smash-cheeseburger.png', 1),

-- Sides
('Crispy Truffle Fries', 'Golden hand-cut potatoes tossed in white truffle oil, grated parmesan cheese, and fresh parsley, served with garlic aioli.', 150.00, 'Sides', '/images/truffle-fries.png', 1),
('Loaded Bacon Cheddar Potato Wedges', 'Golden potato wedges topped with warm cheddar cheese sauce, crispy bacon bits, sour cream, and fresh chives.', 180.00, 'Sides', '/images/loaded-potato-wedges.png', 1),
('Beer-Battered Onion Rings', 'Thick-cut sweet onions double-dipped in craft beer batter and fried to a perfect golden crisp, served with ranch dip.', 130.00, 'Sides', '/images/onion-rings.png', 1),
('Garlic Parmesan Chicken Tenders', 'Crispy chicken breast tenders tossed in rich garlic butter and freshly grated Parmesan cheese, served with honey mustard.', 210.00, 'Sides', '/images/parmesan-tenders.png', 1),
('Creamy Sweet Corn Elote Cup', 'Warm sweet corn kernels mixed with creamy chipotle mayo, Cotija cheese, fresh cilantro, and chili powder.', 110.00, 'Sides', '/images/elote-cup.png', 1),

-- Mains
('Artisanal Pepperoni Pizza', 'Neapolitan-style crust, signature marinara, mozzarella di bufala, and premium cured pepperoni, drizzled with hot honey.', 390.00, 'Mains', '/images/pepperoni-pizza.png', 1),
('Grilled Chicken Caesar', 'Crisp romaine lettuce, herb-grilled chicken breast, garlic butter croutons, shaved parmesan, house Caesar dressing.', 220.00, 'Mains', '/images/chicken-caesar.png', 1),
('Pan-Seared Salmon Fillet', 'Pan-seared Atlantic salmon fillet with crispy skin, served with garlic roasted asparagus, lemon, and herb butter.', 450.00, 'Mains', '/images/seared-salmon.png', 1),
('Slow-Cooked Beef Ribs', 'Fall-off-the-bone beef short ribs glazed in a rich hickory BBQ reduction, served with a side of house coleslaw.', 490.00, 'Mains', '/images/beef-ribs.png', 1),
('Classic Truffle Mac & Cheese', 'Baked elbow macaroni in a luxurious five-cheese sauce, toasted garlic breadcrumbs, and white truffle oil drizzle.', 280.00, 'Mains', '/images/truffle-mac-cheese.png', 1),

-- Drinks
('Ceremonial Uji Matcha Latte', 'Premium grade stone-ground matcha whisked with velvety steamed oat milk, lightly sweetened.', 160.00, 'Drinks', '/images/matcha-latte.png', 1),
('Cold Brew Coffee Tonic', '24-hour slow steeped single-origin cold brew, premium tonic water, citrus twist.', 140.00, 'Drinks', '/images/cold-brew.png', 1),
('Fresh Mint Lemonade', 'Freshly squeezed lemons, crushed garden mint leaves, organic honey, and sparkling soda.', 110.00, 'Drinks', '/images/mint-lemonade.png', 1),
('Hibiscus Iced Tea', 'Organic hibiscus flower tea brewed fresh, sweetened with honey, and served over ice with fresh citrus slices.', 120.00, 'Drinks', '/images/hibiscus-iced-tea.png', 1),
('Mango Passionfruit Smoothie', 'Thick creamy blend of sweet local mangoes, tangy passionfruit pulp, and greek yogurt.', 150.00, 'Drinks', '/images/mango-passionfruit-smoothie.png', 1),

-- Desserts
('Chocolate Lava Fondant', 'Warm Belgian chocolate cake with a molten liquid center, served with single-origin vanilla bean gelato.', 180.00, 'Desserts', '/images/chocolate-lava.png', 1),
('Madagascar Vanilla Bean Gelato', 'Premium, creamy Italian-style gelato churned with authentic Madagascar vanilla beans.', 130.00, 'Desserts', '/images/vanilla-gelato.png', 1),
('Salted Caramel Cheesecake', 'Silky baked New York-style cheesecake on a graham cracker crust, topped with house-made salted caramel sauce.', 195.00, 'Desserts', '/images/caramel-cheesecake.png', 1),
('Classic Tiramisu Cup', 'Layers of espresso-soaked ladyfingers and whipped mascarpone cream, dusted with dark Belgian cocoa powder.', 175.00, 'Desserts', '/images/tiramisu-cup.png', 1),
('Golden Churros with Dulce de Leche', 'Crispy fried Spanish churros tossed in cinnamon sugar, served with warm dulce de leche caramel dip.', 145.00, 'Desserts', '/images/golden-churros.png', 1);

-- Seeding Default Admin Account (password is 'admin123')
INSERT INTO `users` (`username`, `password_hash`, `role`) VALUES
('admin', '0f55fff21ca000a95cf1910c27aa25da:a27dedd49614170d536d7b2bb7c11064ae42650829c537deb8268a4021a58e633d56b67c49bdbd35239a31e60b008e17ab6c793889d58e915d4d7d35ffbb91c1', 'admin');
