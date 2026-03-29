<?php
// Standalone Staff API endpoint
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/config/database.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        try {
            $stmt = $pdo->query('SELECT id, name as username, email, role, "active" as status, DATE(created_at) as joined FROM staff ORDER BY created_at DESC');
            $staff = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode(['success' => true, 'data' => $staff]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Failed to fetch staff: ' . $e->getMessage()]);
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
        if (!isset($data['username']) || !isset($data['email']) || !isset($data['role'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'username, email, and role are required']);
            exit;
        }
        
        try {
            $stmt = $pdo->prepare('INSERT INTO staff (name, email, password, role, created_at) VALUES (?, ?, ?, ?, NOW())');
            $password = password_hash($data['password'] ?? 'password123', PASSWORD_DEFAULT);
            $success = $stmt->execute([$data['username'], $data['email'], $password, $data['role']]);
            
            if ($success) {
                echo json_encode(['success' => true, 'message' => 'Staff member created successfully']);
            } else {
                http_response_code(500);
                echo json_encode(['success' => false, 'error' => 'Failed to create staff member']);
            }
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Failed to create staff: ' . $e->getMessage()]);
        }
        break;
    case 'PUT':
        $data = json_decode(file_get_contents('php://input'), true);
        if (!$data || !isset($data['id'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Staff ID is required']);
            exit;
        }
        try {
            $sql = 'UPDATE staff SET name = ?, email = ?, role = ?';
            $params = [$data['username'], $data['email'], $data['role']];
            if (!empty($data['password'])) {
                $sql .= ', password = ?';
                $params[] = password_hash($data['password'], PASSWORD_DEFAULT);
            }
            $sql .= ' WHERE id = ?';
            $params[] = $data['id'];
            $stmt = $pdo->prepare($sql);
            $success = $stmt->execute($params);
            echo json_encode(['success' => true, 'message' => 'Staff updated successfully']);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Failed to update staff: ' . $e->getMessage()]);
        }
        break;
    case 'DELETE':
        parse_str(file_get_contents('php://input'), $data);
        if (!isset($data['id'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Staff ID is required']);
            exit;
        }
        
        try {
            $stmt = $pdo->prepare('DELETE FROM staff WHERE id = ?');
            $success = $stmt->execute([$data['id']]);
            
            if ($success) {
                echo json_encode(['success' => true, 'message' => 'Staff member deleted successfully']);
            } else {
                http_response_code(500);
                echo json_encode(['success' => false, 'error' => 'Failed to delete staff member']);
            }
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Failed to delete staff: ' . $e->getMessage()]);
        }
        break;
    default:
        http_response_code(405);
        echo json_encode(['success' => false, 'error' => 'Method not allowed']);
}