<?php
// Cart routes
require_once __DIR__ . '/../models/Cart.php';
$cart = new Cart($pdo);

switch ($method) {
    case 'GET':
        if (isset($_GET['user_id'])) {
            $cartData = $cart->getCart($_GET['user_id']);
            if ($cartData) {
                $items = $cart->getItems($cartData['id']);
                echo json_encode(['cart' => $cartData, 'items' => $items]);
            } else {
                echo json_encode(['cart' => null, 'items' => []]);
            }
        } else {
            http_response_code(400);
            echo json_encode(['error' => 'user_id required']);
        }
        break;
    case 'POST':
        $data = json_decode(file_get_contents('php://input'), true);
        $success = $cart->addItem($data['cart_id'], $data['product_id'], $data['quantity']);
        echo json_encode(['success' => $success]);
        break;
    case 'PUT':
        $data = json_decode(file_get_contents('php://input'), true);
        $success = $cart->updateQuantity($data['cart_id'], $data['product_id'], $data['quantity']);
        echo json_encode(['success' => $success]);
        break;
    case 'DELETE':
        $data = json_decode(file_get_contents('php://input'), true);
        $success = $cart->removeItem($data['cart_id'], $data['product_id']);
        echo json_encode(['success' => $success]);
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
}
