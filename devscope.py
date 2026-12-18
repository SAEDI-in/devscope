"""DevScope • Find modules affected by a change in a flat Python project."""
import argparse
import ast
from collections import defaultdict
from pathlib import Path


def dependents(folder, module):
    graph = defaultdict(set)
    for path in folder.glob("*.py"):
        try:
            tree = ast.parse(path.read_text(encoding="utf-8"))
        except (SyntaxError, UnicodeError, OSError) as error:
            print("Skipping", path.name, error)
            continue
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                for alias in node.names:
                    graph[alias.name.split(".")[0]].add(path.stem)
            elif isinstance(node, ast.ImportFrom) and node.module:
                graph[node.module.split(".")[0]].add(path.stem)
    seen = {module}
    frontier = {module}
    while frontier:
        frontier = set().union(*(graph[item] for item in frontier)) - seen
        seen.update(frontier)
        if frontier:
            yield sorted(frontier)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path)
    target = parser.parse_args().file
    if not target.is_file():
        parser.error("Choose an existing Python file.")
    for depth, modules in enumerate(dependents(target.parent, target.stem), 1):
        print(f"{depth} hop(s):", ", ".join(modules))

# MIT License
# 
# Copyright (c) 2026 SAEDI Labs contributors
# 
# Permission is hereby granted, free of charge, to any person obtaining a copy
# of this software and associated documentation files (the "Software"), to deal
# in the Software without restriction, including without limitation the rights
# to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
# copies of the Software, and to permit persons to whom the Software is
# furnished to do so, subject to the following conditions:
# 
# The above copyright notice and this permission notice shall be included in all
# copies or substantial portions of the Software.
# 
# THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
# IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
# FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
# AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
# LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
# OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
# SOFTWARE.
