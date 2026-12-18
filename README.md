# DevScope

Trace a change through a codebase and build a pull request checklist.

**[Open DevScope in your browser](https://saedi.in/labs/devscope/)** · [Find an issue](https://github.com/SAEDI-in/devscope/issues)

![DevScope browser interface](preview.png)

## [Phase 1 walkthrough](https://saedi.in/labs/devscope/#review)

Choose **Build PR checklist**. With only db.ts selected in the Campus API example, inspect the six potentially affected files and the suggested test. Select several files or paste paths relative to the folder, one per line. Download the Markdown checklist. Close the dialog and choose **Open folder** to analyse your own project.

Files stay in memory. The checklist contains paths, including unmatched inputs. Review before sharing. Test suggestions use filenames and import paths. No tests run automatically. Static matching covers common JS, TS and Python imports. Aliases, computed imports, strings and comments can cause missed or extra links. The diagram shows up to 80 modules. The report covers the full graph. Use up to 500 files totalling 12 MB.

No account, installation, paid service or external API is required. To use it offline, choose **Code → Download ZIP**, extract the folder and open **index.html**. Browser storage for a local file may behave differently from the hosted app.

## Your first contribution

[Issue #1 · Explain isolated modules in the graph](https://github.com/SAEDI-in/devscope/issues/1)

Select server.ts in Affected files and then switch to Imports. Why does only one view show neighbours? Sketch a clearer empty state and check it on a phone.

A test report with steps and expected results or a proposed design is welcome in the issue discussion. Check whether someone is working on it before starting. If it is closed, choose another open issue.

## Where this could go

Resolve project aliases, show unresolved imports and compare two versions of a dependency graph before a pull request is merged. These are possible next steps. Use GitHub issues to suggest priorities.

## Submit a change

1. Pick an issue, check the discussion and describe your approach.
2. Fork this repository and make a branch. You can use GitHub’s web editor. For a local preview, open index.html in your browser.
3. Test the change on a small screen and a desktop. Add a regression test for changes to the core logic.
4. Open a pull request against `SAEDI-in/devscope:main`. Explain what changed, include verification steps and add `Closes #123` with the actual issue number. Use sample data in screenshots.

The interface is in index.html, base.css and style.css. The browser interactions are in app.js. The graph.js file handles import resolution, multi-file impact analysis and Markdown generation. The shared browser helpers are in ui.js. The optional developer tests use Node’s built-in test runner with `node --test tests/core.test.cjs`.

This free [SAEDI Labs](https://saedi.in/labs) project is licensed under [MIT](LICENSE).
