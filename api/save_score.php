<?php

session_start();
header("Content-Type: application/json");

require_once "db_connect.php";

function sendError($message, $status) {
http_response_code($status);
echo json_encode(["error" => $message]);
exit();
}

if (!isset($_SESSION["user_id"])) {
sendError("Please log in before saving your score.", 401);
}

if ($_SERVER["REQUEST_METHOD"] != "POST") {
sendError("Invalid request.", 405);
}

$data = json_decode(file_get_contents("php://input"), true);

if (!is_array($data)) {
sendError("Invalid score information.", 400);
}

$size = filter_var($data["board_size"] ?? null, FILTER_VALIDATE_INT);
$moves = filter_var($data["moves"] ?? null, FILTER_VALIDATE_INT);
$time = filter_var($data["time_seconds"] ?? null, FILTER_VALIDATE_INT);
$image = $data["image_mode"] ?? "";

if (!in_array($size, [3, 4, 6, 8, 10], true)) {
sendError("Invalid board size.", 400);
}

if (!in_array($image, ["tree", "snowman", "reindeer"], true)) {
sendError("Invalid picture selection.", 400);
}

if ($moves === false || $moves < 1 || $moves > 100000) {
sendError("Invalid move count.", 400);
}

if ($time === false || $time < 0 || $time > 86400) {
sendError("Invalid completion time.", 400);
}

try {
$stmt = $pdo->prepare(
"INSERT INTO game_scores
(user_id, board_size, image_mode, moves, time_seconds)
VALUES (?, ?, ?, ?, ?)"
);

$stmt->execute([
$_SESSION["user_id"],
$size,
$image,
$moves,
$time
]);

echo json_encode([
"success" => true,
"message" => "Score saved."
]);

} catch (PDOException $e) {
error_log($e->getMessage());
sendError("There was a problem saving your score.", 500);
}

?>