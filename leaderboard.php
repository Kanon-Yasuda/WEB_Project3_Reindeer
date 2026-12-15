<?php
require_once "api/db_connect.php";

$sql = 
"SELECT users.username, scores.moves, scores.time_seconds
FROM scores
JOIN users ON scores.user_id = users.id
ORDER BY scores.moves ASC, scores.time_seconds ASC
LIMIT 10";

$stmt = $pdo->query($sql);
$scores = $stmt->fetchAll(PDO::FETCH_ASSOC);
?>

<!DOCTYPE html>
<head>
<title>leaderboard</title>
<link rel="stylesheet" href="styles.css">
</head>
<body>

<header>
<h1>Reindeer Games</h1>
<nav>
<a href="index.html">Home</a>
<a href="login.html">Login</a>
<a href="register.html">Sign Up</a>
<a href="game.html">Play Game</a>
<a href="leaderboard.html">Leaderboard</a>
</nav>
</header>

<main>
<h2>Top Players</h2>

<table>
<tr>
<th>Rank</th>
<th>Player</th>
<th>Moves</th>
<th>Time</th>
</tr>

<?php $rank = 1; ?>
<?php foreach ($scores as $score): ?>
<tr>
<td><?php echo $rank++; ?></td>
<td><?php echo htmlspecialchars($score["username"]); ?></td>
<td><?php echo $score["moves"]; ?></td>
<td><?php echo gmdate("i:s", $score["time_seconds"]); ?></td>
</tr>
<?php endforeach; ?>

</table>

<?php if (count($scores) == 0): ?>
<p>No scores yet. Play a game to get on the leaderboard!</p>
<?php endif; ?>
</main>

</body>
</html>