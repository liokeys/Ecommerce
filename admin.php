<?php
// api/admin.php
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');
require_once '../includes/config.php';
session_start();

$db     = getDB();
$method = $_SERVER['REQUEST_METHOD'];
$act    = $_GET['action'] ?? '';

// ── AUTH ──────────────────────────────────────────────────────────────────────
if ($act === 'login') {
    $data = json_decode(file_get_contents('php://input'), true);
    $stmt = $db->prepare("SELECT * FROM admin_users WHERE username = ?");
    $stmt->execute([$data['username'] ?? '']);
    $user = $stmt->fetch();
    if ($user && password_verify($data['password'] ?? '', $user['password'])) {
        $_SESSION['admin'] = $user['id'];
        jsonResponse(['success' => true]);
    }
    jsonResponse(['error' => 'Invalid credentials'], 401);
}

if ($act === 'logout') {
    session_destroy();
    jsonResponse(['success' => true]);
}

if ($act === 'check') {
    jsonResponse(['logged_in' => !empty($_SESSION['admin'])]);
}

// All routes below require auth
if (empty($_SESSION['admin'])) { jsonResponse(['error' => 'Unauthorized'], 401); }

// ── PRODUCTS ──────────────────────────────────────────────────────────────────
if ($act === 'products') {
    $stmt = $db->query("SELECT * FROM products ORDER BY created_at DESC");
    jsonResponse(['success' => true, 'products' => $stmt->fetchAll()]);
}

if ($act === 'add_product' && $method === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    $stmt = $db->prepare(
        "INSERT INTO products (name, description, price, stock, category, image) VALUES (?,?,?,?,?,?)"
    );
    $stmt->execute([
        $data['name'], $data['description'], $data['price'],
        $data['stock'], $data['category'], $data['image'] ?? 'placeholder.jpg'
    ]);
    jsonResponse(['success' => true, 'id' => $db->lastInsertId()]);
}

if ($act === 'update_product' && $method === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    $db->prepare(
        "UPDATE products SET name=?, description=?, price=?, stock=?, category=?, image=? WHERE id=?"
    )->execute([
        $data['name'], $data['description'], $data['price'],
        $data['stock'], $data['category'], $data['image'] ?? 'placeholder.jpg', $data['id']
    ]);
    jsonResponse(['success' => true]);
}

if ($act === 'delete_product' && $method === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    $db->prepare("DELETE FROM products WHERE id = ?")->execute([$data['id']]);
    jsonResponse(['success' => true]);
}

// ── DASHBOARD STATS ───────────────────────────────────────────────────────────
if ($act === 'stats') {
    $stats = [];
    $stats['total_orders']   = $db->query("SELECT COUNT(*) FROM orders")->fetchColumn();
    $stats['total_revenue']  = $db->query("SELECT COALESCE(SUM(total_amount),0) FROM orders WHERE status != 'cancelled'")->fetchColumn();
    $stats['total_products'] = $db->query("SELECT COUNT(*) FROM products")->fetchColumn();
    $stats['low_stock']      = $db->query("SELECT COUNT(*) FROM products WHERE stock <= 5")->fetchColumn();
    $stats['pending_orders'] = $db->query("SELECT COUNT(*) FROM orders WHERE status='pending'")->fetchColumn();
    jsonResponse(['success' => true, 'stats' => $stats]);
}
?>
