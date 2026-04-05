<?php
// api/products.php
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');
require_once '../includes/config.php';

$db  = getDB();
$act = $_GET['action'] ?? 'list';

switch ($act) {

    case 'list':
        $category = $_GET['category'] ?? '';
        $search   = $_GET['search']   ?? '';
        $sql      = "SELECT * FROM products WHERE 1=1";
        $params   = [];
        if ($category) { $sql .= " AND category = ?"; $params[] = $category; }
        if ($search)   { $sql .= " AND (name LIKE ? OR description LIKE ?)"; $params[] = "%$search%"; $params[] = "%$search%"; }
        $sql .= " ORDER BY created_at DESC";
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        jsonResponse(['success' => true, 'products' => $stmt->fetchAll()]);
        break;

    case 'single':
        $id   = (int)($_GET['id'] ?? 0);
        $stmt = $db->prepare("SELECT * FROM products WHERE id = ?");
        $stmt->execute([$id]);
        $product = $stmt->fetch();
        if (!$product) { jsonResponse(['error' => 'Product not found'], 404); }
        jsonResponse(['success' => true, 'product' => $product]);
        break;

    case 'categories':
        $stmt = $db->query("SELECT DISTINCT category FROM products ORDER BY category");
        jsonResponse(['success' => true, 'categories' => array_column($stmt->fetchAll(), 'category')]);
        break;
}
?>
