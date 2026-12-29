<?php

header("Content-Type: application/json; charset=UTF-8");

$path = __DIR__ . "/../data/app-config.json";

$contenuto = json_decode(file_get_contents($path), true);

echo json_encode([
    "success" => true,
    "message" => "Stato del controllo del PWA restituito correttamente",
    "data" => $contenuto
]);