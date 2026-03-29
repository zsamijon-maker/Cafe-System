<?php
// Staff model
class Staff {
    private $pdo;
    public function __construct($pdo) {
        $this->pdo = $pdo;
    }
    public function getAll() {
        $stmt = $this->pdo->query('SELECT * FROM staff');
        return $stmt->fetchAll();
    }
    public function getById($id) {
        $stmt = $this->pdo->prepare('SELECT * FROM staff WHERE id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }
    public function create($data) {
        $stmt = $this->pdo->prepare('INSERT INTO staff (name, email, password, role) VALUES (?, ?, ?, ?)');
        return $stmt->execute([
            $data['name'],
            $data['email'],
            $data['password'],
            $data['role']
        ]);
    }
    public function update($id, $data) {
        $stmt = $this->pdo->prepare('UPDATE staff SET name=?, email=?, role=? WHERE id=?');
        return $stmt->execute([
            $data['name'],
            $data['email'],
            $data['role'],
            $id
        ]);
    }
    public function delete($id) {
        $stmt = $this->pdo->prepare('DELETE FROM staff WHERE id=?');
        return $stmt->execute([$id]);
    }
}
