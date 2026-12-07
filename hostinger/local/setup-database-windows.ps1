$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$EnvFile = Join-Path $Root ".env"
if (!(Test-Path $EnvFile)) { throw "انسخ .env.example إلى .env وغيّر كلمات المرور أولًا" }
docker compose --env-file $EnvFile -f (Join-Path $Root "docker-compose.yml") up -d --wait
$Container = docker compose --env-file $EnvFile -f (Join-Path $Root "docker-compose.yml") ps -q db
if (!$Container) { throw "حاوية MariaDB لم تبدأ" }
docker cp (Join-Path $Root "schema.sql") "${Container}:/tmp/suntree-schema.sql"
docker compose --env-file $EnvFile -f (Join-Path $Root "docker-compose.yml") exec -T db sh -c 'mariadb -u root -p"$MARIADB_ROOT_PASSWORD" "$MARIADB_DATABASE" -e "source /tmp/suntree-schema.sql"'
if ($LASTEXITCODE -ne 0) { throw "تعذر إنشاء قاعدة البيانات" }
Write-Host "قاعدة البيانات المحلية جاهزة. لا تشغّل الإعداد مرة أخرى فوق قاعدة فيها بيانات."
