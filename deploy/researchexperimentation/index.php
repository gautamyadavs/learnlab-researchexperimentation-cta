<?php

declare(strict_types=1);

$basePath = '/researchexperimentation';
$upstreamBase = 'https://learnlab-studies-staging.vercel.app/researchexperimentation';
$requestUri = $_SERVER['REQUEST_URI'] ?? $basePath;
$parsedUri = parse_url($requestUri);
$requestPath = is_array($parsedUri) && isset($parsedUri['path'])
    ? (string) $parsedUri['path']
    : $basePath;

if ($requestPath === $basePath || $requestPath === $basePath . '/') {
    $upstreamUrl = $upstreamBase;
} elseif (str_starts_with($requestPath, $basePath . '/')) {
    $upstreamUrl = $upstreamBase . substr($requestPath, strlen($basePath));
} else {
    $upstreamUrl = $upstreamBase;
}

if (is_array($parsedUri) && isset($parsedUri['query'])) {
    $upstreamUrl .= '?' . (string) $parsedUri['query'];
}

header('Cache-Control: no-store');
header('Content-Type: text/html; charset=UTF-8');
header('Content-Security-Policy: default-src \'none\'; frame-src https://learnlab-studies-staging.vercel.app; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'; frame-ancestors \'self\'');
header('Permissions-Policy: camera=(), geolocation=(), microphone=()');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');

$iframeUrl = htmlspecialchars($upstreamUrl, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>LearnLab Studies</title>
  <style>
    html,
    body {
      height: 100%;
      margin: 0;
      overflow: hidden;
      background: #f8fafc;
    }

    iframe {
      display: block;
      width: 100%;
      height: 100%;
      height: 100dvh;
      border: 0;
      background: #fff;
    }
  </style>
</head>
<body>
  <iframe
    src="<?= $iframeUrl ?>"
    title="LearnLab Studies"
    loading="eager"
    referrerpolicy="no-referrer"
  ></iframe>
</body>
</html>
