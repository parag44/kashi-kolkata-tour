# Private trip plan

The page is encrypted (AES-GCM, key from the password via PBKDF2). Open the site and enter the password.

To update: edit `plan.html` (kept locally, never committed), then run:

```bash
PASSWORD=... node build.mjs
```

and commit the new `index.html`.
