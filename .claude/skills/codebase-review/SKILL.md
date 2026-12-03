---
name: codebase-review
description: In-depth review of the codebase, or of the path given as an argument, for defects, error handling, readability and structure. Asks clarifying questions, then reports numbered findings in the chat. Changes no code.
disable-model-invocation: true
argument-hint: "[path or folder - default: the whole codebase]"
---

# Codebase review

Review the code and report what you find. Do not change any code. The user decides which suggestions to implement, so a finding is a suggestion and not a task.

**Scope:** `$ARGUMENTS`. If this is empty, review the whole codebase.

Skip dependencies, build output, lock files and large data files. But if a data file does not agree with the code that reads it (for example a JSON file that does not match its type), report that.

## Process

### 1. Prepare

- Read `CLAUDE.md`, the README, the package manifest and the tool configuration. These give the conventions and the planned work. Planned work decides if a piece of code is "unused" or "not used yet".
- Run the type check, the lint and the tests if the project has them. Use only commands that do not change files. A failure is a defect, and it is cheap evidence.

### 2. Read

Read each source file in scope completely. Findings about duplication and consistency are only possible when you have seen all of the code, so do not sample.

### 3. Verify

A finding that is wrong costs the user more time than a finding that is missing. Before you keep a finding:

- Follow the code path and confirm the behaviour. Do a small calculation or run a read-only command if that settles it.
- Search for usages before you call something unused.
- Decide if the problem occurs now, or only in specified conditions. Say which.
- If you cannot confirm a finding, remove it, or keep it with the label "not confirmed".

### 4. Ask

Before the report, ask the user questions. Use the `AskUserQuestion` tool.

- Ask only when the answer changes a recommendation. Good subjects: code that is unused now (planned or dead?), behaviour that looks wrong but can be intended, a constraint you cannot see in the code (target devices, status of data files), a choice between two designs.
- Ask a maximum of four questions. Each question must make sense alone and must say what you found.
- Do not ask about things you can find in the code, or about preferences that `CLAUDE.md` already gives.
- If you have no such questions, say so in one line and continue.

### 5. Report

Apply the answers. Remove findings that the answers make invalid, and change recommendations that depend on them. Then give the report.

## What to look for

### Defects

A defect is behaviour that is wrong for a user or a developer. It is different from code that works but is hard to maintain. Look for:

- **Functional defects:** wrong results, races, stale state, crashes, edge cases (empty, zero, negative, very small or very large input), data that does not agree with its type, unchecked casts on external data.
- **Tool failures:** errors from the type check, the lint and the tests.
- **Accessibility:** no keyboard support, wrong or missing `lang`, names hidden from screen readers, hidden elements that can still get focus.
- **Security:** secrets in code, unsafe handling of input, unsafe use of external content.
- **Performance:** only clear problems that a user can notice. Do not report micro-optimisations.

### Error handling

Follow the project. Where the language and the project make it practical (for example TypeScript), prefer the Result pattern:

```ts
type Result<T, E = string> =
  | { success: true; data: T }
  | { success: false; error: E };
```

`try/catch` is correct at a boundary with code that throws (network, file access, parsing). The preferred shape is one small wrapper at the boundary that converts the exception to a Result. The other functions then accept and return Results.

Report these:

- An error that is thrown and caught in the same function (a throw used as control flow).
- Nested `try/catch`.
- Errors that are swallowed or only logged, when the caller or the user needs to know.
- More than one error convention in the same codebase.

In a project where exceptions are the convention, do not recommend a change to the Result pattern. Report only inconsistent handling and swallowed errors.

### Readability and consistency

- Names that do not say what the thing is. More than one name for the same concept. A name that hides an outer name.
- Departures from the dominant convention of the repository. This applies to file names, casing, type style, prop types and format. The convention that most of the code uses is the reference. Your own preference is not.
- Compact or clever code where explicit code is easier to read.
- Comments that repeat the code. Keep comments that explain why.

### Structure

- A file or a function with more than one responsibility.
- The same logic, or the same type, defined in more than one place.
- A module that knows the internal details of a different module (for example a UI component that knows a storage format).
- Unused code, files, exports and dependencies.
- A simpler design that removes code. This is frequently the most valuable finding, because one change can remove many small findings.
- Abstractions in the two directions: report an abstraction that has no use, and report a missing abstraction only where two implementations exist or planned work needs it. Do not recommend interfaces or extension points for a future that nobody has planned. Such suggestions add the complexity that this review tries to remove.

## Report format

Give the report in the chat thread, not in a file. Obey the writing rules in `CLAUDE.md`.

Start with one or two lines: the scope, and the results of the type check, the lint and the tests.

Then use these sections. Number the items continuously through all sections, so the user can refer to an item by its number. Omit a section that has no items.

```
## A. Defects                 (most severe first)
## B. Error handling
## C. Structure
## D. Names and types
## E. Removal                 (unused code and small cleanups)
## Suggested order
```

Each item has:

- a short title in bold,
- a reference to the file and the line,
- what is wrong, and why it matters if that is not obvious,
- a suggestion.

Keep each item to a few short sentences or bullets. Put small items of the same type together in one item. Do not include praise, summaries of what the code does, or suggestions that are only a preference.

Use a diagram only where a finding covers more than one file or more than one step. A "now / suggested" comparison in a code block is usually sufficient.

Example item:

```
3. **Stale explanations.** [root-context.tsx:46-76](src/context/root-context.tsx#L46-L76)
   A slow fetch for an earlier kanji can replace the explanation of a later kanji,
   because the effect has no cancel step. This occurs now on a slow connection.
   Suggestion: stop the fetch in the effect cleanup with an `AbortController`.
```

End with **Suggested order**: the three to five items to do first, with one reason for each. Put defects that a user can see first. Then put changes that make other findings unnecessary.
