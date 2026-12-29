"""The project-version check: release parsing, page sources, and its pass/fail rules (no network)."""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts" / "build"))
import check_versions as cv  # noqa: E402


def test_latest_release_takes_the_highest_semver_tag_only():
    assert cv.latest_release(["v0.9.1", "v0.10.0", "v0.9.0", "pre-pr162-2026-10-23"]) == "0.10.0"
    assert cv.latest_release(["archive/bench", "v0.5.0", "v0.2.0"]) == "0.5.0"
    assert cv.latest_release(["v0.01", "v0.19", "v0.1.9", "v0.0.1"]) == "0.1.9"  # two-part tags are not releases
    assert cv.latest_release(["1.0.1", "v1.0.0"]) == "1.0.1"
    assert cv.latest_release(["snapshot", "v1.0.0-rc1"]) is None


def test_reads_the_code_tab_and_version_tags_from_page_source():
    qmd = ("::: {.project-nav}\n[Case study](x.qmd){aria-current=\"page\"} "
           "[Code](https://github.com/Owner/Repo/tree/abc) [Memo](https://github.com/Other/Thing)\n:::\n\n"
           "# X\n\n[Core complete]{.tag .status} [Version 1.2.3]{.tag .status} [Go]{.tag}\n")
    assert cv.code_repo(qmd) == "https://github.com/Owner/Repo"
    assert cv.shown_versions(qmd) == ["1.2.3"]


def test_card_for_finds_only_the_card_linking_the_slug():
    index = ("::: {.card cover=\"a\"}\n### [A](a.qmd)\n[Version 1.0.0]{.tag .status}\n:::\n\n"
             "::: {.card cover=\"b\"}\n### [B](b.qmd)\n[Python]{.tag}\n:::\n")
    assert cv.shown_versions(cv.card_for(index, "a")) == ["1.0.0"]
    assert cv.shown_versions(cv.card_for(index, "b")) == []


def test_manifest_version_prefers_package_json_then_pyproject_project_table():
    assert cv.manifest_version({"package.json": '{"name": "x", "version": "0.1.0"}'}) == "0.1.0"
    assert cv.manifest_version({"pyproject.toml": '[tool.x]\nversion = "9"\n[project]\nname = "x"\nversion = "0.4.2"\n'}) == "0.4.2"
    assert cv.manifest_version({}) is None


def test_every_project_on_the_site_passes_against_recorded_release_tags():
    """Offline replay of the live check with the tags seen on 1 December 2026 (psych755-jjb on 15 December;
    wave-laboratory, insurance-sql and Mailroom-Corpus-EDA on 17 December; mailroom-ml and LLM_Viz on 18 December;
    telematics-risk on 22 December; MapReduce-Reloaded, claims-desk-mcp, aeroglobe and bubble-tracker on 28 December)."""
    tags = {
        "LLM-Mailroom-Services/Digital-Mailroom": ["v0.9.1", "v0.10.0"], "Exios66/LLM_Personas": ["v0.0.4"],
        "Exios66/mailroom-reloaded": ["v0.4.2"], "Exios66/MapReduce-Reloaded": ["v0.5.0", "v0.6.0"],
        "Exios66/truth-deception-architecture": ["v0.1.9", "v0.19"], "Exios66/psych755-jjb": ["v1.0.0", "v1.0.1"],
        "Exios66/RVL-CDIP-Classifier": ["v1.0.1"], "Exios66/wave-laboratory": ["v0.2.0", "v0.3.0"],
        "Exios66/Mailroom-Corpus-EDA": ["v9.3.1"],
        "Exios66/telematics-risk": ["v1.0.0", "v1.1.0"], "Exios66/insurance-sql": ["v0.1.0"],
        "LLM-Mailroom-Services/mailroom-ml": ["v0.3.0", "v0.3.1"], "Exios66/LLM_Viz": ["v1.0.0"],
        "Exios66/claims-desk-mcp": ["prereg-v1", "v1.0.0"], "Exios66/aeroglobe": ["v1.0.0"],
        "Exios66/bubble-tracker": ["v1.0.0"],
    }
    def tags_of(url):
        return tags.get(url.removeprefix("https://github.com/"), [])
    rows, problems = cv.check(tags_of=tags_of, manifest_of=lambda url: "0.1.0")
    assert problems == []
    assert len(rows) >= 15


def test_a_newer_release_or_a_missing_tag_fails():
    def newer(url):
        return ["v0.7.0"] if url.endswith("/MapReduce-Reloaded") else []
    _, problems = cv.check(slugs={"mapreduce-reloaded"}, tags_of=newer, manifest_of=lambda url: None)
    assert any("newest release" in p and "0.7.0" in p for p in problems)
    def released(url):
        return ["v2.0.0"]
    # Crypto Signal Research has no release and shows no version (AeroGlobe did until its 1.0.0 tag was added)
    _, problems = cv.check(slugs={"crypto-signal-research"}, tags_of=released, manifest_of=lambda url: None)
    assert any("shows no version" in p for p in problems)
    # A featured project behind its release fails on the case study and both cards
    _, problems = cv.check(slugs={"neuron-atlas"}, tags_of=released, manifest_of=lambda url: None)
    assert sorted(p.split(" shows ")[0] for p in problems) == [
        "neuron-atlas: case study", "neuron-atlas: home page card", "neuron-atlas: projects card"]


def test_a_featured_project_shows_its_version_on_the_home_page_card(monkeypatch, tmp_path):
    """Telematics is featured on the home page, so its home card must carry the release too."""
    home = cv.HOME.read_text(encoding="utf-8")
    assert "[Version 1.1.0]{.tag .status}" in cv.card_for(home, "projects/telematics-risk")
    stripped = tmp_path / "index.qmd"
    stripped.write_text(home.replace("[Version 1.1.0]{.tag .status} ", "").replace("[Version 1.1.0]{.tag .status}", ""))
    monkeypatch.setattr(cv, "HOME", stripped)
    _, problems = cv.check(slugs={"telematics-risk"}, tags_of=lambda url: ["v1.1.0"], manifest_of=lambda url: None)
    assert problems == ["telematics-risk: home page card shows no version; newest release of "
                        "https://github.com/Exios66/telematics-risk is 1.1.0"]
