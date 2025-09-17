import { stepCountIs, streamText } from "ai";
import { google } from "@ai-sdk/google";
import { SYSTEM_PROMPT } from "./prompts";
import {
  getFileChangesInDirectoryTool,
  generateCommitMessageTool,
  writeReviewToFileTool
} from "./tools";

const codeReviewAgent = async (prompt: string) => {
  const result = streamText({
    model: google("models/gemini-2.5-flash"),
    prompt,
    system: SYSTEM_PROMPT,
    tools: {
      getFileChangesInDirectoryTool,
      generateCommitMessageTool,
      writeReviewToFileTool,
    },
    stopWhen: stepCountIs(10),
  });

  for await (const chunk of result.textStream) {
    process.stdout.write(chunk);
  }
};

// Example usage - you can modify this prompt to test different features:
// 1. Code review: "Review the code changes in './' directory, make your reviews and suggestions file by file"
// 2. Commit message: "Generate a commit message for the staged changes in './' directory"
// 3. Save review: "Review the code changes in './' directory and save the review to 'review-report.md'"

// await codeReviewAgent(
//   "Review the code changes in './' directory, make your reviews and suggestions file by file",
// );
await codeReviewAgent(
  "Generate a commit message for the staged changes in './' directory",
);
// await codeReviewAgent(
//   "Review the code changes in './' directory and save the review to 'review-report.md'",
// );
