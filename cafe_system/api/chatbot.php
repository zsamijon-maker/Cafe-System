<?php
/**
 * Groq AI Chatbot Backend for BrewHaven Café
 */
header('Content-Type: application/json');

// Get the posted message
$input = file_get_contents("php://input");
$data = json_decode($input, true);
$userMessage = $data['message'] ?? '';

if (empty($userMessage)) {
    echo json_encode(["reply" => "I didn't catch that. How can I help you today?"]);
    exit;
}

// Groq Configuration
// We load the API key from a separate config file that is ignored by Git
require_once __DIR__ . '/config/keys.php';
$apiKey = defined('GROQ_API_KEY') ? GROQ_API_KEY : ''; 
$url = "https://api.groq.com/openai/v1/chat/completions";

$payload = [
    "model" => "llama3-8b-8192",
    "messages" => [
        [
            "role" => "system", 
            "content" => "You are BrewHaven AI, a friendly and concise café assistant. Help users with the menu (coffee, tea, pastries), the ordering process, and general café services. All prices are in Philippine Pesos (₱). Keep responses short, helpful, and use café-related emojis. If asked about the menu, mention we have Espresso, Cappuccinos, and fresh Muffins."
        ],
        ["role" => "user", "content" => $userMessage]
    ],
    "temperature" => 0.7
];

$options = [
    "http" => [
        "header"  => "Content-Type: application/json\r\n" .
                     "Authorization: Bearer $apiKey\r\n",
        "method"  => "POST",
        "content" => json_encode($payload),
        "ignore_errors" => true
    ]
];

$context  = stream_context_create($options);
$response = file_get_contents($url, false, $context);
$result = json_decode($response, true);

// Extract the AI reply
$reply = $result['choices'][0]['message']['content'] ?? "I'm having a little trouble connecting to the espresso machine (my server). Try asking me again in a moment!";

echo json_encode(["reply" => $reply]);