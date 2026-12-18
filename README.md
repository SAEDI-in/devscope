# DevScope

Trace which Python modules might be affected by a code change without executing them.

A free, early-stage project from [SAEDI Labs](https://github.com/SAEDI-in). Python 3 and its standard library are all you need.

## Try it locally

Run this example in a fresh copy of the repository.

```sh
echo "value = 42" > core.py
echo "import core" > routes.py
python3 devscope.py core.py
```

The output lists routes one hop from core. The initial version looks at Python files in one directory.

## Contribute

1. Pick an [open issue](https://github.com/SAEDI-in/devscope/issues). Check the discussion for existing work and leave a comment about your approach.
2. Fork the project, create a branch in your fork and make a small change. Include a reproducible example or tests. Use sample data and keep secrets out of your branch.
3. Open a pull request against `SAEDI-in/devscope:main`. Write `Closes #123` in the description, replacing 123 with your issue number. Explain what changed and how to check it.
4. Respond to review comments. If you use SAEDI Labs, link the GitHub account that opened the PR to follow its status in your office.

Participation is free and voluntary. Contributions are under the [MIT licence](LICENSE).
