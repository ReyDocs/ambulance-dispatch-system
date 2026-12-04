"""Group members: <MEMBERS>
Tests for the chaining HashTable.
"""

from core.hash_table import HashTable


def test_put_and_get_is_case_insensitive():
    table = HashTable()
    table.put("Agdao", {"population": 1})
    assert table.get("  agDAO ") == {"population": 1}
    assert len(table) == 1


def test_put_overwrites_existing_key():
    table = HashTable()
    table.put("Toril", 1)
    table.put("toril", 2)
    assert table.get("Toril") == 2
    assert len(table) == 1


def test_missing_key():
    table = HashTable()
    assert table.get("Nowhere") is None
    assert table.locate("Nowhere") is None


def test_collision_keys_share_a_bucket_with_chain_positions():
    # With 2 buckets, "a" (97) and "c" (99) both hash to bucket 1.
    table = HashTable(size=2)
    table.put("a", "first")
    table.put("c", "second")
    assert table.get("a") == "first"
    assert table.get("c") == "second"
    assert table.locate("a") == (1, 0)
    assert table.locate("c") == (1, 1)
    assert sorted(table.keys()) == ["a", "c"]
