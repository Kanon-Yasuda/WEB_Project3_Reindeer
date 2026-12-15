<?php
session_start();
header("Content-Type: application/json");
require_once "db_connect.php";
function reply($data, $status = 200) { http_response_code($status); echo json_encode($data); exit(); }
if (!isset($_SESSION["user_id"])) reply(["ok" => false, "error" => "Please log in first."], 401);
$userId = (int)$_SESSION["user_id"];
$data = json_decode(file_get_contents("php://input"), true);
$action = $data["action"] ?? "";
if ($_SERVER["REQUEST_METHOD"] != "POST") reply(["ok" => false, "error" => "Invalid request."], 405);
try {
if ($action == "start") {
$size = filter_var($data["board_size"] ?? null, FILTER_VALIDATE_INT);
$image = $data["image_mode"] ?? "";
if (!in_array($size, [3, 4, 6, 8, 10], true) || !in_array($image, ["tree", "snowman", "reindeer"], true)) reply(["ok" => false, "error" => "Invalid game settings."], 400);
$stmt = $pdo->prepare("INSERT INTO game_sessions (user_id, board_size, image_mode) VALUES (?, ?, ?)");
$stmt->execute([$userId, $size, $image]);
$_SESSION["active_game_session"] = (int)$pdo->lastInsertId();
reply(["ok" => true, "session_id" => $_SESSION["active_game_session"]]);
}
if ($action == "update") {
$id = (int)($_SESSION["active_game_session"] ?? 0);
$moves = filter_var($data["moves"] ?? null, FILTER_VALIDATE_INT);
$seconds = filter_var($data["time_seconds"] ?? null, FILTER_VALIDATE_INT);
if (!$id || $moves === false || $moves < 0 || $seconds === false || $seconds < 0) reply(["ok" => false, "error" => "Invalid session update."], 400);
$stmt = $pdo->prepare("UPDATE game_sessions SET moves = ?, time_seconds = ? WHERE id = ? AND user_id = ? AND completed = 0");
$stmt->execute([$moves, $seconds, $id, $userId]);
reply(["ok" => true]);
}
if ($action == "abandon") {
$id = (int)($_SESSION["active_game_session"] ?? 0);
if ($id) {
$stmt = $pdo->prepare("UPDATE game_sessions SET abandoned = 1 WHERE id = ? AND user_id = ? AND completed = 0");
$stmt->execute([$id, $userId]);
unset($_SESSION["active_game_session"]);
}
reply(["ok" => true]);
}
reply(["ok" => false, "error" => "Unknown session action."], 400);
} catch (PDOException $e) {
error_log($e->getMessage());
reply(["ok" => false, "error" => "Could not save the game session."], 500);
}
?>