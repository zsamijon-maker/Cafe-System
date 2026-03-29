<?php
/**
 * DYNAMIC REPORT EXPORTER
 * Handles Inventory and Sales reports in Excel-compatible CSV format.
 */

require_once __DIR__ . '/config/database.php';

// 1. Get the requested report type
$reportType = $_GET['report_type'] ?? 'inventory';
$timestamp = date("Y-m-d_His");
$filename = ($reportType === 'sales' ? "sales_report_" : "inventory_report_") . $timestamp . ".csv";

// 2. Set Browser Headers for CSV Download
header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename=' . $filename);

// 3. Open output stream
$output = fopen('php://output', 'w');

if ($reportType === 'sales') {
    // --- SALES REPORT LOGIC ---
    
    // Define Column Headers for Sales
    fputcsv($output, [
        'Order ID', 
        'Item Name', 
        'Quantity Sold', 
        'Subtotal (Price x Qty)', 
        'Tax (10%)', 
        'Delivery Fee',
        'Total (with Tax)', 
        'Order Type', 
        'Date', 
        'Status'
    ]);

    // Fetch completed order line-items
    $query = "SELECT o.order_id, p.name as item_name, oi.quantity, oi.price, o.order_type, o.created_at, o.status 
              FROM orders o 
              JOIN order_items oi ON o.order_id = oi.order_id 
              JOIN products p ON oi.product_id = p.id 
              WHERE o.status = 'completed' 
              ORDER BY o.created_at DESC";
    
    $stmt = $pdo->query($query);
    $totalSubtotal = 0;
    $totalTax = 0;
    $totalRevenue = 0;
    $totalDelivery = 0;
    $processedOrders = []; // Track IDs to add delivery fee only once per order

    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $subtotal = (float)$row['price'] * (int)$row['quantity'];
        $tax = $subtotal * 0.10; // 10% tax calculation

        // Check if this is a delivery and if we haven't counted the fee for this order yet
        $deliveryFee = 0;
        if ($row['order_type'] === 'delivery' && !in_array($row['order_id'], $processedOrders)) {
            $deliveryFee = 50.00;
            $processedOrders[] = $row['order_id'];
        }

        $total = $subtotal + $tax + $deliveryFee;

        $totalSubtotal += $subtotal;
        $totalTax += $tax;
        $totalDelivery += $deliveryFee;
        $totalRevenue += $total;

        fputcsv($output, [
            "#" . $row['order_id'],
            $row['item_name'],
            $row['quantity'],
            number_format($subtotal, 2),
            number_format($tax, 2),
            number_format($deliveryFee, 2),
            number_format($total, 2),
            ucfirst($row['order_type']),
            date("Y-m-d H:i", strtotime($row['created_at'])),
            ucfirst($row['status'])
        ]);
    }

    // Add a summary row for total revenue at the bottom
    fputcsv($output, []); // Empty row for spacing
    fputcsv($output, [
        'TOTAL REVENUE',
        '',
        '',
        number_format($totalSubtotal, 2),
        number_format($totalTax, 2),
        number_format($totalDelivery, 2),
        number_format($totalRevenue, 2),
        '',
        '',
        ''
    ]);

} else {
    // --- INVENTORY REPORT LOGIC (DEFAULT) ---

    // Define Column Headers for Inventory
    fputcsv($output, ['Product ID', 'Product Name', 'Description', 'Category', 'Price', 'Stock Quantity', 'Status']);

    $stmt = $pdo->query("SELECT id, name, description, category, price, stock, status FROM products ORDER BY category, name");

    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        fputcsv($output, [
            $row['id'],
            $row['name'],
            $row['description'],
            $row['category'],
            number_format($row['price'], 2),
            $row['stock'],
            ucfirst($row['status'])
        ]);
    }
}

fclose($output);
exit;