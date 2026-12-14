<?php

$host = "localhost";
$dbname = "cnguyen134";
$username = "cnguyen134";
$password = "cnguyen134";

try {
$pdo = new PDO(
"mysql:host=$host;dbname=$dbname;charset=utf8mb4",
$username,
$password
);

$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

} catch (PDOException $e) {
die("Database connection failed.");
}

?>