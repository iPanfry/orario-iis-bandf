<?php

header("Content-Type: application/json; charset=UTF-8");

$path = __DIR__ . "/../data/app-config.json";

$payload = json_decode(file_get_contents("php://input"), true);
$password = $payload["password"] ?? null;

if ($password !== "PIZZA-MORTADELLA-IIS-BANDF") {
    http_response_code(401);
    echo json_encode([
    "success" => false,
    "error" => "Non autorizzato"
    ]);
    exit;
}

$controlloPWA = $payload["data"]["controlloPWA"] ?? true;

file_put_contents($path, json_encode(["controlloPWA" => $controlloPWA]));
echo json_encode([
  	"success" => true,
  	"message" => "Controllo del PWA aggiornato correttamente"
]);
