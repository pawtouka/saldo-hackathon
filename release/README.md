# Publish a new Saldo snapshot

The public repository is independent. Publish only deliberately approved `origin/v2` snapshots. Never merge upstream history into `main`, mirror the private repo, force-push, or automate publication.

1. Work in a clean clone of the **public** repository on `main`, up to date with public `origin/main`. Set `PRIVATE_URL` to the authorized team repository URL (do not put tokens in the URL or in tracked files). Fetch **only** `v2` into a separate temporary cache:

   ```bash
   scratch=$(mktemp -d)
   git init --bare "$scratch/source.git"
   git -C "$scratch/source.git" fetch --no-tags --depth=1 "$PRIVATE_URL" \
     refs/heads/v2:refs/remotes/origin/v2
   git -C "$scratch/source.git" rev-parse refs/remotes/origin/v2
   # Set APPROVED_SHA to the full revision approved by the release owner.
   ```

2. Review all new or changed files locally before external processing. `reviewed.sha256` is a path-and-content allowlist, not a secret scanner. If the export rejects a file, inspect it before updating its SHA-256 or removing it from the allowlist. Add new paths only after an explicit review. For a single reviewed path, run `git -C "$scratch/source.git" cat-file blob "$APPROVED_SHA:$path" | sha256sum`; store the digest followed by two spaces and the relative path. Revisit the transforms in `export.py` if upstream defaults or the data-loading code change. Never export private docs, bank datasets (including synthetic data without publication permission), credentials, caches or deployment materials.

   ```bash
   python3 release/export.py "$scratch/source.git" "$APPROVED_SHA" "$scratch/export"
   ```

3. Review the export, then copy `"$scratch/export/."` over the public checkout. Review removals explicitly: a source path removed from the allowlist must also be removed from the public tree before staging. Keep the public README, configuration template, demo fixtures and smoke tests under public-repo control; do not replace them with upstream copies.
4. Run `npm test`. Review every changed file, then stage explicit paths and inspect both `git diff --cached` and the complete `git ls-files` inventory. Scan the **entire staged snapshot** with a local secret scanner. Review redacted results and separately inspect for confidential datasets, PII and private URLs. Do not commit findings. Never include a real `.env`, private configuration, credentials or locally generated state.

   ```bash
   mkdir "$scratch/index"
   git checkout-index --all --prefix="$scratch/index/"
   gitleaks dir --redact "$scratch/index"
   ```

5. After release approval, commit normally, push `main` to the **public** remote, and verify that the public URL and `main` show the expected commit, README and application source. Keep the same URL for submissions.
