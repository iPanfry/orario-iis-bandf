<?php
declare(strict_types=1);

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Authorization");
header('Content-Type: application/json; charset=utf-8');

// Gestione preflight CORS
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// 1. RIFIUTO TUTTI I METODI DIVERSI DA POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    header('Allow: POST');
    echo json_encode([
        'status'  => 'error',
        'message' => 'Metodo non consentito. Richiesto: POST'
    ]);
    exit;
}

require_once __DIR__ . '/config.php';

// 2. CONTROLLO BEARER TOKEN
$providedKey = null;
$authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';

if (preg_match('/Bearer\s(\S+)/', $authHeader, $matches)) {
    $providedKey = $matches[1];
}

if (!$providedKey || !hash_equals(PUSH_API_SECRET, $providedKey)) {
    http_response_code(401);
    echo json_encode([
        'status'  => 'error',
        'message' => 'Non autorizzato: token Bearer non valido o assente.'
    ]);
    exit;
}

// 3. RECUPERO ISCRITTI
$subscriptions = getSubscriptions();

if (empty($subscriptions)) {
    echo json_encode([
        'status'  => 'empty',
        'message' => 'Nessun dispositivo registrato.'
    ]);
    exit;
}

// 4. INVIO WEBPUSH
use Minishlink\WebPush\WebPush;
use Minishlink\WebPush\Subscription;

$webPush = new WebPush([
    'VAPID' => VAPID_CONFIG
]);

$timezone = new DateTimeZone('Europe/Rome');
$data = new DateTime('now', $timezone);
$w = (int) $data->format('w'); // 0 = Domenica, 1 = Lunedì, ..., 6 = Sabato

// Se è weekend (Domenica o Sabato), evita errori di indice negativo o fuori range
if ($w === 0 || $w === 6) {
    echo json_encode([
        'status'  => 'skipped',
        'message' => 'Oggi non è un giorno scolastico.'
    ]);
    exit;
}

$giornoSettimana = $w - 1; // 0 = Lunedì, 1 = Martedì, ...

$jsonPath = __DIR__ . '/../data/pwa.json';
if (!file_exists($jsonPath)) {
    http_response_code(500);
    echo json_encode([
        'status'  => 'error',
        'message' => 'File pwa.json non trovato.'
    ]);
    exit;
}

$json = json_decode(file_get_contents($jsonPath), true);

$debugLog = [];
$queuedCount = 0;

foreach ($subscriptions as $idx => $sub) {
    $classe  = trim((string)($sub['classe'] ?? ''));
    $docente = trim((string)($sub['docente'] ?? ''));

    // Verifica se è iscritto come docente o senza classe
    if ($classe === '') {
        $debugLog[] = "Destinatario #{$idx} saltato: 'classe' vuota o null (docente presente: '{$docente}')";
        continue;
    }

    // Verifica se la classe esiste nel JSON
    if (!isset($json['orario']['classe'][$classe])) {
        $classiDisponibili = array_slice(array_keys($json['orario']['classe'] ?? []), 0, 5);
        $debugLog[] = "Destinatario #{$idx} saltato: classe '{$classe}' non trovata in pwa.json. Esempi nel file: " . implode(', ', $classiDisponibili);
        continue;
    }

    // Verifica se esiste l'indice del giorno della settimana
    if (!isset($json['orario']['classe'][$classe][$giornoSettimana])) {
        $debugLog[] = "Destinatario #{$idx} saltato: giorno indice {$giornoSettimana} non presente per classe '{$classe}'";
        continue;
    }

    // Verifica presenza prima ora
    $lezioniGiorno = $json['orario']['classe'][$classe][$giornoSettimana];
    if (empty($lezioniGiorno[0])) {
        $debugLog[] = "Destinatario #{$idx} saltato: nessuna lezione trovata all'ora indice 0 per '{$classe}' nel giorno {$giornoSettimana}";
        continue;
    }

    $primaOra = $lezioniGiorno[0];
    $materia  = !empty($primaOra[0]) ? trim((string)$primaOra[0]) : 'lezione';
    $aula     = !empty($primaOra[1]) ? trim((string)$primaOra[1]) : 'aula non definita';

    // 5. PAYLOAD FISSO GESTITO DA BACKEND
    $payload = json_encode([
        'title' => 'Ecco la tua classe',
        'body'  => "In prima ora devi andare in {$aula} per fare {$materia}.",
        'icon'  => '/www2/timetables/orari-web-app/client/logo192.png',
        'badge' => '/www2/timetables/orari-web-app/client/logo192.png',
        'data'  => [
            'url' => '/www2/timetables/orari-web-app/client/'
        ]
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

    try {
        $subObj = Subscription::create([
            'endpoint' => $sub['endpoint'],
            'keys'     => [
                'p256dh' => $sub['keys']['p256dh'],
                'auth'   => $sub['keys']['auth']
            ]
        ]);
        $webPush->queueNotification($subObj, $payload);
        $queuedCount++;
        $debugLog[] = "Destinatario #{$idx} ({$classe}): notifica accodata correttamente.";
    } catch (\Throwable $e) {
        $debugLog[] = "Destinatario #{$idx} Errore Subscription::create: " . $e->getMessage();
    }
}

$sent = 0;
$failed = 0;
$expiredEndpoints = [];

foreach ($webPush->flush() as $report) {
    $endpoint = $report->getEndpoint();

    if ($report->isSuccess()) {
        $sent++;
    } else {
        $failed++;

        $response = $report->getResponse();
        $statusCode = $response ? $response->getStatusCode() : 0;
        $reason = $report->getReason();
        $debugLog[] = "Invio fallito su endpoint " . substr($endpoint, 0, 30) . "... - HTTP {$statusCode} - Motivo: {$reason}";

        // Rimuove per sottoscrizione scaduta o rifiutata dai provider (Google/Apple)
        if ($report->isSubscriptionExpired() || in_array($statusCode, [400, 403, 404, 410], true)) {
            $expiredEndpoints[] = $endpoint;
        }
    }
}

// Rimozione automatica delle sottoscrizioni non più valide o disattivate
if (!empty($expiredEndpoints)) {
    $cleanList = array_values(array_filter($subscriptions, function ($item) use ($expiredEndpoints) {
        return !in_array($item['endpoint'], $expiredEndpoints, true);
    }));
    saveSubscriptions($cleanList);
}

echo json_encode([
    'status'      => 'success',
    'accodate'    => $queuedCount,
    'inviate'     => $sent,
    'fallite'     => $failed,
    'rimossi'     => count($expiredEndpoints),
    'destinatari' => count($subscriptions),
    'debug'       => $debugLog
], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);