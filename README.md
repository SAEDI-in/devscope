# DevScope

Explore how a code change could affect other files.

**[Open DevScope in your browser](https://saedi-in.github.io/devscope/)** · [Find an issue](https://github.com/SAEDI-in/devscope/issues)

![DevScope browser interface](preview.png)

## Try it

Select a module in the example graph. Switch between Affected files and Imports. Click a node to trace a different file or open a local project folder. Export the report as JSON.

Files stay in memory. Static matching covers common JS, TS and Python imports. Aliases, computed imports, strings and comments can cause missed or extra links. The diagram displays the first 80 reachable modules along shortest paths. The report includes the full graph. Use up to 500 files totalling 12 MB.

No account, installation, paid service or external API is required. To use it offline, choose **Code → Download ZIP**, extract the folder and open **index.html**. Browser storage for a local file may behave differently from the hosted app.

## Contribute

1. Pick an issue, check the discussion and describe your approach.
2. Fork this repository and make a branch. You can use GitHub’s web editor. For a local preview, open index.html in your browser.
3. Test the change on a small screen and a desktop. Add a regression test for changes to the core logic.
4. Open a pull request against `SAEDI-in/devscope:main`. Explain what changed, include verification steps and add `Closes #123` with the actual issue number. Use sample data in screenshots.

The interface is in index.html, base.css and style.css. The browser interactions are in app.js. The graph.js file handles import resolution, reverse edges and shortest paths. The shared browser helpers are in ui.js. The optional developer tests use Node’s built-in test runner with `node --test tests/core.test.cjs`.

This free [SAEDI Labs](https://github.com/SAEDI-in) project is licensed under [MIT](LICENSE).
