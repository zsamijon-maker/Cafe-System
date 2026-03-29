<?php
// Cart model
class Cart {
    private $pdo;
    public function __construct($pdo) {
        $this->pdo = $pdo;
    }
    public function getCart($user_id) {
        $stmt = $this->pdo->prepare('SELECT * FROM cart WHERE user_id = ?');
        $stmt->execute([$user_id]);
        return $stmt->fetch();
    }
    public function addItem($cart_id, $product_id, $quantity) {
        $stmt = $this->pdo->prepare('INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)');
        return $stmt->execute([$cart_id, $product_id, $quantity]);
    }
    public function removeItem($cart_id, $product_id) {
        $stmt = $this->pdo->prepare('DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?');
        return $stmt->execute([$cart_id, $product_id]);
    }
    public function updateQuantity($cart_id, $product_id, $quantity) {
        $stmt = $this->pdo->prepare('UPDATE cart_items SET quantity = ? WHERE cart_id = ? AND product_id = ?');
        return $stmt->execute([$quantity, $cart_id, $product_id]);
    }
    public function getItems($cart_id) {
        $stmt = $this->pdo->prepare('SELECT * FROM cart_items WHERE cart_id = ?');
        $stmt->execute([$cart_id]);
        return $stmt->fetchAll();
    }
}
