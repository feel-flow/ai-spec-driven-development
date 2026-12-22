# Installation and Basic Setup

> **Parent**: [SETUP_GITHUB_COPILOT.md](../../SETUP_GITHUB_COPILOT.md) | **Time**: 45 minutes

This guide covers STEP 1 (Installation) and STEP 2 (copilot-instructions.md setup) for getting GitHub Copilot ready for AI-driven development.

---

## STEP 1: Installation (15 minutes)

### 1-1: GitHub Copilot Subscription

1. **Access GitHub Copilot page**
   - <https://github.com/features/copilot>

2. **Subscribe or start free trial**
   - Individual: $10/month
   - Business: $19/user/month
   - Free trial available (first month)

3. **Login with GitHub account**
   - Create account if needed

4. **Enter payment information**
   - Required even for trial
   - Can cancel before trial ends

5. **Verify subscription**
   - Check at: <https://github.com/settings/copilot>
   - Ensure status shows as "Active"

### 1-2: VS Code Extension Installation

1. **Open VS Code**

2. **Open Extensions Marketplace**
   - macOS: `Cmd + Shift + X`
   - Windows/Linux: `Ctrl + Shift + X`

3. **Search for "GitHub Copilot"**

4. **Install the following extensions**:
   - **GitHub Copilot** (required)
     - ID: `GitHub.copilot`
     - Provides code completion

   - **GitHub Copilot Chat** (recommended)
     - ID: `GitHub.copilot-chat`
     - Provides interactive AI assistance

5. **Restart VS Code**

### 1-3: GitHub Account Connection

1. **Click "Sign in to GitHub" in VS Code**
   - Located in bottom-left corner
   - Or click Copilot icon and select "Sign in"

2. **Authenticate in browser**
   - Login with GitHub account that has Copilot subscription

3. **Authorize VS Code**
   - Click "Authorize Visual Studio Code"

4. **Verify connection**
   - Check for green Copilot icon in status bar
   - Tooltip should display "Ready"

### STEP 1 Completion Checklist

- [ ] GitHub Copilot subscription purchased and active
- [ ] VS Code extensions installed (Copilot + Copilot Chat)
- [ ] GitHub account connected to VS Code
- [ ] Copilot icon shows "Ready" status

---

## STEP 2: copilot-instructions.md Setup (5-30 minutes)

### How This File Relates to AGENTS.md

Rules shared by all AI tools belong in `AGENTS.md`, the single entry point and the source of truth (see the [Claude Code setup guide](../../SETUP_CLAUDE_CODE.md#agentsmdの設定) for how to create it).

Some GitHub Copilot features, such as Chat on GitHub.com and code review in VS Code, do not read `AGENTS.md` ([GitHub support matrix](https://docs.github.com/en/copilot/reference/custom-instructions-support)). As an exception, also write a summary of the coding rules in `.github/copilot-instructions.md`. Do not duplicate the work style or Git workflow sections.

> **Adjust the paths**: Read `docs-template/` in this guide as the location of the documents in your project. If you copied them with Method A in the README, that is `docs/`. Write the actual paths in `copilot-instructions.md` and in the prompts.

### 2-1: Create .github Folder

In your project root directory:

```bash
mkdir -p .github
```

### 2-2: Choose Your Setup Method

| Method           | Time         | Best For                             |
| ---------------- | ------------ | ------------------------------------ |
| **A: AI Prompt** | **5-10 min** | AGENTS.md exists, AI tools available |
| B: Template      | 15 min       | Copy from existing project           |
| C: Manual        | 30 min       | Full customization needed            |

---

## Method A: AI Prompt Generation (Recommended)

**Time**: 5-10 minutes

### Prerequisites

- `AGENTS.md` and `docs-template/MASTER.md` exist in your project
- Access to AI tool (Claude Code, GitHub Copilot Chat, or Cursor)

### Steps

#### 1. Open your AI tool

- **GitHub Copilot Chat**: `Cmd+I` (macOS) or `Ctrl+I` (Windows/Linux)
- **Claude Code**: <https://claude.ai/code>
- **Cursor**: `Cmd+L` (macOS) or `Ctrl+L` (Windows/Linux)

#### 2. Use this prompt

````
Generate a .github/copilot-instructions.md file based on the following project information.

# Project Information
- Project Name: [Your project name]
- Tech Stack: [e.g., TypeScript, React, Node.js, PostgreSQL]
- Architecture: [e.g., Clean Architecture, Microservices]

# Source of Truth
- Rules shared by all AI tools: AGENTS.md in the project root
- Project-wide rules and tech stack: docs-template/MASTER.md
[If your AI tool cannot read these files, paste their coding rules here]

# Project-Specific Rules to Summarize
[List the rules in AGENTS.md that matter for code generation]
Example:
- React: Function components only
- State Management: Zustand
- Styling: Tailwind CSS

# Output Format
Generate Markdown with these sections:
  1. Required Reading (AGENTS.md and docs-template/MASTER.md)
  2. Project Overview and Tech Stack
  3. Summary of Coding Rules
  4. Naming Conventions
  5. Code Generation Rules (before, during, and after)
  6. Pull Request Review Policy
  7. Document References

# Constraints
- State at the top that AGENTS.md is the source of truth
- Summarize the rules and refer to AGENTS.md and MASTER.md for details
- Leave out work style and Git workflow
- Include only the rules adopted in AGENTS.md and MASTER.md
  (for example: no magic numbers, no `any` type, the error handling approach, the test coverage target)

# Information Verification Protocol
If information is missing, DO NOT assume - request confirmation.

Required confirmations:
- Project name, target users, core features
- Tech stack (database type, authentication method, API format)
- Performance and security requirements

Confirmation format:
```

⚠️ Missing Information - Confirmation Required

[Required Confirmations]

1. [Item]: [What is unclear]
   - Why needed: [Reason]
   - Recommended: [Suggested options]

[Next Steps]
After confirmation, instruct: "Proceed with [confirmed details]"

```

See docs-template/MASTER.md "Information Verification Protocol" for details.
````

#### 3. Save generated content

```bash
# Copy AI-generated content and execute:
cat > .github/copilot-instructions.md << 'EOF'
[Paste AI-generated content here]
EOF
```

#### 4. Verify and adjust

- Confirm project name is correct
- Verify tech stack versions are current
- Ensure the file points to `AGENTS.md` and does not contradict it

### Example: React Project Prompt

Write project-specific rules like these in `AGENTS.md` first. Then list only the ones that matter for code generation under "Project-Specific Rules to Summarize" in the prompt.

```
# Project-Specific Rules to Summarize
- React 18 usage
- Function components only (no class components)
- Hooks preferred (useState, useEffect, useContext)
- TypeScript types instead of PropTypes
- styled-components for styling
- State management: Zustand
- Routing: React Router v6
```

---

## Method B: Template Copy

**Time**: 15 minutes

```bash
# If you have this repository cloned:
cp path/to/ai-spec-driven-development/.github/copilot-instructions.md \
   .github/copilot-instructions.md
```

The copied file is the one used to develop this repository itself. Edit it as follows:

1. State at the top that `AGENTS.md` is the source of truth, with an instruction to read `AGENTS.md` and `docs-template/MASTER.md`
2. Write the project overview and the summary of coding rules to match your own `AGENTS.md`. If those sections are missing, add them from the template in [Method C](#method-c-manual-creation)
3. Delete any sections specific to this repository, such as the ASDD 2.0 scope, workflows, and ACE

---

## Method C: Manual Creation

**Time**: 30 minutes

Create `.github/copilot-instructions.md` with this structure. The coding rules below are examples, so replace them with the rules adopted in your own `AGENTS.md` and `MASTER.md`. Also change the paths that start with `docs-template/` to match where your documents are.

```markdown
# GitHub Copilot Instructions

## MANDATORY: Read AGENTS.md and MASTER.md First

Before generating code suggestions, read and understand `AGENTS.md` and `docs-template/MASTER.md`.

`AGENTS.md` is the source of truth for the rules shared by all AI tools. This file only summarizes the coding rules, because some Copilot features do not read `AGENTS.md`.

## Project Context

[Project overview - name, purpose, target users, tech stack]

## Key Constraints (Summary)

### Type Safety

- TypeScript with strict mode
- No `any` types (use `unknown` or proper types)
- Explicit type definitions for all variables, functions, and API responses

### Code Quality

- No magic numbers/hardcoded values (use named constants)
- No `console.log` in production code
- No unused imports or variables
- No error swallowing (always handle errors properly)
- Functions under 30 lines

### Naming Conventions

#### Code

- Variables: camelCase (`userName`, `isActive`)
- Constants: UPPER_SNAKE_CASE (`MAX_RETRY_COUNT`)
- Types/Interfaces: PascalCase (`UserProfile`, `ApiResponse`)
- Files: kebab-case (`user-service.ts`)

#### Documentation Files

- Directories: `number-lowercase-hyphen` (`01-context`, `02-design`)
- Files: `UPPERCASE.md` (`MASTER.md`, `ARCHITECTURE.md`)

### Error Handling

- Use Result pattern
- Implement try-catch blocks with proper error messages
- Log errors with structured logging

### Testing

- Generate unit tests for all functions (80%+ coverage target)
- Use AAA pattern (Arrange-Act-Assert)
- Mock dependencies appropriately

## Architecture Patterns

[Your architecture patterns]

- Clean Architecture
- Repository Pattern
- etc.

## Code Generation Rules

- Before: Read `AGENTS.md` and `docs-template/MASTER.md`. Ask for confirmation when information is missing
- During: Follow the constraints above and the patterns in `docs-template/03-implementation/PATTERNS.md`
- After: Check the result against the pull request review policy below

## Document References

- `AGENTS.md` - Rules shared by all AI tools (source of truth)
- `docs-template/MASTER.md` - Project overview and rules
- `docs-template/01-context/PROJECT.md` - Business requirements
- `docs-template/02-design/ARCHITECTURE.md` - Technical architecture
- `docs-template/03-implementation/PATTERNS.md` - Implementation patterns
- `docs-template/04-quality/TESTING.md` - Testing strategies

## Pull Request Review Policy

- [ ] AGENTS.md and MASTER.md rules followed
- [ ] No magic numbers/hardcoded values
- [ ] Type safety ensured
- [ ] Error handling implemented
- [ ] Tests generated
- [ ] Security requirements met
- [ ] Naming conventions followed
```

---

## 2-3: Choosing What to Write (Critical)

### Content to Summarize

1. **Required Reading**
   - Instructions to read `AGENTS.md` and `docs-template/MASTER.md`

2. **Project Overview**
   - Purpose, tech stack, and the names of the architecture patterns

3. **Summary of Coding Rules**
   - Type safety rules
   - Magic number prohibition
   - Naming conventions
   - Error handling patterns
   - Test coverage targets

4. **Code Generation Rules**
   - What to check before, during, and after generation

5. **Pull Request Review Policy**
   - What to check in a review

6. **Document References**
   - `AGENTS.md` and a list of the main documents in `docs-template/`

### Content to Keep Only in AGENTS.md

- Work style, Git workflow, and handling of out-of-scope issues
- Detailed explanations of the rules and code examples

When a rule changes, update `AGENTS.md` first. Update `copilot-instructions.md` in the same change only when the summary is affected.

### Summary Example

```markdown
## Key Constraints (Summary)

AGENTS.md is the source of truth. This section only summarizes the coding rules.

### Type Safety

- TypeScript strict mode required
- No `any` type (use `unknown` or proper types)
- Explicit type definitions for all variables, functions, and API responses

### Magic Number Prohibition

- No magic numbers or hardcoded values
- All meaningful values must be extracted to named constants
- Document units (ms, KB, etc.) and valid ranges
- Organize constants by architectural layer
```

---

## STEP 2 Completion Checklist

- [ ] `.github/copilot-instructions.md` created
- [ ] Project-specific information filled in
- [ ] Points to `AGENTS.md` (source of truth) and `MASTER.md`
- [ ] Summary of coding rules does not contradict `AGENTS.md`
- [ ] Work style and Git workflow are not duplicated

---

## Troubleshooting

### Subscription not recognized

**Symptom**: "No subscription" message appears

**Solution**:

1. Verify GitHub account (correct account with subscription)
2. Check status at <https://github.com/settings/copilot>
3. Restart VS Code
4. Sign out and sign in again

### Extension installation fails

**Symptom**: Cannot click install button or errors occur

**Solution**:

1. Update VS Code to latest version
2. Check system requirements
3. Run VS Code with administrator privileges
4. Clear extension cache

### Connection doesn't complete

**Symptom**: Browser authentication doesn't return to VS Code

**Solution**:

1. Manually copy authentication code from browser
2. Open Command Palette (`Cmd/Ctrl + Shift + P`)
3. Execute "GitHub: Sign in with Device Code"
4. Paste authentication code

---

## FAQ

### Q: Can I use AI-generated content as-is?

A: Always verify:

- Project name is correct
- Tech stack versions are current
- No conflicts with `AGENTS.md` and `MASTER.md`
- The file points to `AGENTS.md`

### Q: How to update existing copilot-instructions.md?

A: Update the rules in `AGENTS.md` first. If the summary is affected, use this prompt:

```
Update the following .github/copilot-instructions.md to match the changes in AGENTS.md.

# Current Content
[Paste current copilot-instructions.md]

# Changes in AGENTS.md
[Rules added or changed]

# Update Policy
- Keep the parts of the summary that are not affected
- Follow AGENTS.md where conflicts exist
- Summarize only, and refer to AGENTS.md for details
```

---

## Next Steps

After completing installation and basic setup:

[STEP 3: VS Code Configuration](./configuration.md)
