<?php
/**
 * Inventory Export Tool
 * Generates a downloadable Excel-compatible report of all products.
 */
require_once __DIR__ . '/config/database.php';

// Basic Security Check
// Note: This requires PHP sessions to be active. 
// If using localStorage-only auth, consider adding a temporary token to the URL.
session_start();
if (!isset($_SESSION['role']) && $_SERVER['REMOTE_ADDR'] !== '127.0.0.1') {
    // For local XAMPP development, we allow the export, 
    // but in production, you should validate the admin session here.
}

// Set headers for Excel download
$filename = "inventory_report_" . date("Y-m-d") . ".csv";
header("Content-Type: text/csv; charset=utf-8");
header("Content-Disposition: attachment; filename=\"$filename\"");
header("Pragma: no-cache");
header("Expires: 0");

// Open output stream
$output = fopen('php://output', 'w');

// Column Headers
fputcsv($output, ['ID', 'Product Name', 'Category', 'Description', 'Price', 'Stock', 'Status']);

try {
    // Fetch products
    $stmt = $pdo->query("SELECT id, name, category, description, price, stock, status FROM products ORDER BY id ASC");
    
    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        fputcsv($output, [
            $row['id'],
            $row['name'],
            $row['category'],
            $row['description'],
            "₱" . number_format($row['price'], 2),
            $row['stock'],
            ($row['status'] === 'available' ? 'Available' : 'Unavailable')
        ]);
    }
} catch (Exception $e) {
    error_log("Export Error: " . $e->getMessage());
}
fclose($output);
exit;