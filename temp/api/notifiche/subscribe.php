<?php
declare(strict_types=1);

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require_once __DIR__ . '/config.php';

$raw = file_get_contents('php://input');
$input = json_decode($raw, true);

if (!isset($input['endpoint']) || empty($input['keys']['p256dh']) || empty($input['keys']['auth'])) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Dati sottoscrizione mancanti o non validi']);
    exit;
}

$endpoint = trim((string)$input['endpoint']);

// Lettura esclusiva da $input['data']
$incomingClass     = $input['data']['classe'] ?? null;
$incomingTeacher   = $input['data']['docente'] ?? null;
$incomingNCAStatus = $input['data']['NCAStatus'];

// Normalizzazione
$finalClass = ($incomingClass !== null && trim((string)$incomingClass) !== '')
    ? strtoupper(trim((string)$incomingClass))
    : null;

$finalTeacher = ($incomingTeacher !== null && trim((string)$incomingTeacher) !== '')
    ? trim((string)$incomingTeacher)
    : null;

$finalNCAStatus = filter_var($incomingNCAStatus, FILTER_VALIDATE_BOOLEAN);

$keys = [
    'p256dh' => trim((string)$input['keys']['p256dh']),
    'auth'   => trim((string)$input['keys']['auth']),
];

$action = 'created';

// Esecuzione atomica con coda
$success = updateSubscriptionsWithQueue(function (array $subscriptions) use ($endpoint, $keys, $finalClass, $finalTeacher, $finalNCAStatus, &$action): array {
    $found = false;

    foreach ($subscriptions as &$sub) {
        if ($sub['endpoint'] === $endpoint) {
            $sub['keys']       = $keys;
            $sub['classe']     = $finalClass;
            $sub['docente']    = $finalTeacher;
            $sub['NCAStatus']  = $finalNCAStatus;
            $sub['updated_at'] = date('Y-m-d H:i:s');
            $found = true;
            $action = 'updated';
            break;
        }
    }
    unset($sub);

    if (!$found) {
        $subscriptions[] = [
            'endpoint'   => $endpoint,
            'keys'       => $keys,
            'classe'     => $finalClass,
            'docente'    => $finalTeacher,
            'NCAStatus'  => $finalNCAStatus,
            'updated_at' => date('Y-m-d H:i:s'),
        ];
        $action = 'created';
    }

    return $subscriptions;
});

if (!$success) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Impossibile accedere al registro sottoscrizioni']);
    exit;
}

echo json_encode([
    'status'    => 'ok',
    'action'    => $action,
    'classe'    => $finalClass,
    'docente'   => $finalTeacher,
    'NCAStatus' => $finalNCAStatus,
    'message'   => $action === 'updated' ? 'Sottoscrizione aggiornata con successo' : 'Nuova sottoscrizione registrata'
]);