// ==========================================
// DEPLOYMATE - POST DEPLOYMENT VERIFICATION
// ==========================================

// ==========================================
// 1. VALIDATE DEPLOYMENT URL
// ==========================================

const validateDeploymentUrl = (url) => {
  try {
    const parsedUrl = new URL(url.trim());

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      return {
        valid: false,
        message: "Only HTTP and HTTPS URLs are supported.",
      };
    }

    if (!parsedUrl.hostname.includes(".")) {
      return {
        valid: false,
        message: "Enter a valid public deployment URL.",
      };
    }

    if (parsedUrl.username || parsedUrl.password) {
      return {
        valid: false,
        message: "URLs containing credentials are not supported.",
      };
    }

    return {
      valid: true,
      url: parsedUrl.href,
      secure: parsedUrl.protocol === "https:",
    };

  } catch {
    return {
      valid: false,
      message: "Invalid URL. Enter a valid deployment URL.",
    };
  }
};

// ==========================================
// 2. CHECK LIVE WEBSITE AVAILABILITY
// ==========================================

const checkWebsiteAvailability = async (url) => {
  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, 15000);

  const startTime = performance.now();

  try {
    const response = await fetch(url, {
      method: "GET",
      mode: "cors",
      cache: "no-store",
      redirect: "follow",
      signal: controller.signal,
    });

    const responseTime = Math.round(
      performance.now() - startTime
    );

    return {
      reachable: true,
      statusCode: response.status,
      statusText: response.statusText,
      responseTime,
      finalUrl: response.url,
      redirected: response.redirected,
      message: response.ok
        ? "Website responded successfully."
        : "Website responded, but returned an HTTP error status.",
    };

  } catch (error) {

    const responseTime = Math.round(
      performance.now() - startTime
    );

    return {
      reachable: false,
      statusCode: null,
      statusText: null,
      responseTime,
      finalUrl: url,
      redirected: false,
      errorType:
        error.name === "AbortError"
          ? "timeout"
          : "network_or_cors",
      message:
        error.name === "AbortError"
          ? "Request timed out after 15 seconds."
          : "Request blocked or website unreachable. CORS restrictions may prevent browser verification.",
    };

  } finally {
    clearTimeout(timeout);
  }
};

// ==========================================
// 3. GENERATE VERIFICATION REPORT
// ==========================================

export const verifyDeployment = async (deploymentUrl) => {

  // ----------------------------------------
  // URL VALIDATION
  // ----------------------------------------

  const validation = validateDeploymentUrl(
    typeof deploymentUrl === "string"
      ? deploymentUrl
      : ""
  );

  if (!validation.valid) {
    return {
      success: false,
      status: "Invalid URL",
      deploymentUrl: deploymentUrl || "",
      issues: [
        {
          severity: "High",
          message: validation.message,
          suggestion: "Enter a valid public HTTP or HTTPS deployment URL.",
        },
      ],
      checks: [],
      message: "Deployment verification could not start.",
      verifiedAt: new Date().toISOString(),
    };
  }

  // ----------------------------------------
  // WEBSITE AVAILABILITY
  // ----------------------------------------

  const result = await checkWebsiteAvailability(
    validation.url
  );

  // ----------------------------------------
  // VERIFICATION CHECKS
  // ----------------------------------------

  const checks = [

    {
      name: "Deployment URL Validation",
      status: "Passed",
      message: "Valid HTTP/HTTPS URL detected.",
    },

    {
      name: "HTTPS Security",
      status: validation.secure ? "Passed" : "Warning",
      message: validation.secure
        ? "Deployment URL uses HTTPS."
        : "Deployment URL uses HTTP instead of secure HTTPS.",
    },

    {
      name: "Website Availability",
      status: result.reachable ? "Passed" : "Cannot Verify",
      message: result.message,
    },

    {
      name: "HTTP Response",
      status: !result.reachable
        ? "Cannot Verify"
        : result.statusCode >= 200 && result.statusCode < 400
          ? "Passed"
          : "Failed",
      message: result.reachable
        ? `HTTP ${result.statusCode} ${result.statusText}`
        : "HTTP response could not be verified.",
    },

    {
      name: "Response Time",
      status: !result.reachable
        ? "Cannot Verify"
        : result.responseTime <= 3000
          ? "Passed"
          : "Warning",
      message: result.reachable
        ? `${result.responseTime} ms`
        : "Response time could not be reliably measured.",
    },

    {
      name: "Redirect Check",
      status: !result.reachable
        ? "Cannot Verify"
        : "Passed",
      message: !result.reachable
        ? "Redirect behavior could not be verified."
        : result.redirected
          ? "Website redirected to its final destination."
          : "No redirect detected.",
    },

  ];

  // ----------------------------------------
  // DETECT ISSUES
  // ----------------------------------------

  const issues = [];

  if (!validation.secure) {
    issues.push({
      severity: "Medium",
      message: "Website is not using HTTPS.",
      suggestion:
        "Enable HTTPS and configure an SSL/TLS certificate through your hosting provider.",
    });
  }

  if (!result.reachable) {
    issues.push({
      severity: "High",
      message: "Website availability could not be verified.",
      suggestion:
        "Check the deployment URL, hosting status and browser network/CORS restrictions.",
    });

  } else if (result.statusCode >= 400) {

    issues.push({
      severity: "High",
      message: `Website returned HTTP ${result.statusCode}.`,
      suggestion:
        "Check hosting configuration, deployment logs and the requested route.",
    });
  }

  if (
    result.reachable &&
    result.responseTime > 3000
  ) {
    issues.push({
      severity: "Medium",
      message: "Website response time is high.",
      suggestion:
        "Optimize page resources, server response and network performance.",
    });
  }

  // ----------------------------------------
  // FINAL VERIFICATION STATUS
  // ----------------------------------------

  const successfulResponse =
    result.reachable &&
    result.statusCode >= 200 &&
    result.statusCode < 400;

  let status = "Verification Successful";

  if (!result.reachable) {
    status = "Cannot Verify";

  } else if (
    result.statusCode >= 400 ||
    !validation.secure ||
    result.responseTime > 3000
  ) {
    status = "Needs Attention";
  }

  // ----------------------------------------
  // FINAL REPORT
  // ----------------------------------------

  return {
    success: successfulResponse,

    status,

    deploymentUrl: validation.url,

    checks,

    issues,

    totalChecks: checks.length,

    passedChecks: checks.filter(
      (check) => check.status === "Passed"
    ).length,

    responseTime: result.responseTime,

    statusCode: result.statusCode,

    finalUrl: result.finalUrl,

    redirected: result.redirected,

    verifiedAt: new Date().toISOString(),

    message: "Post-deployment verification completed.",

    disclaimer:
      "This browser-based verification checks HTTP availability, HTTPS URL usage, response status and response time where cross-origin access is permitted. It does not independently validate SSL certificates, backend health, database connectivity or complete application functionality.",
  };
};
