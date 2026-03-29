switch ($method) {
<?php
// Enable error reporting for debugging
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);


// Auth routes
require_once __DIR__ . '/../models/User.php';
require_once __DIR__ . '/../models/Staff.php';

$method = $_SERVER['REQUEST_METHOD'];
switch ($method) {
    case 'POST':
        $data = json_decode(file_get_contents('php://input'), true);
        $user = new User($pdo);
        $staff = new Staff($pdo);
        if (isset($data['login'])) {
            // Try admin login first
            $userData = $user->getByEmail($data['email']);
            $table = 'admins';
            if (!$userData) {
                // Try staff table
                $userData = $staff->getByEmail($data['email']);
                $table = 'staff';
            }
            if (!$userData) {
                echo json_encode(['success' => false, 'error' => 'User not found in admins or staff table']);
                break;
            }
            $passwordMatch = password_verify($data['password'], $userData['password']);
            if ($passwordMatch) {
                // For demo: return user info (implement JWT/session in production)
                $userData['table'] = $table;
                echo json_encode(['success' => true, 'user' => $userData]);
            } else {
                // Debug info: show hash and attempted password (remove in production)
                echo json_encode([
                    'success' => false,
                    'error' => 'Invalid credentials',
                    'debug' => [
                        'input_password' => $data['password'],
                        'db_hash' => $userData['password'],
                        'password_verify' => $passwordMatch,
                        'table_checked' => $table
                    ]
                ]);
            }
        } else {
            // Register
            $data['password'] = password_hash($data['password'], PASSWORD_BCRYPT);
            $success = $user->create($data);
            echo json_encode(['success' => $success]);
        }
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
}
