<?php

header("Content-Type: application/json; charset=UTF-8");

$v = "0.0.1";

echo json_encode([
    "success" => true,
    "message" => "Versione del JSON dell'orario restituito correttamente",
    "v" => $v
]);