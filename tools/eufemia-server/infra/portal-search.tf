locals {
  portal_search_name = "${local.function_name}-portal-search"
  portal_search_path = "/portal-search/v1"
}

resource "aws_s3_bucket" "portal_search" {
  bucket = "${local.portal_search_name}-${data.aws_caller_identity.current.account_id}"
  tags   = local.tags

  lifecycle {
    prevent_destroy = true
  }
}

resource "aws_s3_bucket_public_access_block" "portal_search" {
  bucket                  = aws_s3_bucket.portal_search.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "portal_search" {
  bucket = aws_s3_bucket.portal_search.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_versioning" "portal_search" {
  bucket = aws_s3_bucket.portal_search.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "portal_search" {
  bucket = aws_s3_bucket.portal_search.id

  depends_on = [aws_s3_bucket_versioning.portal_search]

  rule {
    id     = "expire-manual-preview-indexes"
    status = "Enabled"

    filter {
      prefix = "v1/previews/"
    }

    expiration {
      days = 14
    }
  }

  # Removing an index creates a delete marker in this versioned bucket.
  rule {
    id     = "expire-noncurrent-versions"
    status = "Enabled"

    filter {}

    noncurrent_version_expiration {
      noncurrent_days = 1
    }
  }

  rule {
    id     = "remove-expired-delete-markers"
    status = "Enabled"

    filter {}

    expiration {
      expired_object_delete_marker = true
    }
  }
}

resource "aws_iam_role" "portal_search" {
  name                 = "${local.portal_search_name}-lambda"
  assume_role_policy   = data.aws_iam_policy_document.lambda_assume.json
  permissions_boundary = local.oidc_permissions_boundary_arn
  tags                 = local.tags

  lifecycle {
    prevent_destroy = true
  }
}

resource "aws_iam_role_policy_attachment" "portal_search" {
  role       = aws_iam_role.portal_search.name
  policy_arn = "arn:aws:iam::${data.aws_caller_identity.current.account_id}:policy/tooling/${local.portal_search_name}-read"
}

resource "aws_cloudwatch_log_group" "portal_search" {
  name              = "/aws/lambda/${local.portal_search_name}"
  retention_in_days = 30
  tags              = local.tags
}

resource "aws_lambda_function" "portal_search" {
  function_name                  = local.portal_search_name
  role                           = aws_iam_role.portal_search.arn
  handler                        = "portal-search.handler"
  runtime                        = "nodejs22.x"
  timeout                        = 7
  memory_size                    = 1769 # One vCPU equivalent for loading the index.
  reserved_concurrent_executions = 10
  filename                       = "${path.module}/../dist/portal-search.zip"
  source_code_hash               = filebase64sha256("${path.module}/../dist/portal-search.zip")
  tags                           = local.tags

  environment {
    variables = {
      EDGE_AUTH_SECRET = var.edge_auth_secret
      SEARCH_BUCKET    = aws_s3_bucket.portal_search.id
    }
  }

  depends_on = [
    aws_cloudwatch_log_group.portal_search,
    aws_iam_role_policy_attachment.portal_search,
    aws_s3_bucket_public_access_block.portal_search,
  ]
}

resource "aws_apigatewayv2_integration" "portal_search" {
  api_id                 = aws_apigatewayv2_api.mcp.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.portal_search.invoke_arn
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_route" "portal_search" {
  api_id    = aws_apigatewayv2_api.mcp.id
  route_key = "GET ${local.portal_search_path}"
  target    = "integrations/${aws_apigatewayv2_integration.portal_search.id}"
}

resource "aws_lambda_permission" "portal_search" {
  statement_id  = "AllowAPIGatewayPortalSearch"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.portal_search.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.mcp.execution_arn}/*/GET${local.portal_search_path}"
}
