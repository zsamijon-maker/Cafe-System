<?php
/**
 * EXPORT ORDERS TO EXCEL (CSV)
 * This script fetches orders from the MySQL database and generates a downloadable CSV file.
 */

require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/models/Order.php';

// 1. Set the download headers for the browser
$filename = "orders_report_" . date("Y-m-d") . ".csv";
header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename=' . $filename);

// 2. Open the PHP output stream (this acts like a file being written on the fly)
$output = fopen('php://output', 'w');

// 3. Define the column headers for the Excel/CSV file
fputcsv($output, [
    'Order ID', 
    'Customer Name', 
    'Order Type', 
    'Items', 
    'Subtotal', 
    'Tax (10%)', 
    'Delivery Fee', 
    'Total', 
    'Status', 
    'Date', 
    'Special Instructions'
]);

// 4. Fetch the data using your existing Order model
$orderModel = new Order($pdo);
$allOrders = $orderModel->getAll();

// Get optional filter from URL (e.g., export_orders.php?status=completed)
$filterStatus = $_GET['status'] ?? 'completed';

// 5. Loop through each order and write it to the CSV
foreach ($allOrders as $order) {
    // If a filter is set, skip orders that don't match
    if ($filterStatus !== 'all' && $order['status'] !== $filterStatus) {
        continue;
    }

    // Flatten the items array into a single readable string (e.g., "Latte x2, Muffin x1")
    $itemStrings = [];
    foreach ($order['items'] as $item) {
        $itemStrings[] = $item['name'] . " x" . $item['qty'];
    }
    $itemsList = implode(", ", $itemStrings);

    // Business Logic Calculations (Based on your app.js CONFIG)
    // Tax: 10%, Delivery: 50.00
    $total = (float)$order['total_price'];
    $isDelivery = ($order['order_type'] === 'delivery');
    $deliveryFee = $isDelivery ? 50.00 : 0.00;
    
    // Formula to back-calculate subtotal and tax from the total price
    $subtotal = ($total - $deliveryFee) / 1.10;
    $tax = $subtotal * 0.10;

    // 6. Put the data into the row
    fputcsv($output, [
        "#" . $order['order_id'],
        $order['customer_name'],
        ucfirst($order['order_type']),
        $itemsList,
        number_format($subtotal, 2),
        number_format($tax, 2),
        number_format($deliveryFee, 2),
        number_format($total, 2),
        ucfirst($order['status']),
        date("Y-m-d H:i", strtotime($order['created_at'])),
        $order['notes']
    ]);
}

// 7. Close the stream
fclose($output);
exit;
?>