<?php
// Order routes
require_once __DIR__ . '/../models/Order.php';
$order = new Order($pdo);

switch ($method) {
    case 'GET':
        if (isset($_GET['user_id'])) {
            $result = $order->getByUser($_GET['user_id']);
        } else {
            $result = $order->getAll();
        }
        echo json_encode($result);
        break;
    case 'POST':
        $data = json_decode(file_get_contents('php://input'), true);
        // user_id is optional for customer orders
        $user_id = isset($data['user_id']) ? $data['user_id'] : null;
        $customer_name = isset($data['customer_name']) ? $data['customer_name'] : null;
        $order_type = isset($data['order_type']) ? $data['order_type'] : 'dine-in';
        $notes = isset($data['notes']) ? $data['notes'] : '';
        $order_id = $order->create($user_id, $data['total_price'], $data['status'], $customer_name, $order_type, $notes);
        foreach ($data['items'] as $item) {
            $order->addItem($order_id, $item['product_id'], $item['quantity'], $item['price']);
        }
        echo json_encode(['success' => true, 'order_id' => $order_id]);
        break;
    case 'PUT':
        $data = json_decode(file_get_contents('php://input'), true);
        $success = $order->updateStatus($data['order_id'], $data['status']);
        echo json_encode(['success' => $success]);
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
}
