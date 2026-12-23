# Checks that a webhook message came from Partha. No package is needed.
#
# Pass the raw body, exactly as it arrived, before any JSON parsing. In Flask:
#
#   @app.post("/partha")
#   def partha():
#       if not verify(request.get_data(), request.headers, [os.environ["WEBHOOK_SECRET"]]):
#           return "", 400
#       return "", 204  # answer first, do the work later
import base64
import hashlib
import hmac
import re
import time

TOLERANCE_SECONDS = 300


def verify(raw_body, headers, secrets, now=None):
    if not isinstance(raw_body, bytes):
        return False
    header = {name.lower(): value for name, value in (headers or {}).items()}
    message_id = header.get("webhook-id")
    timestamp = header.get("webhook-timestamp")
    signatures = header.get("webhook-signature")
    if not all(isinstance(value, str) for value in (message_id, timestamp, signatures)):
        return False

    # An old message that somebody sends again is refused.
    if not re.fullmatch(r"[0-9]{1,12}", timestamp):
        return False
    if abs((time.time() if now is None else now) - int(timestamp)) > TOLERANCE_SECONDS:
        return False

    for secret in secrets or []:
        if not isinstance(secret, str) or not secret.startswith("whsec_"):
            continue
        try:
            key = base64.b64decode(secret[len("whsec_"):], validate=True)
        except ValueError:
            continue
        if len(key) < 24:
            continue
        signed = f"{message_id}.{timestamp}.".encode() + raw_body
        digest = hmac.new(key, signed, hashlib.sha256).digest()
        expected = b"v1," + base64.b64encode(digest)
        # While you replace a secret, the header holds two signatures separated by a space.
        for signature in signatures.split(" "):
            if hmac.compare_digest(expected, signature.encode()):
                return True
    return False
