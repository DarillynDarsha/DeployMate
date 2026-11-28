// ==========================================
// DEPLOYMATE - SAFE AUTO FIX ENGINE
// ==========================================

// ==========================================
// GENERATE FIX PREVIEW
// ==========================================

export const generateFixPreview = async (issue, fileList) => {
  try {
    // Only support approved fix types
    if (issue.type !== "Hardcoded Localhost URL") {
      throw new Error("This issue type is not supported yet.");
    }

    // Find the exact affected file
    const targetFile = Array.from(fileList).find((file) =>
      file.webkitRelativePath.endsWith(issue.file)
    );

    if (!targetFile) {
      throw new Error("Affected file not found in selected project.");
    }

    // Read original file without modifying it
    const originalContent = await targetFile.text();

    const lines = originalContent.split("\n");
    const lineIndex = issue.line - 1;

    if (lineIndex < 0 || lineIndex >= lines.length) {
      throw new Error("Affected line could not be located.");
    }

    const oldLine = lines[lineIndex];

    // Detect localhost URL inside the affected line
    const localhostPattern =
      /(["'`])https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?[^"'`]*\1/;

    if (!localhostPattern.test(oldLine)) {
      throw new Error("No supported localhost URL found on this line.");
    }

    // Replace only the localhost URL
    const newLine = oldLine.replace(
      localhostPattern,
      "import.meta.env.VITE_API_BASE_URL"
    );

    // Generate proposed content without writing to the original file
    const updatedLines = [...lines];
    updatedLines[lineIndex] = newLine;

    const updatedContent = updatedLines.join("\n");

    return {
      success: true,
      fileName: issue.file,
      lineNumber: issue.line,
      oldLine,
      newLine,
      originalContent,
      updatedContent,
      message: "Fix preview generated successfully.",
    };
  } catch (error) {
    return {
      success: false,
      message: error.message,
    };
  }
};