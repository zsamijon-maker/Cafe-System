<?php
// Standalone Products API endpoint
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/models/Product.php';

$method = $_SERVER['REQUEST_METHOD'];
$product = new Product($pdo);

switch ($method) {
    case 'GET':
        if (isset($_GET['id'])) {
            $result = $product->getById($_GET['id']);
            if ($result) {
                echo json_encode(['success' => true, 'data' => $result]);
            } else {
                http_response_code(404);
                echo json_encode(['success' => false, 'error' => 'Product not found']);
            }
        } else {
            $result = $product->getAll();
            echo json_encode(['success' => true, 'data' => $result]);
        }
        break;
    case 'POST':
        // Handle multipart/form-data for file upload or JSON body
        if (isset($_SERVER['CONTENT_TYPE']) && strpos($_SERVER['CONTENT_TYPE'], 'multipart/form-data') !== false) {
            $data = $_POST;
            // Handle file upload
            $image_url = '';
            if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
                $uploadDir = __DIR__ . '/../uploads/';
                if (!is_dir($uploadDir)) {
                    mkdir($uploadDir, 0777, true);
                }
                $filename = uniqid('img_') . '_' . basename($_FILES['image']['name']);
                $targetFile = $uploadDir . $filename;
                if (move_uploaded_file($_FILES['image']['tmp_name'], $targetFile)) {
                    $image_url = 'uploads/' . $filename;
                }
            }
            if ($image_url !== '') {
                $data['image_url'] = $image_url;
            }

            // Check for method override (update with file)
            if (isset($data['_method']) && strtoupper($data['_method']) === 'PUT') {
                if (!isset($data['id'])) {
                    http_response_code(400);
                    echo json_encode(['success' => false, 'error' => 'Product ID is required for update']);
                    exit;
                }
                $id = $data['id'];
                // Remove control keys
                unset($data['_method']);
                unset($data['id']);
                $success = $product->update($id, $data);
                if ($success) {
                    echo json_encode(['success' => true, 'message' => 'Product updated successfully']);
                } else {
                    http_response_code(500);
                    echo json_encode(['success' => false, 'error' => 'Failed to update product']);
                }
                break;
            }

        } else {
            $data = json_decode(file_get_contents('php://input'), true);
        }

        // Create new product flow
        if (!isset($data['name']) || !isset($data['price'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Name and price are required']);
            exit;
        }
        try {
            $success = $product->create($data);
            if ($success) {
                echo json_encode(['success' => true, 'message' => 'Product created successfully']);
            } else {
                http_response_code(500);
                echo json_encode(['success' => false, 'error' => 'Failed to create product']);
            }
        } catch (Exception $e) {
            http_response_code(500);
            $msg = '[products.php] create error: ' . $e->getMessage();
            error_log($msg);
            // write to local log for easier debugging
            $logDir = __DIR__ . '/../logs/';
            if (!is_dir($logDir)) { mkdir($logDir, 0777, true); }
            file_put_contents($logDir . 'products_errors.log', date('[Y-m-d H:i:s] ') . $msg . PHP_EOL, FILE_APPEND);
            echo json_encode(['success' => false, 'error' => 'Server error: ' . $e->getMessage()]);
        }
        break;
    case 'PUT':
        // Standard PUT (no file upload)
        parse_str(file_get_contents('php://input'), $data);
        if (!isset($data['id'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Product ID is required']);
            exit;
        }
        $success = $product->update($data['id'], $data);
        if ($success) {
            echo json_encode(['success' => true, 'message' => 'Product updated successfully']);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Failed to update product']);
        }
        break;
    case 'DELETE':
        parse_str(file_get_contents('php://input'), $data);
        if (!isset($data['id'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Product ID is required']);
            exit;
        }
        
        $success = $product->delete($data['id']);
        if ($success) {
            echo json_encode(['success' => true, 'message' => 'Product deleted successfully']);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Failed to delete product']);
        }
        break;
    default:
        http_response_code(405);
        echo json_encode(['success' => false, 'error' => 'Method not allowed']);
}