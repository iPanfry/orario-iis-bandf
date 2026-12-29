<?php
ini_set('display_errors', '1');
ini_set('display_startup_errors', '1');
error_reporting(E_ALL);

header('Content-Type: text/plain; charset=utf-8');

try {
    require_once __DIR__ . '/config.php';
    require_once __DIR__ . '/vendor/autoload.php';

    // Percorso corretto verso la cartella data
    $jsonPath = __DIR__ . '/../data/subscriptions.json';
    if (!file_exists($jsonPath)) {
        throw new Exception("File subscriptions.json non trovato in: {$jsonPath}");
    }

    $rawJson = file_get_contents($jsonPath);
    $subs = json_decode($rawJson, true);

    if (empty($subs) || !is_array($subs)) {
        throw new Exception("subscriptions.json è vuoto o non è un array JSON valido.");
    }

    // Prende l'ultima sottoscrizione salvata
    $subData = end($subs);

    echo "=== SOTTOSCRIZIONE SELEZIONATA ===\n";
    echo "Endpoint: " . ($subData['endpoint'] ?? 'MANCANTE') . "\n";
    echo "Chiave p256dh: " . ($subData['keys']['p256dh'] ?? 'ASSENTE') . "\n";
    echo "Chiave auth:   " . ($subData['keys']['auth'] ?? 'ASSENTE') . "\n\n";

    if (empty($subData['endpoint']) || empty($subData['keys']['p256dh']) || empty($subData['keys']['auth'])) {
        throw new Exception("Struttura subscription non valida (endpoint o chiavi mancanti).");
    }

    $webPush = new \Minishlink\WebPush\WebPush([
        'VAPID' => VAPID_CONFIG
    ], [
        'TTL' => 300,
        'urgency' => 'normal',
    ]);

    $subscription = \Minishlink\WebPush\Subscription::create([
        'endpoint' => $subData['endpoint'],
        'keys'     => [
            'p256dh' => $subData['keys']['p256dh'],
            'auth'   => $subData['keys']['auth'],
        ],
    ]);

    $payload = json_encode([
        'title' => 'Test Notifica',
        'body'  => 'Test invio diretto da Altervista',
    ], JSON_UNESCAPED_UNICODE);

    echo "Invio notifica in coda...\n";
    $webPush->queueNotification($subscription, $payload);

    echo "Esecuzione flush()...\n\n";
    $reports = $webPush->flush();

    foreach ($reports as $report) {
        echo "=== ESITO INVIO ===\n";
        echo "Success: " . ($report->isSuccess() ? "SI (201 Created)" : "NO") . "\n";
        echo "Expired: " . ($report->isSubscriptionExpired() ? "SI" : "NO") . "\n";

        $response = $report->getResponse();
        if ($response) {
            echo "HTTP Status: " . $response->getStatusCode() . " " . $response->getReasonPhrase() . "\n";
            echo "Headers:\n";
            foreach ($response->getHeaders() as $name => $values) {
                echo "  {$name}: " . implode(', ', $values) . "\n";
            }
            $body = (string)$response->getBody();
            echo "Body:\n  " . (empty(trim($body)) ? "[VUOTO]" : $body) . "\n";
        } else {
            echo "\nNessuna risposta HTTP ricevuta.\n";
            echo "Motivo fallimento libreria / cURL: " . $report->getReason() . "\n";
        }
    }

} catch (\Throwable $e) {
    echo "ECCEZIONE CATTURATA:\n";
    echo $e->getMessage() . "\n";
    echo "Nel file: " . $e->getFile() . " alla riga " . $e->getLine() . "\n";
}