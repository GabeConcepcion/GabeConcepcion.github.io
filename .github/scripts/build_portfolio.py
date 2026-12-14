'''Build the public Markdown portfolio and link directory from site/index.html.'''
from pathlib import Path
from urllib.parse import urljoin

from bs4 import BeautifulSoup

site = Path(__file__).resolve().parents[2] / "site"
page = BeautifulSoup((site / "index.html").read_bytes(), "html.parser", from_encoding="utf-8")


def required(parent, selector):
    matches = parent.select(selector)
    if not matches:
        raise ValueError(f"Missing portfolio content for {selector}")
    return matches


def text(node):
    return " ".join(node.get_text(" ", strip=True).split()).rstrip(" ↗→")


def field(parent, selector):
    return text(required(parent, selector)[0])


base = required(page, 'link[rel="canonical"]')[0]["href"]


def link(label, href):
    return f"[{label}]({urljoin(base, href)})"


def anchor(node):
    return link(text(node), node["href"])


def bullets(items):
    return "\n".join(f"- {item}" for item in items)


name = "# " + field(page, "header h1")
focus = field(page, "header .subtitle")
profiles = [link("Portfolio", base)] + [
    anchor(a) for a in required(page, "header nav a[href^=https]")
]
markdown = [name, focus, " · ".join(profiles), field(page, "header p"),
            "## Education and certifications"]
for item in required(page, ".credential"):
    markdown.append(f"**{field(item, '.credential-label')}** — {field(item, 'strong')}. "
                    + field(item, ".credential-detail"))


directory = [name, "> " + focus + ". " + field(page, "header p"), "## Profile",
             bullets([link("Portfolio in Markdown", required(page, 'link[type="text/markdown"]')[0]["href"])]
                     + profiles)]

# Follow the order of the static page. Ignore simulator controls and live stats.
for item in required(page, "main h2, main a.card, main article.card, .report-index, .skill-card"):
    if item.name == "h2":
        markdown.append("## " + text(item))
        directory.append("## " + text(item))
    elif item.name == "a" and "card" in item["class"]:
        report = link(field(item, ".card-title"), item["href"])
        markdown.extend(["### " + report, *map(text, required(item, "p"))])
        directory.append("- " + report + " — " + field(item, "p"))
    elif item.name == "article":
        title = field(item, "h3")
        markdown.extend(["### " + title, *map(text, required(item, ":scope > p"))])
        directory.append("- " + link(title, "#" + item["id"]) + " — " + field(item, "p"))
        if item.get("id") == "kinematics-project":
            study = required(item, "#goalie-case-study")[0]
            links = [link("Engineering case study", "#" + study["id"]),
                     link("Staged replay", "#" + item["id"]),
                     link("Interactive simulator", "simulator/")]
            demo = field(item, ".demo-context p")
            directory.append(bullets(links) + " — " + demo)
            markdown.extend([field(item, "aside"), " · ".join(links),
                             field(item, "#replay p"), demo, "#### System architecture",
                             bullets(text(x) for x in required(study, "figure li")),
                             field(study, ".loop-return"),
                             bullets(field(x, "dt") + " — " + field(x, "dd")
                                     for x in required(study, ".system-metrics > div"))])
            for block in required(study, "h4, p"):
                markdown.append(("#### " if block.name == "h4" else "") + text(block))
            markdown.append("Tools — " + ", ".join(map(text, required(item, ".goalie-tools span"))))
    elif item.name == "a":
        markdown.append(anchor(item))
        directory.append("- " + anchor(item))
    else:
        skills = field(item, ".skill-title") + " — " + ", ".join(map(text, required(item, ".tag")))
        markdown.append("- " + skills)
        directory.append("- " + skills)

# Reject incomplete builds if the page structure changes.
for selector in ("#kinematics-project", ".infra-card", ".report-card", ".skill-card"):
    required(page, "main " + selector)
for filename, blocks in (("index.md", markdown), ("llms.txt", directory)):
    lines = []
    for block in blocks:
        if lines and not (block.startswith("- ") and lines[-1].startswith("- ")):
            lines.append("")
        lines.append(block)
    output = "\n".join(lines) + "\n"
    (site / filename).write_bytes(output.encode("utf-8"))
    print(f"Generated {filename} ({len(output)} characters)")
