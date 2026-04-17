# DeepSeek API Test Script
$API_KEY = "sk-4bf73e55bedd4519aa8acde9e6159e74"
$API_ENDPOINT = "https://api.deepseek.com/v1/chat/completions"
$API_MODEL = "deepseek-chat"
$TEMPERATURE = 0.2
$TEST_WORD = "snowed"

Write-Host "========================================"
Write-Host "Word Analysis Test"
Write-Host "========================================"
Write-Host "Endpoint: $API_ENDPOINT"
Write-Host "Model: $API_MODEL"
Write-Host "Word: $TEST_WORD"
Write-Host "========================================"
Write-Host ""

if (-not $API_KEY -or $API_KEY -eq "YOUR_API_KEY_HERE") {
    Write-Host "ERROR: Please set API Key!" -ForegroundColor Red
    exit 1
}

$systemPrompt = "You are a bilingual English-Chinese dictionary assistant."
$userPrompt = "Analyze the word: $TEST_WORD"

Write-Host "Prompt:"
Write-Host "  System: $systemPrompt"
Write-Host "  User: $userPrompt"
Write-Host ""

$requestBody = @{
    model = $API_MODEL
    temperature = $TEMPERATURE
    messages = @(
        @{
            role = "system"
            content = $systemPrompt
        },
        @{
            role = "user"
            content = $userPrompt
        }
    )
} | ConvertTo-Json -Depth 10

Write-Host "Calling API..."
Write-Host ""

try {
    $startTime = Get-Date
    
    $response = Invoke-WebRequest -Uri $API_ENDPOINT -Method POST -Headers @{
        "Content-Type" = "application/json"
        "Authorization" = "Bearer $API_KEY"
    } -Body $requestBody -UseBasicParsing

    $elapsed = ((Get-Date) - $startTime).TotalMilliseconds
    Write-Host "Status: $($response.StatusCode) ($([math]::Round($elapsed))ms)"
    Write-Host "========================================"
    Write-Host ""

    $data = $response.Content | ConvertFrom-Json

    Write-Host "Raw Response:"
    Write-Host ($data | ConvertTo-Json -Depth 10)
    Write-Host ""
    Write-Host "========================================"
    Write-Host ""

    $content = $data.choices[0].message.content
    if ($content) {
        Write-Host "AI Response:"
        Write-Host "========================================"
        Write-Host $content
        Write-Host "========================================"
        Write-Host ""

        Write-Host "Parsing as JSON..."
        try {
            $parsed = $content | ConvertFrom-Json
            Write-Host "JSON Parse: SUCCESS" -ForegroundColor Green
            Write-Host ""
            Write-Host "Structured Data:"
            Write-Host ($parsed | ConvertTo-Json -Depth 10)
        } catch {
            Write-Host "JSON Parse: FAILED (plain text)" -ForegroundColor Yellow
        }
    } else {
        Write-Host "WARNING: No content" -ForegroundColor Yellow
    }

    Write-Host ""
    Write-Host "========================================"
    Write-Host "Test Complete!" -ForegroundColor Green
    Write-Host "========================================"

} catch {
    Write-Host ""
    Write-Host "ERROR:" -ForegroundColor Red
    Write-Host $_.Exception.Message
    if ($_.Exception.Response) {
        $statusCode = $_.Exception.Response.StatusCode.value__
        Write-Host "HTTP Status: $statusCode"
        
        try {
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $errorBody = $reader.ReadToEnd()
            Write-Host "Details:"
            Write-Host $errorBody
        } catch {
            Write-Host "Cannot read error details"
        }
    }
    exit 1
}
