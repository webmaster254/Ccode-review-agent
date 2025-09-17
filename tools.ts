import { tool } from "ai";
import { simpleGit } from "simple-git";
import { z } from "zod";

const excludeFiles = ["dist", "bun.lock"];

const fileChange = z.object({
  rootDir: z.string().min(1).describe("The root directory"),
});

const commitMessageInput = z.object({
  rootDir: z.string().min(1).describe("The root directory"),
});

const writeReviewInput = z.object({
  content: z.string().min(1).describe("The review content to write"),
  filePath: z.string().min(1).describe("The file path where to save the review"),
});

type FileChange = z.infer<typeof fileChange>;
type CommitMessageInput = z.infer<typeof commitMessageInput>;
type WriteReviewInput = z.infer<typeof writeReviewInput>;

async function getFileChangesInDirectory({ rootDir }: FileChange) {
  const git = simpleGit(rootDir);
  const summary = await git.diffSummary();
  const diffs: { file: string; diff: string }[] = [];

  for (const file of summary.files) {
    if (excludeFiles.includes(file.file)) continue;
    const diff = await git.diff(["--", file.file]);
    diffs.push({ file: file.file, diff });
  }

  return diffs;
}

async function generateCommitMessage({ rootDir }: CommitMessageInput) {
  const git = simpleGit(rootDir);

  // Get staged changes
  const stagedDiff = await git.diff(["--cached"]);

  if (!stagedDiff.trim()) {
    return {
      error: "No staged changes found. Use 'git add' to stage files first.",
      stagedFiles: [],
      diff: ""
    };
  }

  // Get list of staged files
  const status = await git.status();
  const stagedFiles = [
    ...status.staged,
    ...status.created,
    ...status.modified.filter(file => status.staged.includes(file))
  ];

  return {
    stagedFiles,
    diff: stagedDiff,
    summary: `${stagedFiles.length} file(s) staged for commit`
  };
}

async function writeReviewToFile({ content, filePath }: WriteReviewInput) {
  try {
    const timestamp = new Date().toISOString();
    const reviewContent = `# Code Review Report
Generated on: ${timestamp}

${content}
`;

    await Bun.write(filePath, reviewContent);

    return {
      success: true,
      filePath,
      message: `Review successfully written to ${filePath}`
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
      filePath
    };
  }
}

export const getFileChangesInDirectoryTool = tool({
  description: "Gets the code changes made in given directory",
  inputSchema: fileChange,
  execute: getFileChangesInDirectory,
});

export const generateCommitMessageTool = tool({
  description: "Analyzes staged git changes and provides information for generating commit messages",
  inputSchema: commitMessageInput,
  execute: generateCommitMessage,
});

export const writeReviewToFileTool = tool({
  description: "Writes code review content to a markdown file",
  inputSchema: writeReviewInput,
  execute: writeReviewToFile,
});