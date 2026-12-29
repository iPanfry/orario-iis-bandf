<?php
declare(strict_types=1);

// Token segreto per autorizzare le chiamate di cronjob.org a send.php
define('PUSH_API_SECRET', 'Lx8NfCCM4d4Gi4baavBcCKYL02RV5V8TLLlLZKxVi2WcWMHnVBDR7zuJCoW3P7jeYnKM2ffqZWnUSYM506wV8vymqIr731hbhDbZ');

require_once __DIR__ . '/vendor/autoload.php';

// Percorso verso ../data/subscriptions.json
define('SUBSCRIPTIONS_FILE', dirname(__DIR__) . '/data/subscriptions.json');

// Credenziali VAPID
const VAPID_CONFIG = [
    'subject'    => 'https://gruppo.altervista.org',
    'publicKey'  => 'BBwHQSQYulKzEvVvV86F9PptAFkmx-sHN77uEQOTtfArZLYQFC1Mh2_tqNeeS_luVP86TmO9R5GIgVsle-fHVB0',
    'privateKey' => 'Jxg_vR_n6kf9XaG7QYxBfaMf7CD7E9mnYsoDuvCXXeI',
];

/**
 * Legge tutte le sottoscrizioni memorizzate (usata da send.php per l'invio batch)
 */
function getSubscriptions(): array
{
    if (!file_exists(SUBSCRIPTIONS_FILE)) {
        return [];
    }

    $content = file_get_contents(SUBSCRIPTIONS_FILE);
    if (!$content) {
        return [];
    }

    $data = json_decode($content, true);
    return is_array($data) ?$data : [];
}

/**
 * Scrive le sottoscrizioni con blocco esclusivo sul file
 */
function saveSubscriptions(array $subscriptions): bool
{
    $dir = dirname(SUBSCRIPTIONS_FILE);
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }

    $json = json_encode(array_values($subscriptions), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    return file_put_contents(SUBSCRIPTIONS_FILE, $json, LOCK_EX) !== false;
}

/**
 * Aggiorna il file subscriptions.json gestendo una coda di attesa sicura (flock).
 * Se il file è occupato da un'altra richiesta simultanea, il processo attende il suo turno prima di leggere e scrivere.
 */
function updateSubscriptionsWithQueue(callable $callback): bool
{
    $dir = dirname(SUBSCRIPTIONS_FILE);
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }

    // Modalità 'c+': apre in lettura/scrittura senza troncare, creandolo se non esiste
    $fp = fopen(SUBSCRIPTIONS_FILE, 'c+');
    if (!$fp) {
        return false;
    }

    // LOCK_EX mette il processo in coda finché non ottiene l'accesso esclusivo
    if (!flock($fp, LOCK_EX)) {
        fclose($fp);
        return false;
    }

    // Legge lo stato più aggiornato del file dopo aver ottenuto il turno nella coda
    clearstatcache(true, SUBSCRIPTIONS_FILE);
    $size = filesize(SUBSCRIPTIONS_FILE);
    $content =$size > 0 ? fread($fp,$size) : '';

    $subscriptions = [];
    if (!empty($content)) {
        $decoded = json_decode($content, true);
        if (is_array($decoded)) {
            $subscriptions =$decoded;
        }
    }

    // Applica le modifiche tramite la callback
    $result = $callback($subscriptions);

    // Tronca il file e riscrive il JSON aggiornato
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode(array_values($result), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
    fflush($fp);

    // Rilascia il lock per il prossimo utente in attesa nella coda
    flock($fp, LOCK_UN);
    fclose($fp);

    return true;
}