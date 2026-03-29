<?php
// Entry point for the REST API
header('Content-Type: application/json');

require_once __DIR__ . '/config/database.php';

$request = $_SERVER['REQUEST_URI'];
$method = $_SERVER['REQUEST_METHOD'];

// Simple router (expand as needed)
if (preg_match('/\/api\/products/', $request)) {
    require_once __DIR__ . '/routes/products.php';
} elseif (preg_match('/\/api\/auth/', $request)) {
    require_once __DIR__ . '/routes/auth.php';
} elseif (preg_match('/\/api\/cart/', $request)) {
    require_once __DIR__ . '/routes/cart.php';
} elseif (preg_match('/\/api\/orders/', $request)) {
    require_once __DIR__ . '/routes/orders.php';
} elseif (preg_match('/\/api\/staff/', $request)) {
    require_once __DIR__ . '/routes/staff.php';
} else {
    http_response_code(404);
    echo json_encode(['error' => 'Endpoint not found']);
}
