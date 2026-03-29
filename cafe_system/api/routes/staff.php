<?php
// Staff routes
require_once __DIR__ . '/../models/Staff.php';
$staff = new Staff($pdo);

switch ($method) {
    case 'GET':
        if (isset($_GET['id'])) {
            $result = $staff->getById($_GET['id']);
        } else {
            $result = $staff->getAll();
        }
        echo json_encode($result);
        break;
    case 'POST':
        $data = json_decode(file_get_contents('php://input'), true);
        $data['password'] = password_hash($data['password'], PASSWORD_BCRYPT);
        $success = $staff->create($data);
        echo json_encode(['success' => $success]);
        break;
    case 'PUT':
        $data = json_decode(file_get_contents('php://input'), true);
        $success = $staff->update($data['id'], $data);
        echo json_encode(['success' => $success]);
        break;
    case 'DELETE':
        $data = json_decode(file_get_contents('php://input'), true);
        $success = $staff->delete($data['id']);
        echo json_encode(['success' => $success]);
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
}
