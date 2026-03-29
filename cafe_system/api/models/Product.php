<?php
// Product model
class Product {
    private $pdo;
    public function __construct($pdo) {
        $this->pdo = $pdo;
    }
    public function getAll() {
        $stmt = $this->pdo->query('SELECT * FROM products');
        return $stmt->fetchAll();
    }
    public function getById($id) {
        $stmt = $this->pdo->prepare('SELECT * FROM products WHERE id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }
    public function create($data) {
        $stmt = $this->pdo->prepare('INSERT INTO products (name, category, description, price, image_url, stock, emoji, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
        return $stmt->execute([
            $data['name'],
            $data['category'] ?? null,
            $data['description'] ?? null,
            $data['price'],
            $data['image_url'] ?? null,
            $data['stock'] ?? 0,
            $data['emoji'] ?? '☕',
            $data['status'] ?? 'available'
        ]);
    }
    public function update($id, $data) {
        // If image_url is not set, preserve the old value
        if (!isset($data['image_url']) || !$data['image_url']) {
            $stmt = $this->pdo->prepare('SELECT image_url FROM products WHERE id = ?');
            $stmt->execute([$id]);
            $data['image_url'] = $stmt->fetchColumn();
        }
        $stmt = $this->pdo->prepare('UPDATE products SET name=?, category=?, description=?, price=?, image_url=?, stock=?, emoji=?, status=? WHERE id=?');
        return $stmt->execute([
            $data['name'],
            $data['category'] ?? null,
            $data['description'] ?? null,
            $data['price'],
            $data['image_url'],
            $data['stock'] ?? 0,
            $data['emoji'] ?? '☕',
            $data['status'] ?? 'available',
            $id
        ]);
    }
    public function delete($id) {
        $stmt = $this->pdo->prepare('DELETE FROM products WHERE id=?');
        return $stmt->execute([$id]);
    }
}
