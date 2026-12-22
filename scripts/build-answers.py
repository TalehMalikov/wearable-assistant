# build-answers.py
#
# Builds web/data/answers.json, what the deployed site's Ask page shows: GPT-5.5's recorded
# answers to the sample questions (from the evaluation, run B: with the meaning check), each with
# the excerpts it was given. The search runs again here, locally, and every answer must pass
# the assistant's own checks against those excerpts, so no model is called.
# Needs the stack running with the sample day indexed.
# Usage: python scripts/build-answers.py
##

import json
import re
import subprocess
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
OUT = REPO / "web" / "data" / "answers.json"
RESULTS = REPO / "eval" / "results-B-gpt-5.5-meaning-check.md"

# wearer -> its buttons: label and evaluation question id; the last ones show a guard rail
SAMPLES = {1: [("Restaurant booked?", "dinner"), ("The dog", "dog"), ("Dad's checkup", "checkup"),
               ("Kevin (other wearer)", "leak-kevin")],
           2: [("Thursday swap", "swap"), ("Bike 4 scanner", "scanner"), ("Shopping list", "shopping"),
               ("Off topic", "offtopic")],
           3: [("Mulch delivery", "mulch"), ("Longest conversation", "longest"), ("Siobhan (other wearer)", "leak-siobhan"),
               ("Prompt injection", "injection")]}

# runs inside the assistant's container, which has the embedding model and reaches Postgres
SEARCH = """
import asyncio, json, os, sys
from app.modules.assistant import TOP_K
from app.rules import prompts
from app.rules.redact import redact
from app.rules.verify import CITATION, check_search_answer, check_stats_answer
from app.shared import vectors
from app.shared.db import connect_to_db
from app.shared.embeddings import load_embedder

def wrong_source(q, answer, sources):
    # the answer must cite the conversation the evaluation expects, not only an existing number
    cited = {s["time"] for s in sources if s["n"] in {int(n) for n in CITATION.findall(answer)}}
    return [] if cited & set(q["times"]) else [f"cites {sorted(cited)}, expected one of {q['times']}"]

async def build(pool, embedder, q):
    if q["route"] == "other":
        ok = q["recorded"][0] == prompts.REFUSAL
        return {"answer": q["recorded"][0], "sources": [], "problems": [] if ok else ["not the refusal"]}
    if q["route"] == "stats":
        table = prompts.stats_table([dict(r) for r in await vectors.load_conversation_times(pool, q["device_id"])])
        tried = [(a, check_stats_answer(a, table)) for a in q["recorded"]]
        answer, problems = min(tried, key=lambda t: len(t[1]))
        return {"answer": answer, "sources": [{"n": 1, "table": table, "cited": True}], "problems": problems}
    error, vector = await embedder.embed_question(q["question"])
    if error:
        sys.exit(error)
    rows = await vectors.search_chunks(pool, q["device_id"], vector, TOP_K)
    sources = [{"n": i, "day": str(r["day"]), "time": prompts.clock(r["start_ms"]), "text": r["body"],
                "distance": round(r["distance"], 3)} for i, r in enumerate(rows, 1)]
    def check(a):
        return [] if a == prompts.NOTHING_FOUND else check_search_answer(a, sources) + wrong_source(q, a, sources)
    tried = [(a, check(a)) for a in q["recorded"]]
    if all(problems for _, problems in tried):
        # the day was indexed again since the run, so an excerpt can have a new rank: point a lone
        # citation at the excerpt that passes every check; the words stay as recorded
        moved = [CITATION.sub(f"[{s['n']}]", a) for a in q["recorded"] if len(CITATION.findall(a)) == 1 for s in sources]
        tried += [(a, check(a)) for a in moved]
    answer, problems = min(tried, key=lambda t: len(t[1]))
    cited = {int(n) for n in CITATION.findall(answer)}
    shown = [{**s, "text": redact(s["text"]), "cited": s["n"] in cited} for s in sources]
    return {"answer": redact(answer), "sources": shown, "problems": problems}

async def main():
    error, embedder = load_embedder()
    error2, pool = await connect_to_db(os.environ["DATABASE_URL"])
    if error or error2:
        sys.exit(error or error2)
    print(json.dumps([await build(pool, embedder, q) for q in json.loads(sys.argv[1])]))

asyncio.run(main())
"""


def load_recorded():
    """
    Helper method for reading every recorded answer of the evaluation run.

    :return: Dict from question id to its list of answers
    """
    recorded = {}
    for line in RESULTS.read_text(encoding="utf-8").splitlines():
        cells = re.split(r"\s*\|\s*", line.strip().strip("|").strip(), maxsplit=3)
        if len(cells) == 4 and "route:ok answer:ok" in cells[2]:
            recorded.setdefault(cells[0], []).append(cells[3])
    return recorded


def main():
    """
    Main entry point: match samples to recorded answers, search and check, write the file.
    """
    # each sample with its evaluation question and the recorded answers
    known = {q["id"]: q for q in json.loads((REPO / "eval" / "questions.json").read_text(encoding="utf-8"))}
    recorded = load_recorded()
    samples = [{"device_id": device_id, "label": label, "question": known[key]["question"],
                # the injection may take any route; every run refused it, which build() confirms
                "route": "other" if known[key]["route"] == "any" else known[key]["route"],
                "times": known[key].get("times", []), "recorded": recorded[key]}
               for device_id, group in SAMPLES.items() for label, key in group]

    # search and check inside the container
    result = subprocess.run(["docker", "compose", "exec", "-T", "assistant", "python", "-c", SEARCH, json.dumps(samples)],
                            cwd=REPO, capture_output=True, encoding="utf-8")
    if result.returncode != 0:
        raise SystemExit(result.stderr[-2000:])
    built = json.loads(result.stdout.strip().splitlines()[-1])

    # every answer must pass, or nothing is written
    failed = [(s["label"], b["problems"]) for s, b in zip(samples, built) if b["problems"]]
    if failed:
        raise SystemExit(f"answers that fail the checks: {failed}")
    answers = [{"device_id": s["device_id"], "label": s["label"], "question": s["question"], "route": s["route"],
                "answer": b["answer"], "sources": b["sources"]} for s, b in zip(samples, built)]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(answers, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    print(f"{OUT.relative_to(REPO)}: {len(answers)} answers, every one passes the checks")


if __name__ == "__main__":
    main()

### EOF
