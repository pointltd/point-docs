<?php
// Checks that a webhook message came from Partha. No package is needed.
//
// Pass the raw body, exactly as it arrived, before any JSON parsing:
//
//   $body = file_get_contents('php://input');
//   if (!verify($body, getallheaders(), [getenv('WEBHOOK_SECRET')])) {
//       http_response_code(400);
//       exit;
//   }
//   http_response_code(204); // answer first, do the work later

const TOLERANCE_SECONDS = 300;

function verify($rawBody, $headers, $secrets, $now = null): bool
{
    if (!is_string($rawBody) || !is_array($headers) || !is_array($secrets)) {
        return false;
    }
    $header = array_change_key_case($headers, CASE_LOWER);
    $id = $header['webhook-id'] ?? null;
    $timestamp = $header['webhook-timestamp'] ?? null;
    $signatures = $header['webhook-signature'] ?? null;
    if (!is_string($id) || !is_string($timestamp) || !is_string($signatures)) {
        return false;
    }

    // An old message that somebody sends again is refused.
    if (preg_match('/^\d{1,12}$/D', $timestamp) !== 1 || abs(($now ?? time()) - (int) $timestamp) > TOLERANCE_SECONDS) {
        return false;
    }

    foreach ($secrets as $secret) {
        if (!is_string($secret) || !str_starts_with($secret, 'whsec_')) {
            continue;
        }
        $key = base64_decode(substr($secret, strlen('whsec_')), true);
        if ($key === false || strlen($key) < 24) {
            continue;
        }
        $digest = hash_hmac('sha256', "$id.$timestamp.$rawBody", $key, true);
        $expected = 'v1,' . base64_encode($digest);
        // While you replace a secret, the header holds two signatures separated by a space.
        foreach (explode(' ', $signatures) as $signature) {
            if (hash_equals($expected, $signature)) {
                return true;
            }
        }
    }
    return false;
}
