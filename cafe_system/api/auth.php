<?php
// Auth routes
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/models/User.php';

header('Content-Type: application/json');

$method = $_SERVER['REQUEST_METHOD'];
switch ($method) {
    case 'POST':
        $input = file_get_contents('php://input');
        $data = json_decode($input, true);
        $user = new User($pdo);

        // Check if this is a login attempt (either by 'login' flag or if name/role are missing)
        // Ensure that if name is empty or not set, we treat it as a login attempt
        $isLogin = isset($data['login']) || 
                  (isset($data['email']) && isset($data['password']) && (!isset($data['name']) || empty($data['name'])));

        if ($isLogin && isset($data['email']) && isset($data['password'])) {
            $email = strtolower(trim($data['email']));
            $password = $data['password'];
            $foundUser = null;
            // 1. Check admins table
            $foundUser = $user->getByEmail($email);
            // 2. If not found, check staff table (Staff are here)
            if (!$foundUser) {
                try {
                    $stmt = $pdo->prepare('SELECT id, name, email, password, role FROM staff WHERE email = ?');
                    $stmt->execute([$email]);
                    $foundUser = $stmt->fetch(PDO::FETCH_ASSOC);
                } catch (Exception $e) {
                    // staff table might not exist yet
                }
            }
            // Use the hash from the database to verify the plain-text password from the form
            $isPasswordCorrect = $foundUser && isset($foundUser['password']) && password_verify($password, $foundUser['password']);

            // Role restriction check
            $roleAllowed = true;
            $error = 'Invalid email or password';

            if ($isPasswordCorrect && isset($data['required_role'])) {
                if ($foundUser['role'] !== $data['required_role']) {
                    $isPasswordCorrect = false;
                    $error = "Access denied: Unauthorized role for this portal.";
                }
            }

            echo json_encode([
                'success' => $isPasswordCorrect,
                'user' => $isPasswordCorrect ? (function($u) { unset($u['password']); return $u; })($foundUser) : null,
                'error' => $isPasswordCorrect ? null : $error
            ]);
        } elseif (isset($data['email']) && isset($data['password'])) {
            // Register
            $data['name'] = $data['name'] ?? 'New User';
            $data['role'] = $data['role'] ?? 'customer';
            $data['password'] = password_hash($data['password'], PASSWORD_BCRYPT);
            $success = $user->create($data);
            echo json_encode(['success' => $success]);
        } else {
            echo json_encode(['success' => false, 'error' => 'Missing required fields']);
        }
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
}
