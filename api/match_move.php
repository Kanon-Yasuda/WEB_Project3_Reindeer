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
if ($_SERVER["REQUEST_METHOD"] != "POST") reply(["ok" => false, "error" => "Invalid request."], 405);
$data = json_decode(file_get_contents("php://input"), true);
$id = filter_var($data["match_id"] ?? null, FILTER_VALIDATE_INT);
$from = filter_var($data["from"] ?? null, FILTER_VALIDATE_INT);
$to = filter_var($data["to"] ?? null, FILTER_VALIDATE_INT);
$expectedVersion = filter_var($data["version"] ?? null, FILTER_VALIDATE_INT);
$elapsed = filter_var($data["elapsed"] ?? 0, FILTER_VALIDATE_INT);
$userId = (int)$_SESSION["user_id"];
if (!$id || $from === false || $to === false || $elapsed === false || $elapsed < 0) reply(["ok" => false, "error" => "Invalid move."], 400);

try {
$pdo->beginTransaction();
$stmt = $pdo->prepare("SELECT * FROM matches WHERE id = ? FOR UPDATE");
$stmt->execute([$id]);
$match = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$match || ((int)$match["player_one"] != $userId && (int)$match["player_two"] != $userId)) {
$pdo->rollBack();
reply(["ok" => false, "error" => "Match not found."], 404);
}
if ($match["status"] != "active") {
$pdo->rollBack();
reply(["ok" => false, "error" => "This match is not active."], 409);
}
if ($expectedVersion !== false && $expectedVersion !== null && $expectedVersion != $match["version"]) {
$pdo->rollBack();
reply(["ok" => false, "error" => "This board is out of date. Refresh the match."], 409);
}

$isOne = (int)$match["player_one"] == $userId;
$boardColumn = $isOne ? "board_one_state" : "board_two_state";
$moveColumn = $isOne ? "moves_one" : "moves_two";
$doneColumn = $isOne ? "completed_one" : "completed_two";
$timeColumn = $isOne ? "time_one" : "time_two";
$board = json_decode($match[$boardColumn], true);
$count = count($board);
$size = (int)$match["board_size"];
if ($from < 0 || $to < 0 || $from >= $count || $to >= $count || $board[$from] == 0 || $board[$to] != 0) {
$pdo->rollBack();
reply(["ok" => false, "error" => "That move is not valid."], 400);
}
$distance = abs(intdiv($from, $size) - intdiv($to, $size)) + abs(($from % $size) - ($to % $size));
if ($distance != 1) {
$pdo->rollBack();
reply(["ok" => false, "error" => "Only adjacent tiles can move."], 400);
}
$board[$to] = $board[$from];
$board[$from] = 0;
$moves = (int)$match[$moveColumn] + 1;
$won = true;
for ($i = 0; $i < $count - 1; $i++) {
if ($board[$i] != $i + 1) { $won = false; break; }
}
if ($board[$count - 1] != 0) $won = false;

$done = $won ? 1 : (int)$match[$doneColumn];
$time = $won ? $elapsed : (int)$match[$timeColumn];
$winner = null;
$status = "active";
if ($match["competition"] == "speed" && $won) {
$winner = $userId;
$status = "finished";
} elseif ($match["competition"] == "moves" && $won) {
$otherDone = (int)$match[$isOne ? "completed_two" : "completed_one"];
if ($otherDone) {
$myMoves = $moves;
$otherMoves = (int)$match[$isOne ? "moves_two" : "moves_one"];
$myTime = $time;
$otherTime = (int)$match[$isOne ? "time_two" : "time_one"];
$winner = ($myMoves < $otherMoves || ($myMoves == $otherMoves && $myTime <= $otherTime)) ? $userId : (int)($isOne ? $match["player_two"] : $match["player_one"]);
$status = "finished";
}
}
$update = $pdo->prepare("UPDATE matches SET $boardColumn = ?, $moveColumn = ?, $doneColumn = ?, $timeColumn = ?, status = ?, winner_id = ?, version = version + 1, finished_at = IF(? = 'finished', NOW(), finished_at) WHERE id = ? AND status = 'active'");
$update->execute([json_encode($board), $moves, $done, $time, $status, $winner, $status, $id]);

if ($status == "finished") {
$winnerUpdate = $pdo->prepare("INSERT INTO player_stats (user_id, matches_played, matches_won) VALUES (?, 1, 1) ON DUPLICATE KEY UPDATE matches_played = matches_played + 1, matches_won = matches_won + 1");
$loserId = $winner == (int)$match["player_one"] ? (int)$match["player_two"] : (int)$match["player_one"];
$loserUpdate = $pdo->prepare("INSERT INTO player_stats (user_id, matches_played) VALUES (?, 1) ON DUPLICATE KEY UPDATE matches_played = matches_played + 1");
$winnerUpdate->execute([$winner]);
$loserUpdate->execute([$loserId]);
$pdo->prepare("UPDATE player_stats SET rating = rating + 25 WHERE user_id = ?")->execute([$winner]);
$pdo->prepare("UPDATE player_stats SET rating = GREATEST(rating - 15, 100) WHERE user_id = ?")->execute([$loserId]);
}
$pdo->commit();
reply(["ok" => true, "board" => $board, "moves" => $moves, "version" => (int)$match["version"] + 1, "status" => $status, "winner_id" => $winner, "completed" => $won]);
} catch (PDOException $e) {
if ($pdo->inTransaction()) $pdo->rollBack();
error_log($e->getMessage());
reply(["ok" => false, "error" => "Could not save that move."], 500);
}
?>