<?php

session_start();
require_once "db_connect.php";

if ($_SERVER["REQUEST_METHOD"] != "POST") {
header("Location: ../index.html");
exit();
}

$action = $_POST["action"] ?? "";

if ($action == "register") {

$username = trim($_POST["username"] ?? "");
$email = trim($_POST["email"] ?? "");
$password = $_POST["password"] ?? "";
$confirm_password = $_POST["confirm_password"] ?? "";

if ($username == "" || $email == "" || $password == "") {
header("Location: ../register.html?error=missing");
exit();
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
header("Location: ../register.html?error=email");
exit();
}

if (strlen($password) < 8) {
header("Location: ../register.html?error=password");
exit();
}

if ($password != $confirm_password) {
header("Location: ../register.html?error=match");
exit();
}

$check = $pdo->prepare(
"SELECT id FROM users WHERE email = ? OR username = ?"
);
$check->execute([$email, $username]);

if ($check->fetch()) {
header("Location: ../register.html?error=exists");
exit();
}

$password_hash = password_hash($password, PASSWORD_DEFAULT);

$stmt = $pdo->prepare(
"INSERT INTO users (username, email, password_hash)
VALUES (?, ?, ?)"
);

$stmt->execute([$username, $email, $password_hash]);

session_regenerate_id(true);
$_SESSION["user_id"] = $pdo->lastInsertId();
$_SESSION["username"] = $username;

header("Location: ../game.html");
exit();

} elseif ($action == "login") {

$email = trim($_POST["email"] ?? "");
$password = $_POST["password"] ?? "";

$stmt = $pdo->prepare(
"SELECT id, username, password_hash
FROM users
WHERE email = ?"
);

$stmt->execute([$email]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

if ($user && password_verify($password, $user["password_hash"])) {

session_regenerate_id(true);
$_SESSION["user_id"] = $user["id"];
$_SESSION["username"] = $user["username"];

header("Location: ../game.html");
exit();
}

header("Location: ../login.html?error=login");
exit();

} else {
header("Location: ../index.html");
exit();
}

?>