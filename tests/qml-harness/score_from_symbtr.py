"""Builds the harness's stand-in score from a SymbTr .txt score, written in one of the notation styles the tests use
(by calling tests/symbtr-input.mjs through Node, so the harness and the tests see the same notes)."""
import json, os, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))


def build_score(path, style, copies=1):
    js = os.path.join(HERE, "..", "dump-symbtr-score.mjs")
    out = subprocess.run(["node", js, path, style, str(copies)], capture_output=True, text=True, check=True).stdout
    return json.loads(out)
