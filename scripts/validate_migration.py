from pathlib import Path
import sqlite3

root = Path(__file__).resolve().parents[1]
sql = (root / "drizzle" / "0000_initial.sql").read_text(encoding="utf-8")
db = sqlite3.connect(":memory:")
for statement in sql.split("--> statement-breakpoint"):
    statement = statement.strip()
    if statement:
        db.execute(statement)

tables = [row[0] for row in db.execute("select name from sqlite_master where type = 'table' order by name")]
indexes = [row[0] for row in db.execute("select name from sqlite_master where type = 'index' and name not like 'sqlite_%' order by name")]
expected = {
    "application_events",
    "applications",
    "candidate_profiles",
    "discovery_runs",
    "documents",
    "jobs",
    "tailorings",
}
missing = expected.difference(tables)
if missing:
    raise SystemExit(f"Missing tables: {sorted(missing)}")
if len(indexes) != 6:
    raise SystemExit(f"Expected 6 custom indexes, found {len(indexes)}: {indexes}")
print(f"migration ok: {len(tables)} tables, {len(indexes)} indexes")
