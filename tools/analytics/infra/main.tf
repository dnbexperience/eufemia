locals {
  function_name = "eufemia-${var.environment}-analytics"
  database_name = "eufemia_${var.environment}_analytics"
  table_name    = "portal_views"

  tags = {
    CostAllocation = var.cost_allocation
    Environment    = var.environment
  }
}

data "aws_caller_identity" "current" {}

# ---------------------------------------------------------------------------
# Storage
# ---------------------------------------------------------------------------

# Single bucket holds the stored portal-view records (portal-views/) and the
# Athena query output (athena-results/). Account id keeps the name globally
# unique.
resource "aws_s3_bucket" "data" {
  bucket = "${local.function_name}-${data.aws_caller_identity.current.account_id}"
  tags   = local.tags
}

resource "aws_s3_bucket_versioning" "data" {
  bucket = aws_s3_bucket.data.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "data" {
  bucket = aws_s3_bucket.data.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "data" {
  bucket = aws_s3_bucket.data.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

data "aws_iam_policy_document" "require_tls" {
  for_each = {
    data      = aws_s3_bucket.data.arn
    dashboard = aws_s3_bucket.dashboard.arn
  }

  statement {
    sid       = "DenyInsecureTransport"
    effect    = "Deny"
    actions   = ["s3:*"]
    resources = [each.value, "${each.value}/*"]

    principals {
      type        = "*"
      identifiers = ["*"]
    }

    condition {
      test     = "Bool"
      variable = "aws:SecureTransport"
      values   = ["false"]
    }
  }
}

resource "aws_s3_bucket_policy" "data" {
  bucket = aws_s3_bucket.data.id
  policy = data.aws_iam_policy_document.require_tls["data"].json

  depends_on = [aws_s3_bucket_public_access_block.data]
}

# Athena scratch output is transient; expire it so it does not accumulate cost.
resource "aws_s3_bucket_lifecycle_configuration" "data" {
  bucket = aws_s3_bucket.data.id

  rule {
    id     = "expire-athena-results"
    status = "Enabled"

    filter {
      prefix = "athena-results/"
    }

    expiration {
      days = 7
    }
  }

  # Anonymous portal page-view records. 13-month retention (395 days) matches the
  # MCP- and component-usage raw data and covers year-over-year reporting. The
  # trailing slash matches only portal-views/ (there is a portal-views-daily/
  # durable rollup that must NOT be expired). Write-once keys (one object per
  # beacon batch), so this only expires current versions; the regenerated
  # dashboard snapshot lives under snapshots/ and is unaffected.
  rule {
    id     = "expire-portal-views-raw"
    status = "Enabled"

    filter {
      prefix = "portal-views/"
    }

    expiration {
      days = 395
    }
  }

  # Raw MCP usage events. The trailing slash is load-bearing: it matches only
  # mcp-usage/ and NOT mcp-usage-daily/, so the durable daily rollup is never
  # expired by this rule. These keys are unique (never overwritten), so they
  # produce no noncurrent versions — the noncurrent cleanup is handled bucket-
  # wide below.
  rule {
    id     = "expire-mcp-usage-raw"
    status = "Enabled"

    filter {
      prefix = "mcp-usage/"
    }

    expiration {
      days = 395
    }
  }

  # Raw component-usage events emitted by the Nucleus bundler plugin. The
  # trailing slash is load-bearing: it matches only component-usage/ and NOT
  # component-usage-daily/, so the durable daily rollup is never expired by this
  # rule. Write-once keys, so this only expires current versions.
  rule {
    id     = "expire-component-usage-raw"
    status = "Enabled"

    filter {
      prefix = "component-usage/"
    }

    expiration {
      days = 395
    }
  }

  # Bucket-wide noncurrent-version cleanup. Only the overwritten fixed-key
  # objects (snapshots/dashboard.json, refreshed hourly, and the
  # <type>-daily/<dt>/agg.json rollups, recomputed each run) accumulate old
  # versions under bucket versioning; the write-once prefixes (mcp-usage/,
  # component-usage/, portal-views/) never create noncurrent versions, so this is
  # a no-op there. Scoping it to the whole bucket means new overwritten prefixes
  # are covered automatically.
  rule {
    id     = "expire-noncurrent-versions"
    status = "Enabled"

    filter {}

    noncurrent_version_expiration {
      noncurrent_days = 7
    }
  }
}

# ---------------------------------------------------------------------------
# Glue Data Catalog
# ---------------------------------------------------------------------------

resource "aws_glue_catalog_database" "analytics" {
  name = local.database_name
}

resource "aws_glue_catalog_table" "portal_views" {
  name          = local.table_name
  database_name = aws_glue_catalog_database.analytics.name
  table_type    = "EXTERNAL_TABLE"

  parameters = {
    classification     = "json"
    has_encrypted_data = "true"

    # Partition projection avoids running MSCK / ADD PARTITION as new days
    # arrive. Athena derives the partitions from the dt range at query time and
    # lists every day a query's dt filter doesn't exclude, so start the range at
    # the table's earliest dt= folder.
    "projection.enabled"          = "true"
    "projection.dt.type"          = "date"
    "projection.dt.range"         = "2026-09-16,NOW"
    "projection.dt.format"        = "yyyy-MM-dd"
    "projection.dt.interval"      = "1"
    "projection.dt.interval.unit" = "DAYS"
    "storage.location.template"   = "s3://${aws_s3_bucket.data.id}/portal-views/dt=$${dt}/"
  }

  partition_keys {
    name = "dt"
    type = "string"
  }

  storage_descriptor {
    location      = "s3://${aws_s3_bucket.data.id}/portal-views/"
    input_format  = "org.apache.hadoop.mapred.TextInputFormat"
    output_format = "org.apache.hadoop.hive.ql.io.HiveIgnoreKeyTextOutputFormat"

    ser_de_info {
      serialization_library = "org.openx.data.jsonserde.JsonSerDe"

      parameters = {
        "case.insensitive" = "true"
      }
    }

    columns {
      name = "path"
      type = "string"
    }

    columns {
      name = "env"
      type = "string"
    }

    columns {
      name = "timestamp"
      type = "string"
    }

    columns {
      name = "status"
      type = "string"
    }

    columns {
      name = "locale"
      type = "string"
    }

    columns {
      name = "theme"
      type = "string"
    }

    columns {
      name = "color_scheme"
      type = "string"
    }

    columns {
      name = "referrer"
      type = "string"
    }

    columns {
      name = "via_search"
      type = "string"
    }

    columns {
      name = "created_at"
      type = "string"
    }
  }
}

# Durable daily portal page-view rollup. The snapshot generator recomputes the
# recent tail from portal_views each run and writes one object per day here. This
# prefix has NO lifecycle expiry, so aggregates outlive the raw rows (expired at
# 13 months) and keep long-range (year-over-year) history available. The grain
# keeps the anonymous view dimensions (status/locale/theme/color_scheme/referrer/
# via_search) so their history survives the raw expiry and stays queryable via
# Athena.
resource "aws_glue_catalog_table" "portal_views_daily" {
  name          = "portal_views_daily"
  database_name = aws_glue_catalog_database.analytics.name
  table_type    = "EXTERNAL_TABLE"

  parameters = {
    classification     = "json"
    has_encrypted_data = "true"

    "projection.enabled"          = "true"
    "projection.dt.type"          = "date"
    "projection.dt.range"         = "2026-09-16,NOW"
    "projection.dt.format"        = "yyyy-MM-dd"
    "projection.dt.interval"      = "1"
    "projection.dt.interval.unit" = "DAYS"
    "storage.location.template"   = "s3://${aws_s3_bucket.data.id}/portal-views-daily/dt=$${dt}/"
  }

  partition_keys {
    name = "dt"
    type = "string"
  }

  storage_descriptor {
    location      = "s3://${aws_s3_bucket.data.id}/portal-views-daily/"
    input_format  = "org.apache.hadoop.mapred.TextInputFormat"
    output_format = "org.apache.hadoop.hive.ql.io.HiveIgnoreKeyTextOutputFormat"

    ser_de_info {
      serialization_library = "org.openx.data.jsonserde.JsonSerDe"

      parameters = {
        "case.insensitive" = "true"
      }
    }

    columns {
      name = "path"
      type = "string"
    }

    columns {
      name = "env"
      type = "string"
    }

    columns {
      name = "status"
      type = "string"
    }

    columns {
      name = "locale"
      type = "string"
    }

    columns {
      name = "theme"
      type = "string"
    }

    columns {
      name = "color_scheme"
      type = "string"
    }

    columns {
      name = "referrer"
      type = "string"
    }

    columns {
      name = "via_search"
      type = "string"
    }

    columns {
      name = "count"
      type = "bigint"
    }
  }
}

# Raw MCP usage events (one row per validated tool call), written directly to S3
# by the MCP Lambda. Anonymous: tool + optional allow-listed component/path, plus
# a component-miss flag and the real component a missed name matches.
resource "aws_glue_catalog_table" "mcp_usage" {
  name          = "mcp_usage"
  database_name = aws_glue_catalog_database.analytics.name
  table_type    = "EXTERNAL_TABLE"

  parameters = {
    classification     = "json"
    has_encrypted_data = "true"

    "projection.enabled"          = "true"
    "projection.dt.type"          = "date"
    "projection.dt.range"         = "2026-09-16,NOW"
    "projection.dt.format"        = "yyyy-MM-dd"
    "projection.dt.interval"      = "1"
    "projection.dt.interval.unit" = "DAYS"
    "storage.location.template"   = "s3://${aws_s3_bucket.data.id}/mcp-usage/dt=$${dt}/"
  }

  partition_keys {
    name = "dt"
    type = "string"
  }

  storage_descriptor {
    location      = "s3://${aws_s3_bucket.data.id}/mcp-usage/"
    input_format  = "org.apache.hadoop.mapred.TextInputFormat"
    output_format = "org.apache.hadoop.hive.ql.io.HiveIgnoreKeyTextOutputFormat"

    ser_de_info {
      serialization_library = "org.openx.data.jsonserde.JsonSerDe"

      parameters = {
        "case.insensitive" = "true"
      }
    }

    columns {
      name = "tool"
      type = "string"
    }

    columns {
      name = "component"
      type = "string"
    }

    columns {
      name = "component_missed"
      type = "boolean"
    }

    columns {
      name = "skill"
      type = "string"
    }

    columns {
      name = "path"
      type = "string"
    }

    columns {
      name = "env"
      type = "string"
    }

    columns {
      name = "transport"
      type = "string"
    }

    columns {
      name = "eufemia_version"
      type = "string"
    }

    columns {
      name = "timestamp"
      type = "string"
    }

    columns {
      name = "created_at"
      type = "string"
    }
  }
}

# Durable daily MCP usage rollup. The snapshot generator recomputes the recent
# tail from mcp_usage each run and writes one object per day here. This prefix
# has NO lifecycle expiry, so aggregates outlive the raw rows and keep long-range
# (year-over-year) comparison available.
# Range starts at the earliest dt= folder: the hourly query has no dt filter, so Athena lists every day in it.
resource "aws_glue_catalog_table" "mcp_usage_daily" {
  name          = "mcp_usage_daily"
  database_name = aws_glue_catalog_database.analytics.name
  table_type    = "EXTERNAL_TABLE"

  parameters = {
    classification     = "json"
    has_encrypted_data = "true"

    "projection.enabled"          = "true"
    "projection.dt.type"          = "date"
    "projection.dt.range"         = "2026-09-16,NOW"
    "projection.dt.format"        = "yyyy-MM-dd"
    "projection.dt.interval"      = "1"
    "projection.dt.interval.unit" = "DAYS"
    "storage.location.template"   = "s3://${aws_s3_bucket.data.id}/mcp-usage-daily/dt=$${dt}/"
  }

  partition_keys {
    name = "dt"
    type = "string"
  }

  storage_descriptor {
    location      = "s3://${aws_s3_bucket.data.id}/mcp-usage-daily/"
    input_format  = "org.apache.hadoop.mapred.TextInputFormat"
    output_format = "org.apache.hadoop.hive.ql.io.HiveIgnoreKeyTextOutputFormat"

    ser_de_info {
      serialization_library = "org.openx.data.jsonserde.JsonSerDe"

      parameters = {
        "case.insensitive" = "true"
      }
    }

    columns {
      name = "transport"
      type = "string"
    }

    columns {
      name = "tool"
      type = "string"
    }

    columns {
      name = "component"
      type = "string"
    }

    columns {
      name = "path"
      type = "string"
    }

    columns {
      name = "component_missed"
      type = "boolean"
    }

    columns {
      name = "skill"
      type = "string"
    }

    columns {
      name = "count"
      type = "bigint"
    }
  }
}

# Raw component-usage events (one row per bundled Eufemia component per app
# build), written directly to S3 by the Nucleus bundler plugin via a CI/OIDC
# role. Anonymous: consuming app name, component, resolved version, env only.
resource "aws_glue_catalog_table" "component_usage" {
  name          = "component_usage"
  database_name = aws_glue_catalog_database.analytics.name
  table_type    = "EXTERNAL_TABLE"

  parameters = {
    classification     = "json"
    has_encrypted_data = "true"

    "projection.enabled"          = "true"
    "projection.dt.type"          = "date"
    "projection.dt.range"         = "2024-01-01,NOW"
    "projection.dt.format"        = "yyyy-MM-dd"
    "projection.dt.interval"      = "1"
    "projection.dt.interval.unit" = "DAYS"
    "storage.location.template"   = "s3://${aws_s3_bucket.data.id}/component-usage/dt=$${dt}/"
  }

  partition_keys {
    name = "dt"
    type = "string"
  }

  storage_descriptor {
    location      = "s3://${aws_s3_bucket.data.id}/component-usage/"
    input_format  = "org.apache.hadoop.mapred.TextInputFormat"
    output_format = "org.apache.hadoop.hive.ql.io.HiveIgnoreKeyTextOutputFormat"

    ser_de_info {
      serialization_library = "org.openx.data.jsonserde.JsonSerDe"

      parameters = {
        "case.insensitive" = "true"
      }
    }

    columns {
      name = "app"
      type = "string"
    }

    columns {
      name = "component"
      type = "string"
    }

    columns {
      name = "version"
      type = "string"
    }

    columns {
      name = "env"
      type = "string"
    }

    columns {
      name = "timestamp"
      type = "string"
    }

    columns {
      name = "created_at"
      type = "string"
    }
  }
}

# Durable daily component-usage rollup. The snapshot generator recomputes the
# recent tail from component_usage each run and writes one object per day here.
# This prefix has NO lifecycle expiry, so aggregates outlive the raw rows and
# keep long-range (year-over-year) adoption history available.
resource "aws_glue_catalog_table" "component_usage_daily" {
  name          = "component_usage_daily"
  database_name = aws_glue_catalog_database.analytics.name
  table_type    = "EXTERNAL_TABLE"

  parameters = {
    classification     = "json"
    has_encrypted_data = "true"

    "projection.enabled"          = "true"
    "projection.dt.type"          = "date"
    "projection.dt.range"         = "2024-01-01,NOW"
    "projection.dt.format"        = "yyyy-MM-dd"
    "projection.dt.interval"      = "1"
    "projection.dt.interval.unit" = "DAYS"
    "storage.location.template"   = "s3://${aws_s3_bucket.data.id}/component-usage-daily/dt=$${dt}/"
  }

  partition_keys {
    name = "dt"
    type = "string"
  }

  storage_descriptor {
    location      = "s3://${aws_s3_bucket.data.id}/component-usage-daily/"
    input_format  = "org.apache.hadoop.mapred.TextInputFormat"
    output_format = "org.apache.hadoop.hive.ql.io.HiveIgnoreKeyTextOutputFormat"

    ser_de_info {
      serialization_library = "org.openx.data.jsonserde.JsonSerDe"

      parameters = {
        "case.insensitive" = "true"
      }
    }

    columns {
      name = "app"
      type = "string"
    }

    columns {
      name = "component"
      type = "string"
    }

    columns {
      name = "version"
      type = "string"
    }

    columns {
      name = "count"
      type = "bigint"
    }
  }
}

# Anonymous CLI skill installs. No expiry and no rollup: a few rows a day, each as coarse as a rollup row.
# Range starts just before the first row: the hourly query has no dt filter, so Athena lists every day in it.
resource "aws_glue_catalog_table" "skill_installs" {
  name          = "skill_installs"
  database_name = aws_glue_catalog_database.analytics.name
  table_type    = "EXTERNAL_TABLE"

  parameters = {
    classification     = "json"
    has_encrypted_data = "true"

    "projection.enabled"          = "true"
    "projection.dt.type"          = "date"
    "projection.dt.range"         = "2026-11-01,NOW"
    "projection.dt.format"        = "yyyy-MM-dd"
    "projection.dt.interval"      = "1"
    "projection.dt.interval.unit" = "DAYS"
    "storage.location.template"   = "s3://${aws_s3_bucket.data.id}/skill-installs/dt=$${dt}/"
  }

  partition_keys {
    name = "dt"
    type = "string"
  }

  storage_descriptor {
    location      = "s3://${aws_s3_bucket.data.id}/skill-installs/"
    input_format  = "org.apache.hadoop.mapred.TextInputFormat"
    output_format = "org.apache.hadoop.hive.ql.io.HiveIgnoreKeyTextOutputFormat"

    ser_de_info {
      serialization_library = "org.openx.data.jsonserde.JsonSerDe"

      parameters = {
        "case.insensitive" = "true"
      }
    }

    columns {
      name = "action"
      type = "string"
    }

    columns {
      name = "target"
      type = "string"
    }

    columns {
      name = "env"
      type = "string"
    }

    columns {
      name = "eufemia_version"
      type = "string"
    }

    columns {
      name = "timestamp"
      type = "string"
    }

    columns {
      name = "created_at"
      type = "string"
    }
  }
}

# ---------------------------------------------------------------------------
# Athena
# ---------------------------------------------------------------------------
resource "aws_athena_workgroup" "analytics" {
  name = local.function_name
  tags = local.tags

  configuration {
    enforce_workgroup_configuration    = true
    publish_cloudwatch_metrics_enabled = true
    # Stops a runaway query. Raise it before a scheduled query or a backfill gets close.
    bytes_scanned_cutoff_per_query = 1024 * 1024 * 1024

    result_configuration {
      output_location = "s3://${aws_s3_bucket.data.id}/athena-results/"

      encryption_configuration {
        encryption_option = "SSE_S3"
      }
    }
  }
}

# ---------------------------------------------------------------------------
# Lambda
# ---------------------------------------------------------------------------

# The OIDC deploy role may create these roles only under these names and with
# this boundary, and attach only each role's own policy from the OIDC federation
# repo. That policy also grants writes to the role's own log group.
locals {
  lambda_permissions_boundary = "arn:aws:iam::${data.aws_caller_identity.current.account_id}:policy/tlz/oidc-tooling-github-permissionboundarypolicy"
}

data "aws_iam_policy_document" "lambda_assume" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "analytics" {
  name                 = "${local.function_name}-lambda"
  assume_role_policy   = data.aws_iam_policy_document.lambda_assume.json
  permissions_boundary = local.lambda_permissions_boundary
  tags                 = local.tags

  lifecycle {
    # A rename would delete a role the deploy role cannot recreate.
    prevent_destroy = true
  }
}

resource "aws_iam_role_policy_attachment" "analytics_collect" {
  role       = aws_iam_role.analytics.name
  policy_arn = "arn:aws:iam::${data.aws_caller_identity.current.account_id}:policy/tooling/${local.function_name}-collect"
}

resource "aws_iam_role" "snapshot" {
  name                 = "${local.function_name}-snapshot-lambda"
  assume_role_policy   = data.aws_iam_policy_document.lambda_assume.json
  permissions_boundary = local.lambda_permissions_boundary
  tags                 = local.tags

  lifecycle {
    # A rename would delete a role the deploy role cannot recreate.
    prevent_destroy = true
  }
}

resource "aws_iam_role_policy_attachment" "snapshot_build" {
  role       = aws_iam_role.snapshot.name
  policy_arn = "arn:aws:iam::${data.aws_caller_identity.current.account_id}:policy/tooling/${local.function_name}-snapshot-build"
}

resource "aws_iam_role" "dashboard" {
  name                 = "eufemia-${var.environment}-dashboard-lambda"
  assume_role_policy   = data.aws_iam_policy_document.lambda_assume.json
  permissions_boundary = local.lambda_permissions_boundary
  tags                 = local.tags

  lifecycle {
    # A rename would delete a role the deploy role cannot recreate.
    prevent_destroy = true
  }
}

resource "aws_iam_role_policy_attachment" "dashboard_snapshot_read" {
  role       = aws_iam_role.dashboard.name
  policy_arn = "arn:aws:iam::${data.aws_caller_identity.current.account_id}:policy/tooling/eufemia-${var.environment}-dashboard-snapshot-read"
}

resource "aws_cloudwatch_log_group" "lambda" {
  name              = "/aws/lambda/${local.function_name}"
  retention_in_days = 30
  kms_key_id        = aws_kms_key.stack.arn
  tags              = local.tags
}

resource "aws_lambda_function" "analytics" {
  function_name = local.function_name
  role          = aws_iam_role.analytics.arn
  handler       = "index.handler"
  runtime       = "nodejs22.x"
  timeout       = 30
  memory_size   = 256

  filename         = "${path.module}/../dist/lambda.zip"
  source_code_hash = filebase64sha256("${path.module}/../dist/lambda.zip")

  environment {
    variables = {
      NODE_OPTIONS = "--enable-source-maps"
      DATA_BUCKET  = aws_s3_bucket.data.id

      # Shared secret for the X-Edge-Auth origin check (injected by Akamai).
      EDGE_AUTH_SECRET = var.edge_auth_secret
    }
  }

  depends_on = [
    aws_cloudwatch_log_group.lambda,
    aws_iam_role_policy_attachment.analytics_collect,
  ]
  tags = local.tags
}

# ---------------------------------------------------------------------------
# API Gateway (HTTP API)
# ---------------------------------------------------------------------------

resource "aws_apigatewayv2_api" "analytics" {
  name          = local.function_name
  protocol_type = "HTTP"
  # Reached only through the custom domain that Akamai uses as its origin.
  disable_execute_api_endpoint = true
  tags                         = local.tags
}

# Access logs leave out the client IP address and user agent: the request ID,
# route, status and latencies are enough to trace a failed request.
locals {
  api_access_log_format = jsonencode({
    requestId          = "$context.requestId"
    requestTime        = "$context.requestTime"
    routeKey           = "$context.routeKey"
    status             = "$context.status"
    responseLength     = "$context.responseLength"
    responseLatency    = "$context.responseLatency"
    integrationStatus  = "$context.integrationStatus"
    integrationLatency = "$context.integrationLatency"
    errorMessage       = "$context.error.message"
  })
}

resource "aws_cloudwatch_log_group" "analytics_api_access" {
  name              = "/aws/apigateway/${local.function_name}-ingest"
  retention_in_days = 30
  kms_key_id        = aws_kms_key.stack.arn
  tags              = local.tags
}

resource "aws_apigatewayv2_stage" "analytics" {
  api_id      = aws_apigatewayv2_api.analytics.id
  name        = "$default"
  auto_deploy = true
  tags        = local.tags

  default_route_settings {
    throttling_burst_limit = 50
    throttling_rate_limit  = 100
  }

  access_log_settings {
    destination_arn = aws_cloudwatch_log_group.analytics_api_access.arn
    format          = local.api_access_log_format
  }
}

resource "aws_apigatewayv2_integration" "analytics" {
  api_id                 = aws_apigatewayv2_api.analytics.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.analytics.invoke_arn
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_route" "health" {
  api_id    = aws_apigatewayv2_api.analytics.id
  route_key = "GET /healthz"
  target    = "integrations/${aws_apigatewayv2_integration.analytics.id}"
}

resource "aws_apigatewayv2_route" "collect_portal_views" {
  api_id    = aws_apigatewayv2_api.analytics.id
  route_key = "POST /collect-portal-views"
  target    = "integrations/${aws_apigatewayv2_integration.analytics.id}"
}

resource "aws_apigatewayv2_route" "collect_local_mcp_usage" {
  api_id    = aws_apigatewayv2_api.analytics.id
  route_key = "POST /collect-local-mcp-usage"
  target    = "integrations/${aws_apigatewayv2_integration.analytics.id}"
}

resource "aws_apigatewayv2_route" "collect_skill_installs" {
  api_id    = aws_apigatewayv2_api.analytics.id
  route_key = "POST /collect-skill-installs"
  target    = "integrations/${aws_apigatewayv2_integration.analytics.id}"
}

resource "aws_lambda_permission" "apigw" {
  statement_id  = "AllowAPIGateway"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.analytics.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.analytics.execution_arn}/*/*"
}

# ---------------------------------------------------------------------------
# Dashboard API (browser-facing, Entra JWT auth)
# ---------------------------------------------------------------------------

# A separate HTTP API for the dashboard so its browser/JWT trust model stays
# isolated from the origin-gated ingest API. It targets its own read-only
# dashboard_read Lambda.
resource "aws_apigatewayv2_api" "dashboard" {
  name          = "${local.function_name}-dashboard"
  protocol_type = "HTTP"
  tags          = local.tags

  cors_configuration {
    # The dashboard is served from its canonical origin (dashboard_public_url,
    # the custom domain) plus any extra dashboard_origins (e.g. local dev). The
    # raw *.cloudfront.net origin is intentionally not allowed here (see README).
    # distinct/compact dedupe and drop any blank entries.
    allow_origins = distinct(compact(concat(
      var.dashboard_origins,
      [var.dashboard_public_url],
    )))
    allow_methods = ["GET"]
    allow_headers = ["authorization"]
    max_age       = 3600
  }
}

resource "aws_cloudwatch_log_group" "dashboard_api_access" {
  name              = "/aws/apigateway/${local.function_name}-dashboard"
  retention_in_days = 30
  kms_key_id        = aws_kms_key.stack.arn
  tags              = local.tags
}

resource "aws_apigatewayv2_stage" "dashboard" {
  api_id      = aws_apigatewayv2_api.dashboard.id
  name        = "$default"
  auto_deploy = true
  tags        = local.tags

  default_route_settings {
    throttling_burst_limit = 20
    throttling_rate_limit  = 40
  }

  access_log_settings {
    destination_arn = aws_cloudwatch_log_group.dashboard_api_access.arn
    format          = local.api_access_log_format
  }
}

resource "aws_apigatewayv2_integration" "dashboard" {
  api_id                 = aws_apigatewayv2_api.dashboard.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.dashboard_read.invoke_arn
  payload_format_version = "2.0"
}

# Validates Entra (Azure AD) tokens from the DNB tenant; this is the access gate
# for the data. Any account in the tenant can get one (no user assignment).
resource "aws_apigatewayv2_authorizer" "entra" {
  api_id           = aws_apigatewayv2_api.dashboard.id
  authorizer_type  = "JWT"
  identity_sources = ["$request.header.Authorization"]
  name             = "entra"

  jwt_configuration {
    audience = [var.entra_client_id]
    issuer   = "https://login.microsoftonline.com/${var.entra_tenant_id}/v2.0"
  }
}

resource "aws_apigatewayv2_route" "dashboard_data" {
  api_id             = aws_apigatewayv2_api.dashboard.id
  route_key          = "GET /data"
  target             = "integrations/${aws_apigatewayv2_integration.dashboard.id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.entra.id

  # Require the exposed scope so an ID token (same aud/iss, no scp) can't stand
  # in for the access token the browser requests.
  authorization_scopes = ["Dashboard.Read"]
}

resource "aws_lambda_permission" "dashboard_apigw" {
  statement_id  = "AllowDashboardAPIGateway"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.dashboard_read.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.dashboard.execution_arn}/*/*"
}

# Browser-facing dashboard-read Lambda. Reuses the shared build artifact
# (index.dashboardRead) but runs under a read-only role that can only
# s3:GetObject the snapshot object -- no write, no Athena -- so the
# internet-facing surface is isolated from the ingest/query trust model.
resource "aws_cloudwatch_log_group" "dashboard_read" {
  name              = "/aws/lambda/eufemia-${var.environment}-dashboard"
  retention_in_days = 30
  kms_key_id        = aws_kms_key.stack.arn
  tags              = local.tags
}

resource "aws_lambda_function" "dashboard_read" {
  function_name = "eufemia-${var.environment}-dashboard"
  role          = aws_iam_role.dashboard.arn
  handler       = "index.dashboardRead"
  runtime       = "nodejs22.x"
  timeout       = 10
  memory_size   = 256

  filename         = "${path.module}/../dist/lambda.zip"
  source_code_hash = filebase64sha256("${path.module}/../dist/lambda.zip")

  environment {
    variables = {
      NODE_OPTIONS = "--enable-source-maps"
      DATA_BUCKET  = aws_s3_bucket.data.id
    }
  }

  depends_on = [
    aws_cloudwatch_log_group.dashboard_read,
    aws_iam_role_policy_attachment.dashboard_snapshot_read,
  ]
  tags = local.tags
}

# ---------------------------------------------------------------------------
# Dashboard snapshot generator (scheduled, off the request path)
# ---------------------------------------------------------------------------

# Regenerates the dashboard snapshot on a schedule so the read Lambda can stay
# read-only. Runs under its own role (Athena + S3 write) and reuses the shared
# build artifact (index.snapshot).
resource "aws_cloudwatch_log_group" "snapshot" {
  name              = "/aws/lambda/eufemia-${var.environment}-analytics-snapshot"
  retention_in_days = 30
  kms_key_id        = aws_kms_key.stack.arn
  tags              = local.tags
}

resource "aws_lambda_function" "snapshot" {
  function_name = "eufemia-${var.environment}-analytics-snapshot"
  role          = aws_iam_role.snapshot.arn
  handler       = "index.snapshot"
  runtime       = "nodejs22.x"
  timeout       = 900
  memory_size   = 256

  filename         = "${path.module}/../dist/lambda.zip"
  source_code_hash = filebase64sha256("${path.module}/../dist/lambda.zip")

  environment {
    variables = {
      NODE_OPTIONS                     = "--enable-source-maps"
      DATA_BUCKET                      = aws_s3_bucket.data.id
      GLUE_DATABASE                    = aws_glue_catalog_database.analytics.name
      GLUE_TABLE                       = aws_glue_catalog_table.portal_views.name
      GLUE_TABLE_PORTAL_VIEWS_DAILY    = aws_glue_catalog_table.portal_views_daily.name
      GLUE_TABLE_MCP_USAGE             = aws_glue_catalog_table.mcp_usage.name
      GLUE_TABLE_MCP_USAGE_DAILY       = aws_glue_catalog_table.mcp_usage_daily.name
      GLUE_TABLE_COMPONENT_USAGE       = aws_glue_catalog_table.component_usage.name
      GLUE_TABLE_COMPONENT_USAGE_DAILY = aws_glue_catalog_table.component_usage_daily.name
      GLUE_TABLE_SKILL_INSTALLS        = aws_glue_catalog_table.skill_installs.name
      ATHENA_WORKGROUP                 = aws_athena_workgroup.analytics.name
      # Set to "true" once a producer writes to component-usage/. Then start
      # component_usage_daily's dt range at its earliest dt= folder (its query has no dt filter).
      COMPONENT_USAGE_ENABLED = "false"
    }
  }

  depends_on = [
    aws_cloudwatch_log_group.snapshot,
    aws_iam_role_policy_attachment.snapshot_build,
  ]
  tags = local.tags
}

resource "aws_cloudwatch_event_rule" "snapshot" {
  name                = "eufemia-${var.environment}-analytics-snapshot"
  description         = "Hourly trigger for the dashboard snapshot generator"
  schedule_expression = "rate(1 hour)"
  tags                = local.tags
}

resource "aws_cloudwatch_event_target" "snapshot" {
  rule      = aws_cloudwatch_event_rule.snapshot.name
  target_id = "snapshot-lambda"
  arn       = aws_lambda_function.snapshot.arn
}

resource "aws_lambda_permission" "snapshot_events" {
  statement_id  = "AllowEventBridgeInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.snapshot.function_name
  principal     = "events.amazonaws.com"
  source_arn    = aws_cloudwatch_event_rule.snapshot.arn
}

# Notification target for the alarms below. Same-account CloudWatch alarms can
# publish to a topic under its default access policy, so no extra topic policy
# is needed. Each comma-separated address in snapshot_alert_emails gets its own
# email subscription, so people confirm and unsubscribe independently. Empty
# skips them in local runs; the deploy workflow refuses a list with no address.
# A different target (e.g. Slack via AWS Chatbot or a formatting Lambda — a raw
# incoming webhook can't complete the SNS subscription handshake) just needs its
# own aws_sns_topic_subscription pointed at this topic — alarm_actions never
# change.
# The MCP usage alarms in tools/mcp-lambda/infra publish here by name.
resource "aws_sns_topic" "snapshot_alerts" {
  name              = "eufemia-${var.environment}-analytics-snapshot-alerts"
  kms_master_key_id = aws_kms_key.stack.arn
  tags              = local.tags
}

# Keyed by hash because Terraform prints for_each keys in the plan.
locals {
  snapshot_alert_emails_by_hash = {
    for address in distinct(compact([for entry in split(",", var.snapshot_alert_emails) : trimspace(entry)])) :
    sha256(address) => address
  }
}

resource "aws_sns_topic_subscription" "snapshot_alerts_email" {
  for_each  = nonsensitive(toset(keys(local.snapshot_alert_emails_by_hash)))
  topic_arn = aws_sns_topic.snapshot_alerts.arn
  protocol  = "email"
  endpoint  = local.snapshot_alert_emails_by_hash[each.key]
}

# Failure signals for the scheduled generator. Without them a failed run, or a
# schedule/target that stops firing, would leave the dashboard serving an
# ever-staler snapshot with no signal. Both notify snapshot_alerts above.
resource "aws_cloudwatch_metric_alarm" "snapshot_errors" {
  alarm_name          = "eufemia-${var.environment}-analytics-snapshot-errors"
  alarm_description   = "Dashboard snapshot generator returned an error"
  namespace           = "AWS/Lambda"
  metric_name         = "Errors"
  dimensions          = { FunctionName = aws_lambda_function.snapshot.function_name }
  statistic           = "Sum"
  period              = 3600
  evaluation_periods  = 1
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.snapshot_alerts.arn]
}

# Missing invocations mean the schedule or target is broken (Errors alone would
# stay at zero in that case). Treating missing data as breaching catches it.
resource "aws_cloudwatch_metric_alarm" "snapshot_not_running" {
  alarm_name          = "eufemia-${var.environment}-analytics-snapshot-not-running"
  alarm_description   = "Dashboard snapshot generator has not run in the last 3 hours"
  namespace           = "AWS/Lambda"
  metric_name         = "Invocations"
  dimensions          = { FunctionName = aws_lambda_function.snapshot.function_name }
  statistic           = "Sum"
  period              = 3600
  evaluation_periods  = 3
  threshold           = 1
  comparison_operator = "LessThanThreshold"
  treat_missing_data  = "breaching"
  alarm_actions       = [aws_sns_topic.snapshot_alerts.arn]
}

# A run can succeed (Invocations >= 1, Errors = 0) while page views stop arriving,
# e.g. the collect path breaks or the rollup refresh keeps failing. The generator
# emits the page views of today and yesterday (UTC) as an EMF metric
# (SnapshotPortalViewCount), so this is caught here, even if the snapshot has MCP
# data. It fires after 24 to 48 hours without page views, plus up to 6 hours of
# evaluation. The Lambda alarms above only see the run, not its content. The
# not-running alarm owns the "stopped firing" case, so missing data here does not
# breach. Notifies snapshot_alerts above. Note that a genuinely idle environment
# (no traffic) can sit at 0 and trip this.
resource "aws_cloudwatch_metric_alarm" "snapshot_empty" {
  alarm_name          = "eufemia-${var.environment}-analytics-snapshot-empty"
  alarm_description   = "Dashboard snapshot generator found no page views today or yesterday (UTC)"
  namespace           = "Eufemia/Analytics"
  metric_name         = "SnapshotPortalViewCount"
  dimensions          = { FunctionName = aws_lambda_function.snapshot.function_name }
  statistic           = "Maximum"
  period              = 3600
  evaluation_periods  = 6
  threshold           = 1
  comparison_operator = "LessThanThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.snapshot_alerts.arn]
}

# The MCP usage section is built best-effort: a failed durable-rollup refresh is
# logged and the existing history is still served, while a failure to build the
# section at all (e.g. the mcp_usage Glue grant missing after a deploy) is caught
# and falls back to empty so portal views still publish. Both are invisible to
# the Lambda Errors/Invocations and SnapshotPortalViewCount alarms, so the
# generator emits a McpUsageBuildFailure EMF metric on either path and this
# alarm surfaces it. Notifies snapshot_alerts above.
resource "aws_cloudwatch_metric_alarm" "snapshot_mcp_build_failed" {
  alarm_name          = "eufemia-${var.environment}-analytics-snapshot-mcp-build-failed"
  alarm_description   = "Dashboard snapshot generator failed to refresh or build the MCP usage section"
  namespace           = "Eufemia/Analytics"
  metric_name         = "McpUsageBuildFailure"
  dimensions          = { FunctionName = aws_lambda_function.snapshot.function_name }
  statistic           = "Sum"
  period              = 3600
  evaluation_periods  = 1
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.snapshot_alerts.arn]
}

# The component-usage section emits a ComponentUsageBuildFailure EMF metric when
# the durable daily rollup cannot be refreshed (a transient tail recompute still
# serves existing history) or the section cannot be built at all (falls back to
# empty). Both are invisible to the Lambda/SnapshotPortalViewCount alarms, so
# this alarm surfaces them. Dormant while COMPONENT_USAGE_ENABLED is off on the
# snapshot Lambda: the metric is not emitted and the alarm stays at
# INSUFFICIENT_DATA/OK. Notifies snapshot_alerts above once live.
resource "aws_cloudwatch_metric_alarm" "snapshot_component_usage_build_failed" {
  alarm_name          = "eufemia-${var.environment}-analytics-snapshot-component-usage-build-failed"
  alarm_description   = "Dashboard snapshot generator failed to refresh or build the component usage section"
  namespace           = "Eufemia/Analytics"
  metric_name         = "ComponentUsageBuildFailure"
  dimensions          = { FunctionName = aws_lambda_function.snapshot.function_name }
  statistic           = "Sum"
  period              = 3600
  evaluation_periods  = 1
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.snapshot_alerts.arn]
}

# A failed skill installs query falls back to an empty section and the run still
# publishes, so only this EMF metric surfaces it (e.g. a missing S3 read grant).
resource "aws_cloudwatch_metric_alarm" "snapshot_skill_installs_build_failed" {
  alarm_name          = "eufemia-${var.environment}-analytics-snapshot-skill-installs-build-failed"
  alarm_description   = "Dashboard snapshot generator failed to build the skill installs section"
  namespace           = "Eufemia/Analytics"
  metric_name         = "SkillInstallsBuildFailure"
  dimensions          = { FunctionName = aws_lambda_function.snapshot.function_name }
  statistic           = "Sum"
  period              = 3600
  evaluation_periods  = 1
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.snapshot_alerts.arn]
}

# The portal-view daily rollup is refreshed best-effort for retention (it does
# not feed the dashboard yet): a failure is caught and the run still publishes the
# snapshot, so it is invisible to the Lambda/SnapshotPortalViewCount alarms. The
# generator emits a PortalViewsRollupFailure EMF metric on the catch path and this
# alarm surfaces a persistent failure (which would silently stop the durable
# history accruing).
resource "aws_cloudwatch_metric_alarm" "snapshot_portal_views_rollup_failed" {
  alarm_name          = "eufemia-${var.environment}-analytics-snapshot-portal-views-rollup-failed"
  alarm_description   = "Dashboard snapshot generator failed to refresh the portal-view daily rollup"
  namespace           = "Eufemia/Analytics"
  metric_name         = "PortalViewsRollupFailure"
  dimensions          = { FunctionName = aws_lambda_function.snapshot.function_name }
  statistic           = "Sum"
  period              = 3600
  evaluation_periods  = 1
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.snapshot_alerts.arn]
}

# ---------------------------------------------------------------------------
# Custom domain (origin for Akamai)
# ---------------------------------------------------------------------------

# Custom domain used as the Akamai origin.
data "aws_route53_zone" "eufemia" {
  name = var.domain_zone
}

resource "aws_acm_certificate" "analytics" {
  domain_name       = var.domain_name
  validation_method = "DNS"
  tags              = local.tags

  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_route53_record" "cert_validation" {
  for_each = {
    for dvo in aws_acm_certificate.analytics.domain_validation_options : dvo.domain_name => {
      name   = dvo.resource_record_name
      type   = dvo.resource_record_type
      record = dvo.resource_record_value
    }
  }

  zone_id = data.aws_route53_zone.eufemia.zone_id
  name    = each.value.name
  type    = each.value.type
  records = [each.value.record]
  ttl     = 300
}

resource "aws_acm_certificate_validation" "analytics" {
  certificate_arn         = aws_acm_certificate.analytics.arn
  validation_record_fqdns = [for r in aws_route53_record.cert_validation : r.fqdn]
}

resource "aws_apigatewayv2_domain_name" "analytics" {
  domain_name = var.domain_name

  domain_name_configuration {
    certificate_arn = aws_acm_certificate_validation.analytics.certificate_arn
    endpoint_type   = "REGIONAL"
    security_policy = "TLS_1_2"
  }

  tags = local.tags
}

resource "aws_apigatewayv2_api_mapping" "analytics" {
  api_id      = aws_apigatewayv2_api.analytics.id
  domain_name = aws_apigatewayv2_domain_name.analytics.id
  stage       = aws_apigatewayv2_stage.analytics.id
}

resource "aws_route53_record" "analytics" {
  zone_id = data.aws_route53_zone.eufemia.zone_id
  name    = var.domain_name
  type    = "A"

  alias {
    name                   = aws_apigatewayv2_domain_name.analytics.domain_name_configuration[0].target_domain_name
    zone_id                = aws_apigatewayv2_domain_name.analytics.domain_name_configuration[0].hosted_zone_id
    evaluate_target_health = false
  }
}

# ---------------------------------------------------------------------------
# Dashboard static hosting (public site, private S3 bucket via CloudFront)
# ---------------------------------------------------------------------------
#
# The dashboard shell holds no data and no secrets: all data lives behind the
# /data API's Entra JWT authorizer. As defense-in-depth for the shell itself, a
# viewer-request CloudFront function (below) rejects requests that do not carry
# the X-Origin-Verify header Akamai injects with the dashboard-only secret, so
# the origin is reachable only through the edge. There is no Lambda@Edge. The
# bucket stays private; CloudFront reads it through an Origin Access Control.

resource "aws_s3_bucket" "dashboard" {
  bucket = "${local.function_name}-dashboard-${data.aws_caller_identity.current.account_id}"
  tags   = local.tags
}

resource "aws_s3_bucket_server_side_encryption_configuration" "dashboard" {
  bucket = aws_s3_bucket.dashboard.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

# Versioning + the --delete sync gives a 7-day rollback for a bad publish.
resource "aws_s3_bucket_versioning" "dashboard" {
  bucket = aws_s3_bucket.dashboard.id

  versioning_configuration {
    status = "Enabled"
  }
}

# Every deploy re-uploads the whole shell, so old versions pile up without this.
# A delete marker is removed only once no old versions remain behind it.
resource "aws_s3_bucket_lifecycle_configuration" "dashboard" {
  bucket = aws_s3_bucket.dashboard.id

  rule {
    id     = "expire-noncurrent-versions-and-markers"
    status = "Enabled"

    filter {}

    noncurrent_version_expiration {
      noncurrent_days = 7
    }

    expiration {
      expired_object_delete_marker = true
    }
  }
}

# The bucket is private; the objects are served to the public through the
# distribution, never from the bucket directly.
resource "aws_s3_bucket_public_access_block" "dashboard" {
  bucket = aws_s3_bucket.dashboard.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_cloudfront_origin_access_control" "dashboard" {
  name                              = "${local.function_name}-dashboard"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

# Custom response-headers policy. The AWS-managed SecurityHeadersPolicy cannot
# carry a Content-Security-Policy, and the dashboard holds an Entra access token
# in sessionStorage, so a strict CSP is worth the extra policy. script-src is
# locked to 'self'; connect-src allows only same-origin, Entra sign-in, and the
# dashboard data API. style-src keeps 'unsafe-inline' because the bar charts set
# inline widths — inline styles cannot exfiltrate the token, unlike scripts.
resource "aws_cloudfront_response_headers_policy" "dashboard" {
  name = "${local.function_name}-dashboard"

  security_headers_config {
    strict_transport_security {
      access_control_max_age_sec = 31536000
      include_subdomains         = true
      override                   = true
    }

    content_type_options {
      override = true
    }

    frame_options {
      frame_option = "DENY"
      override     = true
    }

    referrer_policy {
      referrer_policy = "strict-origin-when-cross-origin"
      override        = true
    }

    content_security_policy {
      override = true
      content_security_policy = join("; ", [
        "default-src 'none'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self' https://login.microsoftonline.com ${aws_apigatewayv2_api.dashboard.api_endpoint}",
        "base-uri 'none'",
        "form-action 'none'",
        "frame-ancestors 'none'",
        "object-src 'none'",
      ])
    }
  }

  # security_headers_config has no fields for these two headers.
  custom_headers_config {
    items {
      header   = "Permissions-Policy"
      value    = "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
      override = true
    }

    items {
      header   = "Cross-Origin-Opener-Policy"
      value    = "same-origin"
      override = true
    }
  }
}

# Locks the CloudFront origin to the Akamai edge: Akamai injects the
# X-Origin-Verify header with the dashboard-only secret, and this viewer-request
# function rejects any request that reaches CloudFront without the matching
# secret (i.e. direct *.cloudfront.net access) with a 403. The Entra JWT
# authorizer on /data remains the real data control; this hardens the
# static-shell delivery path.
resource "aws_cloudfront_function" "dashboard_edge_auth" {
  name    = "${local.function_name}-dashboard-edge-auth"
  runtime = "cloudfront-js-2.0"
  comment = "Reject dashboard requests that do not carry the Akamai X-Origin-Verify secret"
  publish = true
  code = templatefile("${path.module}/functions/dashboard-edge-auth.js.tftpl", {
    dashboard_edge_auth_secret = jsonencode(var.dashboard_edge_auth_secret)
  })
}

resource "aws_cloudfront_distribution" "dashboard" {
  enabled             = true
  is_ipv6_enabled     = true
  default_root_object = "index.html"
  comment             = "${local.function_name} dashboard"
  price_class         = "PriceClass_100"
  tags                = local.tags

  origin {
    domain_name              = aws_s3_bucket.dashboard.bucket_regional_domain_name
    origin_id                = "dashboard-s3"
    origin_access_control_id = aws_cloudfront_origin_access_control.dashboard.id
  }

  default_cache_behavior {
    target_origin_id       = "dashboard-s3"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD"]
    cached_methods         = ["GET", "HEAD"]
    compress               = true

    # AWS managed "CachingOptimized" policy.
    cache_policy_id = "658327ea-f89d-4fab-a63d-7e88639e58f6"

    # Custom response-headers policy: managed security headers (HSTS,
    # X-Content-Type-Options, X-Frame-Options, Referrer-Policy) plus a CSP.
    response_headers_policy_id = aws_cloudfront_response_headers_policy.dashboard.id

    # Reject direct *.cloudfront.net access; only the Akamai edge (which adds
    # the X-Origin-Verify secret) gets through.
    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.dashboard_edge_auth.arn
    }
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  # Akamai serves the custom domain and sends the CloudFront hostname as the
  # Host header, so the default *.cloudfront.net certificate is enough.
  viewer_certificate {
    cloudfront_default_certificate = true
  }
}

# Allow only this distribution to read the bucket (OAC identity + SourceArn).
data "aws_iam_policy_document" "dashboard" {
  source_policy_documents = [data.aws_iam_policy_document.require_tls["dashboard"].json]

  statement {
    sid       = "AllowCloudFrontRead"
    effect    = "Allow"
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.dashboard.arn}/*"]

    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.dashboard.arn]
    }
  }
}

resource "aws_s3_bucket_policy" "dashboard" {
  bucket = aws_s3_bucket.dashboard.id
  policy = data.aws_iam_policy_document.dashboard.json

  depends_on = [aws_s3_bucket_public_access_block.dashboard]
}
