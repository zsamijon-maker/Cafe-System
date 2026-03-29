<?php
// User model
class User {
    private $pdo;
    public function __construct($pdo) {
        $this->pdo = $pdo;
    }
    public function getByEmail($email) {
        $stmt = $this->pdo->prepare('SELECT * FROM admins WHERE email = ?');
        $stmt->execute([$email]);
        return $stmt->fetch();
    }
    public function create($data) {
        $stmt = $this->pdo->prepare('INSERT INTO admins (name, email, password, role) VALUES (?, ?, ?, ?)');
        return $stmt->execute([
            $data['name'],
            $data['email'],
            $data['password'],
            $data['role']
        ]);
    }
}
