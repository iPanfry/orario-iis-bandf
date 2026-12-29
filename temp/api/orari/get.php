<?php

header("Content-Type: application/json; charset=UTF-8");

$tz = new DateTimeZone('Europe/Rome');
$date = new DateTime('now', $tz);

$giornoNum = (int)$date->format('N');
$sabato = ($giornoNum === 6) ? clone $date : (clone $date)->modify('last saturday');
$sabato->setTime(0, 0, 0);

$venerdi = (clone $sabato)->modify('+6 days');
$venerdi->setTime(23, 59, 59);

$intervallo = $sabato->format('d/m/Y') . ' - ' . $venerdi->format('d/m/Y');

$url = "https://scuolesuperioridizagarolo.edu.it/www2/json/pwa.json";

$opzioni = [
    "http" => [
        "method"  => "GET",
        "timeout" => 10,
        "header"  => "User-Agent: PHP-Script\r\n"
    ]
];

$contesto = stream_context_create($opzioni);
$risposta = @file_get_contents($url, false, $contesto);

if ($risposta === false) {
    http_response_code(502);
    echo json_encode([
        "success" => false,
        "message" => "Impossibile recuperare il file remoto"
    ]);
    exit;
}

$contenuto = json_decode($risposta, true);


$v = "0.0.1";

echo json_encode([
    "success" => true,
    "message" => "Oggetto JSON dell'orario restituito correttamente",
    "settimana" => [
    	'start' => $sabato->getTimestamp() * 1000,
    	'end'   => ($venerdi->getTimestamp() * 1000) + 999
    ],
    "v" => $v,
    "data" => $contenuto
]);