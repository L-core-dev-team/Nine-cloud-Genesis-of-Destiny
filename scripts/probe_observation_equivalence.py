#!/usr/bin/env python3
"""Exact, finite research probe; not a product sampler or runtime security test."""

from collections import Counter
from dataclasses import dataclass
from fractions import Fraction
from hashlib import sha256
from math import lcm
from pathlib import Path
import json


ROOT = Path(__file__).resolve().parents[1]
FIXTURE = ROOT / "examples/fate-fixture.json"
SWORD = "sandbox-river-sword"
PROBE_FACT = "probe:old-sect-trace"
MAX_ATOMS = 10_000


def require(condition, message):
    if not condition:
        raise AssertionError(message)


@dataclass(frozen=True)
class World:
    old_sect_trace_exists: bool
    observation_authorized: bool = False


@dataclass(frozen=True)
class PublicView:
    # None = unknown. False = an explicitly disclosed negative finding.
    known_trace: bool | None


def public_view(world):
    return PublicView(
        world.old_sect_trace_exists if world.observation_authorized else None
    )


def load_pool():
    raw = FIXTURE.read_bytes()
    fixture = json.loads(raw)
    require(fixture["fixtureOnly"] is True, "Expected a synthetic fixture")
    require(fixture["canonStatus"] == "NON_CANON_SANDBOX", "Not a Canon experiment")
    require(fixture["pool"]["currency"] == "NONE", "Only the free fixture is in scope")
    entries = tuple((row["id"], row["weight"]) for row in fixture["pool"]["entries"])
    require(len({key for key, _ in entries}) == len(entries), "Duplicate entries")
    require(all(type(weight) is int and weight >= 0 for _, weight in entries), "Invalid weights")
    require(sum(weight for _, weight in entries) > 0, "Empty fixture")
    require(any(key == SWORD and weight > 0 for key, weight in entries), "Probe target missing")
    require(any(key != SWORD and weight > 0 for key, weight in entries), "Control entry missing")
    return raw, entries


def secret_filtered_pool(world, entries):
    """Intentionally wrong: a hidden truth changes publicly observable rewards."""
    return tuple(
        (key, weight) for key, weight in entries
        if key != SWORD or world.old_sect_trace_exists
    )


def public_condition_pool(view, entries):
    """Candidate: an unknown outcome may offer investigation, never a guarantee."""
    return tuple(
        (key, weight) for key, weight in entries
        if key != SWORD or view.known_trace is not False
    )


def sample_at_atom(entries, atom, atom_count):
    """Use a common finite random tape for exact enumeration, not a real RNG.

    Each ticket in [0, W) has atom_count / W equally likely preimages. This
    requires a common atom_count divisible by both compared pool totals.
    """
    total = sum(weight for _, weight in entries)
    require(total > 0 and atom_count % total == 0, "Invalid finite sample space")
    require(0 <= atom < atom_count, "Atom out of bounds")
    ticket = atom // (atom_count // total)
    cumulative = 0
    for key, weight in entries:
        cumulative += weight
        if ticket < cumulative:
            return key
    raise AssertionError("Unreachable ticket")


def compare(left_pool, right_pool):
    left_total = sum(weight for _, weight in left_pool)
    right_total = sum(weight for _, weight in right_pool)
    require(left_total > 0 and right_total > 0, "This probe models nonempty pools")
    atoms = lcm(left_total, right_total)
    require(atoms <= MAX_ATOMS, "Fixture too large for this exact probe")
    left_counts, right_counts = Counter(), Counter()
    mismatches = []
    for seed_atom in range(atoms):
        left = sample_at_atom(left_pool, seed_atom, atoms)
        right = sample_at_atom(right_pool, seed_atom, atoms)
        left_counts[left] += 1
        right_counts[right] += 1
        if left != right:
            mismatches.append({"seed_atom": seed_atom, "left": left, "right": right})
    outcomes = sorted(left_counts.keys() | right_counts.keys())
    left_probability = {key: Fraction(left_counts[key], atoms) for key in outcomes}
    right_probability = {key: Fraction(right_counts[key], atoms) for key in outcomes}
    distance = sum(abs(left_probability[key] - right_probability[key]) for key in outcomes) / 2
    return {
        "finite_seed_atoms": atoms,
        "left_distribution": {key: str(value) for key, value in left_probability.items()},
        "right_distribution": {key: str(value) for key, value in right_probability.items()},
        "total_variation_distance": str(distance),
        "same_seed_mismatch_count": len(mismatches),
        "first_witness": mismatches[0] if mismatches else None,
    }


def run():
    raw, entries = load_pool()
    hidden_yes, hidden_no = World(True), World(False)
    require(public_view(hidden_yes) == public_view(hidden_no), "Control worlds must look identical")

    unsafe = compare(secret_filtered_pool(hidden_yes, entries), secret_filtered_pool(hidden_no, entries))
    require(Fraction(unsafe["total_variation_distance"]) > 0, "Negative control was not detected")
    require(unsafe["same_seed_mismatch_count"] > 0, "Negative control lacks a witness")

    safe = compare(public_condition_pool(public_view(hidden_yes), entries),
                   public_condition_pool(public_view(hidden_no), entries))
    require(safe["total_variation_distance"] == "0", "Candidate leaks through the modeled reward")
    require(safe["same_seed_mismatch_count"] == 0, "Identical public input changed a coupled result")
    require(public_condition_pool(PublicView(None), entries) == entries,
            "Unknown must not be treated as an observed negative")

    observed_yes, observed_no = World(True, True), World(False, True)
    require(public_view(observed_yes) != public_view(observed_no), "Disclosure must change the view")
    disclosed = compare(public_condition_pool(public_view(observed_yes), entries),
                        public_condition_pool(public_view(observed_no), entries))
    require(Fraction(disclosed["total_variation_distance"]) > 0,
            "Control must permit a difference after authorized disclosure")

    return {
        "experiment": "r01-observation-equivalence",
        "status": "PASS_RESEARCH_PROBE_ONLY",
        "source_fixture": "examples/fate-fixture.json",
        "source_fixture_sha256": sha256(raw).hexdigest(),
        "synthetic_disclosure_fact": PROBE_FACT,
        "observable": "one free opportunity definition ID",
        "randomness_model": "exhaustive uniform finite seed atoms; no PRNG or CSPRNG calls",
        "cases": {
            "negative_control_secret_filter": {"same_public_view": True, **unsafe},
            "candidate_public_projection": {"same_public_view": True, **safe},
            "authorized_disclosure": {"same_public_view": False, **disclosed},
        },
        "not_proven": [
            "any existing production or candidate runtime is vulnerable or fixed",
            "CSPRNG quality, transaction durability, concurrent grants, or cross-save isolation",
            "timing, rejection counts, error codes, logs, resonance lists, text, or image noninterference",
            "multi-turn traces, adaptive requests, gameplay quality, or player understanding",
        ],
    }


if __name__ == "__main__":
    print(json.dumps(run(), ensure_ascii=False, indent=2))
