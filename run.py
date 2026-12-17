"""Command-line entry point.

    python run.py collect   # fetch schedules and 1-year running history into data/train_eta.db
    python run.py build     # clean, train ETA models, test hypotheses, render outputs
    python run.py all       # collect then build
"""

import sys


def main(argv: list[str]) -> int:
    command = argv[1] if len(argv) > 1 else "all"
    if command not in {"collect", "build", "all"}:
        print(__doc__)
        return 2

    if command in {"collect", "all"}:
        from train_eta.collect import collect

        print("Collecting schedules and running history...")
        print(collect())

    if command in {"build", "all"}:
        from train_eta.pipeline import build

        build()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
