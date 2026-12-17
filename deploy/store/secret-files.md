# Store secret files

Keep the state directory root-owned and mode 0700. Install the files below with mode 0600.

| Path under state | Owner after deploy | Contents |
|---|---|---|
| directory/config/secrets/oauth-client-id | 10001 | OAuth app client ID |
| directory/config/secrets/oauth-client-secret | 10001 | OAuth app client secret |
| directory/config/secrets/online.pem | 10001 | Directory online signing private key |
| directory/config/secrets/staging-auth | root | USER BCRYPT_HASH, private staging only |
| monitor.netrc | root | machine SITE_HOST login USER password PASSWORD, private staging only |
| rclone.conf | root | Dedicated backup remote configuration |

Keep the production root private key and the age recovery identity off the VPS. See the [operator runbook](../../docs/store-operations.md) for the public key files.
