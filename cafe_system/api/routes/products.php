<?php
// Product routes
require_once __DIR__ . '/../models/Product.php';
$product = new Product($pdo);

switch ($method) {
    case 'GET':
        if (isset($_GET['id'])) {
            $result = $product->getById($_GET['id']);
        } else {
            $result = $product->getAll();
        }
        echo json_encode($result);
        break;
    case 'POST':
        $data = json_decode(file_get_contents('php://input'), true);
        $success = $product->create($data);
        echo json_encode(['success' => $success]);
        break;
    case 'PUT':
        parse_str(file_get_contents('php://input'), $data);
        $success = $product->update($data['id'], $data);
        echo json_encode(['success' => $success]);
        break;
    case 'DELETE':
        parse_str(file_get_contents('php://input'), $data);
        $success = $product->delete($data['id']);
        echo json_encode(['success' => $success]);
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
}
