# 0003: Own hash table with separate chaining and a prime size

Status: accepted (2026-12-02)

## Decision
- Key: node name normalised (trimmed, lower-cased).
- Hash: polynomial rolling hash, `h = (h * 131 + ord(ch)) mod 31` over the characters.
- Table size: 31 (prime). The base must not be a multiple of the size, or the hash collapses to the last character.
- Collisions: separate chaining (a linked list per bucket, our own node class).
- Lookup returns the record plus `bucket` and `chain_position`, shown in the UI to show collision handling.

## Why
With ~22 keys in 31 buckets, collisions really happen, so collision handling can be seen in the demo. Chaining is the simplest scheme to explain and never fills up.

## Use inside the program
Dispatch reads each hospital's `level` from the hash table to decide whether it qualifies for the incident's severity, so the table serves a purpose beyond the search box.
