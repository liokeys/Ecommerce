-- =============================================
-- Mini E-Commerce Store - Database Setup
-- Run this in phpMyAdmin or MySQL CLI
-- =============================================

CREATE DATABASE IF NOT EXISTS ecommerce_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ecommerce_db;

-- Products Table
CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    category VARCHAR(100),
    image VARCHAR(255) DEFAULT 'placeholder.jpg',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Orders Table
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customer_name VARCHAR(200) NOT NULL,
    customer_email VARCHAR(200) NOT NULL,
    customer_phone VARCHAR(20),
    shipping_address TEXT NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    status ENUM('pending','processing','shipped','delivered','cancelled') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Order Items Table
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- Admin Users Table
CREATE TABLE IF NOT EXISTS admin_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default admin (password: admin123)
INSERT INTO admin_users (username, password) VALUES
('admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');

-- Sample Products
INSERT INTO products (name, description, price, stock, category, image) VALUES
('Wireless Headphones', 'Premium noise-cancelling over-ear headphones with 30hr battery life.', 79.99, 25, 'Electronics', 'headphones.jpg'),
('Mechanical Keyboard', 'TKL mechanical keyboard with RGB backlight and blue switches.', 54.99, 15, 'Electronics', 'keyboard.jpg'),
('Running Sneakers', 'Lightweight breathable mesh sneakers with cushioned sole.', 64.99, 30, 'Footwear', 'sneakers.jpg'),
('Yoga Mat', 'Non-slip eco-friendly TPE yoga mat 6mm thick with carry strap.', 29.99, 40, 'Sports', 'yogamat.jpg'),
('Stainless Steel Bottle', 'Double-wall insulated 750ml water bottle. Keeps cold 24hr.', 19.99, 50, 'Lifestyle', 'bottle.jpg'),
('Minimalist Backpack', '25L water-resistant backpack with laptop sleeve up to 15 inch.', 44.99, 20, 'Bags', 'backpack.jpg'),
('Desk Lamp LED', 'Touch-controlled LED desk lamp with 5 brightness levels and USB port.', 34.99, 18, 'Electronics', 'lamp.jpg'),
('Ceramic Coffee Mug', 'Handcrafted 350ml ceramic mug with matte finish. Dishwasher safe.', 14.99, 60, 'Lifestyle', 'mug.jpg');
