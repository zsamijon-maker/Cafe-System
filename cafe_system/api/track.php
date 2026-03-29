<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/models/Order.php';

$data = json_decode(file_get_contents('php://input'), true);
$order_number = $data['order_number'] ?? '';

if (empty($order_number)) {
    echo json_encode(['success' => false, 'error' => 'Order number is required']);
    exit;
}

$orderModel = new Order($pdo);
$order = $orderModel->getByOrderNumber($order_number);

if ($order) {
    echo json_encode(['success' => true, 'data' => $order]);
} else {
    echo json_encode(['success' => false, 'error' => 'Order not found']);
}
?>