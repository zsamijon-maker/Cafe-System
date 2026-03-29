<?php
// Order model
class Order {
    private $pdo;
    public function __construct($pdo) {
        $this->pdo = $pdo;
    }
    public function create($user_id, $total_price, $status, $customer_name = null, $order_type = 'dine-in', $notes = '') {
        // If user_id is empty or not set, insert NULL
        $user_id = ($user_id === null || $user_id === '' || strtolower($user_id) === 'null') ? null : $user_id;
        $stmt = $this->pdo->prepare('INSERT INTO orders (user_id, customer_name, order_type, notes, total_price, status, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())');
        $stmt->execute([$user_id, $customer_name, $order_type, $notes, $total_price, $status]);
        
        $order_id = $this->pdo->lastInsertId();
        
        // Generate human-readable order number: ORD-YYYYMMDD-ID
        $order_number = "ORD-" . date("Ymd") . "-" . str_pad($order_id, 3, "0", STR_PAD_LEFT);
        
        // Update the row with the generated number
        $updateStmt = $this->pdo->prepare('UPDATE orders SET order_number = ? WHERE order_id = ?');
        $updateStmt->execute([$order_number, $order_id]);
        
        return ['id' => $order_id, 'order_number' => $order_number];
    }
    public function addItem($order_id, $product_id, $quantity, $price) {
        $stmt = $this->pdo->prepare('INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)');
        $success = $stmt->execute([$order_id, $product_id, $quantity, $price]);
        return $success;
    }
    public function getByUser($user_id) {
        $stmt = $this->pdo->prepare('SELECT o.*, u.name as admin_name FROM orders o LEFT JOIN admins u ON o.user_id = u.id WHERE o.user_id = ?');
        $stmt->execute([$user_id]);
        $orders = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($orders as &$order) {
            $order['items'] = $this->getOrderItems($order['order_id']);
        }
        return $orders;
    }

    public function getAll() {
        $stmt = $this->pdo->query('SELECT o.*, u.name as admin_name FROM orders o LEFT JOIN admins u ON o.user_id = u.id ORDER BY o.created_at DESC');
        $orders = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($orders as &$order) {
            $order['items'] = $this->getOrderItems($order['order_id']);
        }
        return $orders;
    }

    public function getByOrderNumber($order_number) {
        $stmt = $this->pdo->prepare('SELECT o.*, u.name as admin_name FROM orders o LEFT JOIN admins u ON o.user_id = u.id WHERE o.order_number = ?');
        $stmt->execute([$order_number]);
        $order = $stmt->fetch(PDO::FETCH_ASSOC);
        if ($order) {
            $order['items'] = $this->getOrderItems($order['order_id']);
        }
        return $order;
    }

    private function getOrderItems($order_id) {
        $stmt = $this->pdo->prepare('SELECT oi.*, p.name FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?');
        $stmt->execute([$order_id]);
        $items = $stmt->fetchAll(PDO::FETCH_ASSOC);
        // Format items for frontend (name, qty, price)
        return array_map(function($item) {
            return [
                'name' => $item['name'],
                'qty' => (int)$item['quantity'],
                'price' => (float)$item['price']
            ];
        }, $items);
    }
    public function updateStatus($order_id, $status) {
        // If the order is being marked as 'completed', decrease the stock now
        if ($status === 'completed') {
            // First, check the current status to prevent double-deducting stock
            $checkStmt = $this->pdo->prepare('SELECT status FROM orders WHERE order_id = ?');
            $checkStmt->execute([$order_id]);
            $currentStatus = $checkStmt->fetchColumn();

            if ($currentStatus !== 'completed') {
                // Fetch all items in this order
                $stmtItems = $this->pdo->prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?');
                $stmtItems->execute([$order_id]);
                $items = $stmtItems->fetchAll(PDO::FETCH_ASSOC);

                // Deduct stock for each item
                foreach ($items as $item) {
                    $updateStock = $this->pdo->prepare('UPDATE products SET stock = stock - ? WHERE id = ?');
                    $updateStock->execute([$item['quantity'], $item['product_id']]);
                }
            }
        }

        $stmt = $this->pdo->prepare('UPDATE orders SET status = ? WHERE order_id = ?');
        return $stmt->execute([$status, $order_id]);
    }
}
