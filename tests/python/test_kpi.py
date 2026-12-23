"""The experience KPI script runs on the built site and reports its primary metric."""
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts" / "hillclimb"))
import kpi as kpi_mod  # noqa: E402

REQUIRED = (
    "experience_gaps",
    "cards_without_cover",
    "repo_style_titles",
    "projects_without_own_social_card",
    "projects_without_structured_data",
    "images_without_size",
    "later_images_not_lazy",
    "pages_over_budget",
    "charts_without_title",
    "figures_without_alt",
    "gz_home",
    "gz_projects_index",
    "gz_case_study",
    "gz_technical_report",
    "gz_appendix",
    "gz_other_page",
    "gz_styles_css",
    "gz_site_js",
)


def test_alt_attr_ignores_data_alt_and_requires_real_alt():
    assert kpi_mod.ALT_ATTR.search('<img data-alt="cover">') is None
    assert kpi_mod.ALT_ATTR.search('<img alt="cover">').group(1) == "cover"
    assert kpi_mod.figures_without_alt('<main><img data-alt="cover"></main>') == 1
    assert kpi_mod.figures_without_alt('<main><img alt="cover"></main>') == 0
    assert (
        kpi_mod.figures_without_alt(
            '<main><figure><img alt="Same"><figcaption>Same</figcaption></figure></main>'
        )
        == 1
    )
    assert (
        kpi_mod.figures_without_alt(
            '<main><figure><img alt="A &quot;B&quot;">'
            '<figcaption>A "B"</figcaption></figure></main>'
        )
        == 1
    )
    assert (
        kpi_mod.figures_without_alt(
            '<main><figure><img alt="Different">'
            '<figcaption>A "B"</figcaption></figure></main>'
        )
        == 0
    )


def test_kpi_reports_the_primary_metric_and_no_missing_covers():
    out = subprocess.run(
        [sys.executable, str(ROOT / "scripts/hillclimb/kpi.py")],
        capture_output=True,
        text=True,
        check=True, encoding="utf-8"
    ).stdout
    metrics = dict(re.findall(r"METRIC (\w+)=(\d+)", out))
    assert out.startswith("METRIC experience_gaps=")
    for name in REQUIRED:
        assert name in metrics, f"missing METRIC {name}"
    assert metrics["cards_without_cover"] == "0"
    assert metrics["pages_over_budget"] == "0"
    assert metrics["charts_without_title"] == "0"
    assert metrics["figures_without_alt"] == "0"
    assert int(metrics["experience_gaps"]) == sum(
        int(metrics[k])
        for k in REQUIRED
        if k != "experience_gaps" and not k.startswith("gz_")
    )


def test_project_titles_are_not_repository_names():
    """The owner approved spaced display titles on 18 Dec 2026 (#121). Card headings, page headings and
    browser titles must not fall back to a hyphenated repository name such as Mailroom-Corpus-EDA."""
    docs = ROOT / "docs" / "projects"
    titles = [re.sub(r"<[^>]+>", "", t).strip() for t in
              re.findall(r"<h3[^>]*>\s*<a [^>]*>(.*?)</a>", (docs / "index.html").read_text(encoding="utf-8"), re.S)]
    for page in docs.rglob("*.html"):
        html = page.read_text(encoding="utf-8")
        h1 = re.search(r'<h1 class="page-title"[^>]*>(.*?)</h1>', html, re.S)
        if h1:
            titles.append(re.sub(r"<[^>]+>", "", h1.group(1)).split(":")[0].strip())
        titles.append(re.search(r"<title>(.*?)</title>", html, re.S).group(1).split(" — ")[0].split(":")[0].strip())
    assert len(titles) > 60
    assert [t for t in titles if kpi_mod.REPO_STYLE.match(t)] == []
