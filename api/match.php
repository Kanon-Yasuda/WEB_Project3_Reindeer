<?php
session_start();
header("Content-Type: application/json");
require_once "db_connect.php";

function reply($data, $status = 200) {
http_response_code($status);
echo json_encode($data);
exit();
}

if (!isset($_SESSION["user_id"])) reply(["ok" => false, "error" => "Please log in first."], 401);
$userId = (int)$_SESSION["user_id"];
$action = $_GET["action"] ?? "";

if ($action == "join") {
if ($_SERVER["REQUEST_METHOD"] != "POST") reply(["ok" => false, "error" => "Invalid request."], 405);
$data = json_decode(file_get_contents("php://input"), true);
$size = filter_var($data["board_size"] ?? null, FILTER_VALIDATE_INT);
$image = $data["image_mode"] ?? "";
$competition = $data["competition"] ?? "speed";
if (!in_array($size, [3, 4, 6, 8, 10], true) || !in_array($image, ["tree", "snowman", "reindeer"], true) || !in_array($competition, ["speed", "moves"], true)) {
reply(["ok" => false, "error" => "Invalid match settings."], 400);
}

try {
$pdo->beginTransaction();
$find = $pdo->prepare("SELECT id FROM matches WHERE status = 'waiting' AND player_one <> ? AND board_size = ? AND image_mode = ? AND competition = ? ORDER BY id LIMIT 1 FOR UPDATE");
$find->execute([$userId, $size, $image, $competition]);
$waiting = $find->fetch(PDO::FETCH_ASSOC);

if ($waiting) {
$update = $pdo->prepare("UPDATE matches SET player_two = ?, board_two_state = board_one_state, status = 'active', version = version + 1 WHERE id = ? AND status = 'waiting'");
$update->execute([$userId, $waiting["id"]]);
$matchId = (int)$waiting["id"];
$status = "active";
} else {
$board = range(1, $size * $size - 1);
$board[] = 0;
$empty = count($board) - 1;
$previous = -1;
for ($i = 0; $i < $size * $size * 25; $i++) {
$choices = [];
$row = intdiv($empty, $size);
$col = $empty % $size;
if ($row > 0) $choices[] = $empty - $size;
if ($row < $size - 1) $choices[] = $empty + $size;
if ($col > 0) $choices[] = $empty - 1;
if ($col < $size - 1) $choices[] = $empty + 1;
$choices = array_values(array_filter($choices, function($v) use ($previous) { return $v != $previous; }));
$next = $choices[random_int(0, count($choices) - 1)];
$board[$empty] = $board[$next];
$board[$next] = 0;
$previous = $empty;
$empty = $next;
}
$insert = $pdo->prepare("INSERT INTO matches (player_one, board_size, image_mode, competition, board_one_state) VALUES (?, ?, ?, ?, ?)");
$insert->execute([$userId, $size, $image, $competition, json_encode($board)]);
$matchId = (int)$pdo->lastInsertId();
$status = "waiting";
}
$pdo->commit();
reply(["ok" => true, "match_id" => $matchId, "status" => $status]);
} catch (PDOException $e) {
if ($pdo->inTransaction()) $pdo->rollBack();
error_log($e->getMessage());
reply(["ok" => false, "error" => "Could not join a match."], 500);
}
}

if ($action == "status") {
$id = filter_var($_GET["id"] ?? null, FILTER_VALIDATE_INT);
if (!$id) reply(["ok" => false, "error" => "Invalid match."], 400);
$stmt = $pdo->prepare("SELECT m.*, u1.username AS player_one_name, u2.username AS player_two_name FROM matches m JOIN users u1 ON m.player_one = u1.id LEFT JOIN users u2 ON m.player_two = u2.id WHERE m.id = ? AND (m.player_one = ? OR m.player_two = ?)");
$stmt->execute([$id, $userId, $userId]);
$match = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$match) reply(["ok" => false, "error" => "Match not found."], 404);
$isOne = (int)$match["player_one"] == $userId;
$match["board"] = json_decode($isOne ? $match["board_one_state"] : $match["board_two_state"], true);
$match["player_one_id"] = (int)$match["player_one"];
$match["player_two_id"] = $match["player_two"] === null ? null : (int)$match["player_two"];
$match["current_user_id"] = $userId;
$match["player_one"] = $match["player_one_name"];
$match["player_two"] = $match["player_two_name"];
$match["your_moves"] = (int)$match[$isOne ? "moves_one" : "moves_two"];
$match["opponent_moves"] = (int)$match[$isOne ? "moves_two" : "moves_one"];
unset($match["board_one_state"], $match["board_two_state"]);
reply(["ok" => true, "match" => $match]);
}
reply(["ok" => false, "error" => "Unknown match action."], 400);
?>