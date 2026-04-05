<?php
// api/orders.php
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');
require_once '../includes/config.php';

$db     = getDB();
$method = $_SERVER['REQUEST_METHOD'];
$act    = $_GET['action'] ?? '';

if ($method === 'POST' && $act === 'place') {
    $data = json_decode(file_get_contents('php://input'), true);

    // Validate
    $required = ['customer_name','customer_email','shipping_address','items'];
    foreach ($required as $field) {
        if (empty($data[$field])) { jsonResponse(['error' => "Missing: $field"], 400); }
    }
    if (!filter_var($data['customer_email'], FILTER_VALIDATE_EMAIL)) {
        jsonResponse(['error' => 'Invalid email'], 400);
    }
    if (empty($data['items']) || !is_array($data['items'])) {
        jsonResponse(['error' => 'Cart is empty'], 400);
    }

    try {
        $db->beginTransaction();

        // Verify stock & compute total
        $total = 0;
        $items = [];
        foreach ($data['items'] as $item) {
            $pid = (int)$item['id'];
            $qty = (int)$item['quantity'];
            $stmt = $db->prepare("SELECT id, name, price, stock FROM products WHERE id = ?");
            $stmt->execute([$pid]);
            $product = $stmt->fetch();
            if (!$product)            { throw new Exception("Product #$pid not found"); }
            if ($product['stock'] < $qty) { throw new Exception("Not enough stock for {$product['name']}"); }
            $total   += $product['price'] * $qty;
            $items[]  = ['product' => $product, 'qty' => $qty];
        }

        // Insert order
        $stmt = $db->prepare(
            "INSERT INTO orders (customer_name, customer_email, customer_phone, shipping_address, total_amount)
             VALUES (?, ?, ?, ?, ?)"
        );
        $stmt->execute([
            $data['customer_name'],
            $data['customer_email'],
            $data['customer_phone'] ?? '',
            $data['shipping_address'],
            $total
        ]);
        $orderId = $db->lastInsertId();

        // Insert items & deduct stock
        foreach ($items as $item) {
            $db->prepare("INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?,?,?,?)")
               ->execute([$orderId, $item['product']['id'], $item['qty'], $item['product']['price']]);
            $db->prepare("UPDATE products SET stock = stock - ? WHERE id = ?")
               ->execute([$item['qty'], $item['product']['id']]);
        }

        $db->commit();
        jsonResponse(['success' => true, 'order_id' => $orderId, 'total' => $total]);
    } catch (Exception $e) {
        $db->rollBack();
        jsonResponse(['error' => $e->getMessage()], 400);
    }
}

// Admin: list orders
if ($act === 'list') {
    session_start();
    if (empty($_SESSION['admin'])) { jsonResponse(['error' => 'Unauthorized'], 401); }
    $status = $_GET['status'] ?? '';
    $sql    = "SELECT o.*, COUNT(oi.id) as item_count FROM orders o
               LEFT JOIN order_items oi ON o.id = oi.order_id";
    $params = [];
    if ($status) { $sql .= " WHERE o.status = ?"; $params[] = $status; }
    $sql .= " GROUP BY o.id ORDER BY o.created_at DESC";
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    jsonResponse(['success' => true, 'orders' => $stmt->fetchAll()]);
}

// Admin: update status
if ($method === 'POST' && $act === 'update_status') {
    session_start();
    if (empty($_SESSION['admin'])) { jsonResponse(['error' => 'Unauthorized'], 401); }
    $data = json_decode(file_get_contents('php://input'), true);
    $db->prepare("UPDATE orders SET status = ? WHERE id = ?")->execute([$data['status'], $data['order_id']]);
    jsonResponse(['success' => true]);
}

// Admin: order detail
if ($act === 'detail') {
    session_start();
    if (empty($_SESSION['admin'])) { jsonResponse(['error' => 'Unauthorized'], 401); }
    $id   = (int)($_GET['id'] ?? 0);
    $stmt = $db->prepare("SELECT oi.*, p.name as product_name FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?");
    $stmt->execute([$id]);
    jsonResponse(['success' => true, 'items' => $stmt->fetchAll()]);
}
?>
