#!/usr/bin/env python3
"""Verify reviewed v2 blobs and export source to a new directory. No publication."""
import hashlib
import re
import subprocess
import sys
from pathlib import Path, PurePosixPath

RELEASE = Path(__file__).resolve().parent
BRANCH = "refs/remotes/origin/v2"


def git(repo, *args):
    return subprocess.check_output(["git", "-C", repo, *args])


def once(text, pattern, replacement):
    updated, count = re.subn(pattern, replacement, text)
    if count != 1:
        raise ValueError(f"release transform no longer matches exactly once: {pattern}")
    return updated


def sanitize(name, data):
    if name not in ("bank.mjs", "server.mjs", "public/app.js", "src/business-sources.mjs", "src/local-model-fixtures.mjs"):
        return data
    text = data.decode("utf-8")
    if name == "bank.mjs":
        text = once(text, r"(?m)^import \{ readFileSync \} from 'node:fs';\n", "")
        text = once(text, r"(?m)^const originalFixtures = .*;\n", "")
        text = once(text, r"(?m)^export const fixtures = .*;$", "export const fixtures = demoFixtures;")
    elif name == "server.mjs":
        text = once(text, r"(companies\?\.\[0\]\?\?)'\d+'", r"\g<1>'91001'")
    elif name == "public/app.js":
        text = once(text, r"(localStorage\.getItem\('saldo-client'\)\|\|)'\d+'", r"\g<1>'91001'")
        text = once(text, "Синтетические данные банка\\.", "Вымышленные демонстрационные данные Saldo.")
    elif name == "src/local-model-fixtures.mjs":
        text = once(text, r"(?m)^\s+id: \d+,$", "    id: 91003,")
        text = once(text, r"(?m)^\s+unp: '\d+',$", "    unp: '000091003',")
    else:
        text = once(
            text, r"(?m)^\s+sample:\[\{id:'[^']+',number:.*$",
            "    sample:[{id:'demo-invoice-1',number:'DEMO-1',party:'Демо-Упаковка',"
            "amount:295,due:'2026-12-13',status:'К оплате'},"
            "{id:'demo-invoice-2',number:'DEMO-2',party:'Демо-Аренда',"
            "amount:1150,due:'2026-12-05',status:'К оплате'}]},",
        )
    return text.encode("utf-8")


def main(repo, approved_sha, destination):
    sha = git(repo, "rev-parse", "--verify", f"{BRANCH}^{{commit}}").decode().strip()
    if sha != approved_sha:
        raise ValueError("the explicitly approved SHA does not equal origin/v2")
    tree = {}
    for item in git(repo, "ls-tree", "-rz", sha).split(b"\0"):
        if item:
            metadata, name = item.split(b"\t", 1)
            tree[name.decode()] = metadata.split()
    export = {}
    for line in (RELEASE / "reviewed.sha256").read_text().splitlines():
        expected, name = line.split("  ", 1)
        path = PurePosixPath(name)
        if (
            path.is_absolute() or ".." in path.parts or path.as_posix() != name
            or name in export or any(x.startswith(".") for x in path.parts)
        ):
            raise ValueError(f"invalid manifest path: {name}")
        mode, kind, oid = tree.get(name, (None, None, None))
        if mode != b"100644" or kind != b"blob":
            raise ValueError(f"reviewed regular file missing or changed type: {name}")
        data = git(repo, "cat-file", "blob", oid.decode())
        if hashlib.sha256(data).hexdigest() != expected:
            raise ValueError(f"not reviewed at requested revision: {name}")
        export[name] = sanitize(name, data)
    if not export:
        raise ValueError("manifest is empty")
    target = Path(destination)
    target.mkdir()  # Intentionally fails if the destination already exists.
    for name, data in export.items():
        path = target / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    (target / "RELEASE_SOURCE").write_text(f"branch=origin/v2\ncommit={sha}\n")
    print(f"Exported {len(export)} reviewed files from {sha} to {target}")


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit("Usage: python3 release/export.py SOURCE_GIT_DIR APPROVED_SHA NEW_DESTINATION")
    try:
        main(*sys.argv[1:])
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        sys.exit(str(error))
