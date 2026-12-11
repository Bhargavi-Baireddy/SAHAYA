import json
from pathlib import Path


def test_translation_catalog_has_six_complete_unique_columns():
    path = Path(__file__).resolve().parents[1] / 'app' / 'static' / 'locales.json'
    rows = json.loads(path.read_text(encoding='utf-8'))['rows']
    assert len(rows) >= 400
    assert len({row[0] for row in rows}) == len(rows)
    assert all(len(row) == 6 and all(isinstance(v, str) and v.strip() for v in row) for row in rows)
    keys = {row[0] for row in rows}
    assert {'Ghat Resources & Wheelchair Inventory', 'Inventory history', 'Under maintenance', 'Assigned quantity'} <= keys
