# ShopWave — Mini E-Commerce Store
## XAMPP Setup Guide

---

### 📁 Project Structure

```
ecommerce/
├── index.html              ← Storefront (products, cart, checkout)
├── database.sql            ← Run this first in phpMyAdmin
├── admin/
│   └── index.html          ← Admin panel (login: admin / admin123)
├── api/
│   ├── products.php        ← Product listing & search API
│   ├── orders.php          ← Order placement & management API
│   └── admin.php           ← Admin auth, product CRUD, stats API
├── includes/
│   └── config.php          ← DB connection (edit credentials here)
└── assets/
    ├── css/
    │   ├── style.css       ← Storefront styles
    │   └── admin.css       ← Admin styles
    └── js/
        ├── app.js          ← Storefront logic (cart + AJAX)
        └── admin.js        ← Admin logic
```

---

### ⚡ Quick Setup (5 steps)

**1. Move files to XAMPP**
```
Copy the entire `ecommerce/` folder to:
C:\xampp\htdocs\ecommerce\
```

**2. Start XAMPP**
- Open XAMPP Control Panel
- Start **Apache** and **MySQL**

**3. Create the database**
- Open browser → http://localhost/phpmyadmin
- Click **Import** tab
- Choose `ecommerce/database.sql`
- Click **Go**

**4. Check DB credentials** (if needed)
Edit `includes/config.php`:
```php
define('DB_HOST', 'localhost');
define('DB_USER', 'root');   // your MySQL user
define('DB_PASS', '');       // your MySQL password (empty by default)
define('DB_NAME', 'ecommerce_db');
```

**5. Open in browser**
- **Store:** http://localhost/ecommerce/
- **Admin:** http://localhost/ecommerce/admin/
  - Username: `admin`
  - Password: `admin123`

---

### ✅ Features

**Storefront**
- Product grid with category filter pills
- Live search with debounce (AJAX)
- Quick View modal per product
- Shopping cart (localStorage persisted)
- Cart sidebar with quantity controls
- Checkout form with validation
- Order placement via AJAX → PHP → MySQL
- Stock deduction on order
- Success confirmation with order ID

**Admin Panel**
- Secure session-based login
- Dashboard: Revenue, Orders, Pending, Low Stock stats
- Product CRUD: Add / Edit / Delete products
- Order management: View items, update status
- Status filter for orders

---

### 🔧 Customisation Tips

| What to change | Where |
|---|---|
| Store name | Search `ShopWave` in HTML/CSS |
| Currency | `includes/config.php` → `CURRENCY` |
| DB credentials | `includes/config.php` |
| Product emojis | `assets/js/app.js` → `EMOJIS` object |
| Colours / theme | `assets/css/style.css` → `:root` variables |
| Admin password | phpMyAdmin → `admin_users` table → update hash |

To generate a new password hash, run in PHP:
```php
echo password_hash('yournewpassword', PASSWORD_DEFAULT);
```

---

### 🚀 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Vanilla JS, HTML5, CSS3 (no framework needed) |
| Fonts | Google Fonts (Bebas Neue + DM Sans) |
| Backend | PHP 8+ with PDO |
| Database | MySQL (via XAMPP) |
| Data Transfer | AJAX (Fetch API) + JSON |
| Cart Storage | localStorage |
| Auth | PHP Sessions |
