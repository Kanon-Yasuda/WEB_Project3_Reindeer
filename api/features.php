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
$method = $_SERVER["REQUEST_METHOD"];

try {
$pdo->prepare("INSERT IGNORE INTO powerup_inventory (user_id) VALUES (?)")->execute([$userId]);
$pdo->prepare("INSERT IGNORE INTO story_progress (user_id) VALUES (?)")->execute([$userId]);
$pdo->prepare("INSERT IGNORE INTO user_preferences (user_id) VALUES (?)")->execute([$userId]);

if ($method == "GET") {
$rewards = $pdo->prepare("SELECT reward_name, earned_at FROM user_rewards WHERE user_id = ? ORDER BY earned_at DESC");
$rewards->execute([$userId]);
$powerups = $pdo->prepare("SELECT hints_left, shuffle_left FROM powerup_inventory WHERE user_id = ?");
$powerups->execute([$userId]);
$story = $pdo->prepare("SELECT chapter FROM story_progress WHERE user_id = ?");
$story->execute([$userId]);
$preferences = $pdo->prepare("SELECT theme, music_enabled FROM user_preferences WHERE user_id = ?");
$preferences->execute([$userId]);


reply(["ok" => true, "rewards" => $rewards->fetchAll(PDO::FETCH_ASSOC), "powerups" => $powerups->fetch(PDO::FETCH_ASSOC), "story" => $story->fetch(PDO::FETCH_ASSOC), "preferences" => $preferences->fetch(PDO::FETCH_ASSOC)]);
}

if ($method != "POST") reply(["ok" => false, "error" => "Invalid request."], 405);
$data = json_decode(file_get_contents("php://input"), true);
$action = $data["action"] ?? "";

if ($action == "theme") {
$theme = $data["theme"] ?? "day";
if (!in_array($theme, ["auto", "day", "night", "festive"], true)) reply(["ok" => false, "error" => "Invalid theme."], 400);
$stmt = $pdo->prepare("UPDATE user_preferences SET theme = ? WHERE user_id = ?");
$stmt->execute([$theme, $userId]);
reply(["ok" => true, "theme" => $theme]);
}

if ($action == "powerup") {
$type = $data["type"] ?? "";
$column = $type == "hint" ? "hints_left" : ($type == "shuffle" ? "shuffle_left" : "");
if ($column == "") reply(["ok" => false, "error" => "Invalid power-up."], 400);
$stmt = $pdo->prepare("SELECT $column FROM powerup_inventory WHERE user_id = ? FOR UPDATE");
$pdo->beginTransaction();
$stmt->execute([$userId]);
$inventory = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$inventory || (int)$inventory[$column] < 1) {
$pdo->rollBack();
reply(["ok" => false, "error" => "You are out of this power-up."], 409);
}
$update = $pdo->prepare("UPDATE powerup_inventory SET $column = $column - 1 WHERE user_id = ? AND $column > 0");
$update->execute([$userId]);
$pdo->commit();
reply(["ok" => true, "remaining" => (int)$inventory[$column] - 1]);
}
if ($action == "story_complete") {
$runId = trim($data["run_id"] ?? "");

if ($runId == "" || strlen($runId) > 100) {
reply(["ok" => false, "error" => "Invalid story completion."], 400);
}

if (isset($_SESSION["story_runs"][$runId])) {
$stmt = $pdo->prepare(
"SELECT chapter FROM story_progress WHERE user_id = ?"
);
$stmt->execute([$userId]);

reply([
"ok" => true,
"chapter" => (int)$stmt->fetchColumn(),
"advanced" => false
]);
}

$pdo->beginTransaction();

$stmt = $pdo->prepare(
"SELECT chapter FROM story_progress WHERE user_id = ? FOR UPDATE"
);
$stmt->execute([$userId]);

$chapter = (int)$stmt->fetchColumn();
$newChapter = min(5, $chapter + 1);

if ($newChapter != $chapter) {
$update = $pdo->prepare(
"UPDATE story_progress SET chapter = ? WHERE user_id = ?"
);
$update->execute([$newChapter, $userId]);
}

$pdo->commit();

$_SESSION["story_runs"][$runId] = true;

reply([
"ok" => true,
"chapter" => $newChapter,
"advanced" => $newChapter != $chapter
]);
}
reply(["ok" => false, "error" => "Unknown action."], 400);
} catch (PDOException $e) {
if ($pdo->inTransaction()) $pdo->rollBack();
error_log($e->getMessage());
reply(["ok" => false, "error" => "Could not update your game information."], 500);
}
?>