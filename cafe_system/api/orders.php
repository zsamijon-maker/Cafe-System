<?php
// Standalone Orders API endpoint
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/models/Order.php';

$method = $_SERVER['REQUEST_METHOD'];
$order = new Order($pdo);

switch ($method) {
    case 'GET':
        if (isset($_GET['user_id'])) {
            $result = $order->getByUser($_GET['user_id']);
            echo json_encode(['success' => true, 'data' => $result]);
        } else {
            $result = $order->getAll();
            echo json_encode(['success' => true, 'data' => $result]);
        }
        break;
    case 'POST':
        $data = json_decode(file_get_contents('php://input'), true);
        if (!$data) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Invalid JSON data']);
            exit;
        }
        
        // Validate required fields
        if (!isset($data['total_price']) || !isset($data['items'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'total_price and items are required']);
            exit;
        }
        
        try {
            $user_id = (!empty($data['user_id'])) ? $data['user_id'] : null;
            $customer_name = $data['customer_name'] ?? 'Guest';
            $order_type = $data['order_type'] ?? 'dine-in';
            $notes = $data['notes'] ?? '';
            
            // Pass the new fields to the model's create method
            $result = $order->create($user_id, $data['total_price'], $data['status'] ?? 'pending', $customer_name, $order_type, $notes);
            $order_id = $result['id'];
            $order_number = $result['order_number'];
            
            // Add order items
            foreach ($data['items'] as $item) {
                if (isset($item['product_id']) && isset($item['quantity']) && isset($item['price'])) {
                    $order->addItem($order_id, $item['product_id'], $item['quantity'], $item['price']);
                }
            }
            
            echo json_encode(['success' => true, 'message' => 'Order created successfully', 'order_id' => $order_id, 'order_number' => $order_number]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Failed to create order: ' . $e->getMessage()]);
        }
        break;
    case 'PUT':
        $data = json_decode(file_get_contents('php://input'), true);
        if (!$data) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Invalid JSON data']);
            exit;
        }
        
        if (!isset($data['order_id']) || !isset($data['status'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'order_id and status are required']);
            exit;
        }
        
        $success = $order->updateStatus($data['order_id'], $data['status']);
        if ($success) {
            echo json_encode(['success' => true, 'message' => 'Order status updated successfully']);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Failed to update order status']);
        }
        break;
    default:
        http_response_code(405);
        echo json_encode(['success' => false, 'error' => 'Method not allowed']);
}