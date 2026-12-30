from pathlib import Path
import json
root=Path("src/data")
assert not (root/"draft/mlb").exists() and not (root/"draft/expansion-index/mlb.json").exists() and not (root/"gm/mlb-index.json").exists()
for league,total in [("nfl",29872),("nba",9886),("nhl",13320)]:
    docs=[json.loads(f.read_text(encoding="utf-8-sig")) for f in (root/"draft"/league).glob("*.json")]
    picks=[p for d in docs for p in d["picks"]]
    assert len(picks)==total and len({p["selectionId"] for p in picks})==total, league
    assert all(p.get("analysis") and p.get("sources") for p in picks), league
    assert all(not any(p.get(k) is not None for k in ("drAV","expected","recentStats","minutes","points","sourceDependencies","careerTeams","pfrId","nhlId","pickReview")) for p in picks), league
    print(league,len(picks),"editorial selections; raw career statistical tables omitted")
print("PASS: permitted sports and source attribution")
