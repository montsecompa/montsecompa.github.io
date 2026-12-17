"""Co-authorship network built from the publication list in data.js.

build.py calls write_network_js(), which writes network.js for the Network page.
Needs networkx (pip install networkx).
"""
import json, os, re, collections
import networkx as nx

ME = "Compa, M."
# Name variants that refer to the same person; extend if a new spelling appears.
ALIASES = {"Ripollès, V.": "Ripolles, V.", "Sole, M.": "Solé, M.", "Ríos-Fuster, B.": "Rios-Fuster, B."}


def read_pubs(here):
    s = open(os.path.join(here, "data.js"), encoding="utf-8").read()
    a = s.index("const PUBS = [") + len("const PUBS = ")
    b = s.index("\n];", a) + 2
    return json.loads(s[a:b])


def authors_of(field):
    out = []
    for part in field.split(".,"):
        name = part.strip().rstrip(".").strip()
        if not name or name.startswith("...") or name.lower().startswith("et al"):
            continue
        name = name.lstrip(". ").strip() + "."
        name = ALIASES.get(name, name)
        if name not in out:
            out.append(name)
    return out


def build(here):
    pubs = read_pubs(here)
    papers_with_me = collections.Counter()
    first_year = {}
    themes = collections.defaultdict(collections.Counter)
    edges = collections.Counter()
    edge_year = {}
    team_sizes = []
    for year, theme, _t, auth, *_ in pubs:
        names = authors_of(auth)
        team_sizes.append(len(names))
        co = [n for n in names if n != ME]
        for n in co:
            papers_with_me[n] += 1
            first_year[n] = min(first_year.get(n, 9999), year)
            themes[n][theme] += 1
        for i in range(len(co)):
            for j in range(i + 1, len(co)):
                k = tuple(sorted((co[i], co[j])))
                edges[k] += 1
                edge_year[k] = min(edge_year.get(k, 9999), year)

    G = nx.Graph()
    for n in papers_with_me:
        G.add_node(n)
    for (a, b), w in edges.items():
        G.add_edge(a, b, weight=w)

    groups = nx.community.louvain_communities(G, weight="weight", seed=4, resolution=1.0)
    groups = sorted(groups, key=lambda g: -sum(papers_with_me[n] for n in g))
    group_of = {n: i for i, g in enumerate(groups) for n in g}
    modularity = nx.community.modularity(G, groups, weight="weight")

    # Layout, in the page's drawing units (1000 x 640, 48 margin): the largest connected
    # part fills the left, smaller separate parts are stacked on the right, then circles
    # are nudged apart so none overlap.
    import math
    W, Hh, M = 1000, 640, 48
    rad = {n: 3 + math.sqrt(papers_with_me[n]) * 3.1 for n in G}
    H = nx.Graph()
    H.add_nodes_from(G.nodes)
    for a, b, d in G.edges(data=True):
        H.add_edge(a, b, weight=1 + 0.5 * (d["weight"] - 1))
    comps = sorted(nx.connected_components(H), key=len, reverse=True)
    pos = {}
    def place(nodes, x0, y0, x1, y1, seed):
        sub = H.subgraph(nodes)
        k = 1.6 / math.sqrt(max(len(nodes), 1))
        p = nx.spring_layout(sub, weight="weight", seed=seed, k=k, iterations=600) if len(nodes) > 1 else {next(iter(nodes)): (0.0, 0.0)}
        xs = [v[0] for v in p.values()]; ys = [v[1] for v in p.values()]
        sx = (max(xs) - min(xs)) or 1; sy = (max(ys) - min(ys)) or 1
        for n, (x, y) in p.items():
            pos[n] = [x0 + (x - min(xs)) / sx * (x1 - x0), y0 + (y - min(ys)) / sy * (y1 - y0)]
    split = M + (W - 2 * M) * 0.76
    place(comps[0], M + 20, M, split - 30, Hh - M, 11)
    rest = comps[1:]
    total = sum(len(c) for c in rest) or 1
    y = M
    for i, c in enumerate(rest):
        h = (Hh - 2 * M) * len(c) / total
        place(c, split + 20, y + 10, W - M - 10, y + h - 10, 20 + i)
        y += h
    nodes_list = list(G.nodes)
    for _ in range(300):
        moved = False
        for i in range(len(nodes_list)):
            for j in range(i + 1, len(nodes_list)):
                a, b = nodes_list[i], nodes_list[j]
                dx = pos[b][0] - pos[a][0]; dy = pos[b][1] - pos[a][1]
                d = math.hypot(dx, dy) or 0.01
                need = rad[a] + rad[b] + 3
                if d < need:
                    push = (need - d) / 2
                    ux, uy = dx / d, dy / d
                    pos[a][0] -= ux * push; pos[a][1] -= uy * push
                    pos[b][0] += ux * push; pos[b][1] += uy * push
                    moved = True
        for n in nodes_list:
            pos[n][0] = min(W - M + 20, max(M - 20, pos[n][0])); pos[n][1] = min(Hh - M + 20, max(M - 20, pos[n][1]))
        if not moved:
            break
    def nx_(n): return round((pos[n][0] - M) / (W - 2 * M), 4)
    def ny_(n): return round(1 - (pos[n][1] - M) / (Hh - 2 * M), 4)

    order = sorted(G.nodes, key=lambda n: (-papers_with_me[n], n))
    idx = {n: i for i, n in enumerate(order)}
    nodes = []
    for n in order:
        th = themes[n].most_common()
        # ties go to the theme with more papers overall, which is stable
        nodes.append({"n": n, "p": papers_with_me[n], "y": first_year[n], "t": th[0][0],
                      "g": group_of[n], "x": nx_(n), "v": ny_(n)})
    links = [[idx[a], idx[b], w, edge_year[(a, b)]] for (a, b), w in sorted(edges.items(), key=lambda e: e[1])]

    years = sorted({p[0] for p in pubs})
    new_per_year = {y: sum(1 for n in first_year if first_year[n] == y) for y in years}
    papers_per_year = collections.Counter(p[0] for p in pubs)

    out_groups = []
    for i, g in enumerate(groups):
        members = sorted(g, key=lambda n: (-papers_with_me[n], n))
        gp = {k for k, p in enumerate(pubs) if any(m in authors_of(p[3]) for m in g)}
        out_groups.append({"i": i, "size": len(g), "lead": members[:4], "papers": len(gp)})

    return {
        "nodes": nodes, "links": links, "groups": out_groups,
        "stats": {"papers": len(pubs), "coauthors": len(nodes),
                  "repeat": sum(1 for n in papers_with_me if papers_with_me[n] >= 2),
                  "team": round(sum(team_sizes) / len(team_sizes), 1),
                  "groups": sum(1 for g in out_groups if g["papers"] >= 2),
                  "modularity": round(modularity, 2), "density": round(nx.density(G), 3)},
        "years": [[y, new_per_year[y], papers_per_year[y]] for y in years],
    }


def write_network_js(here):
    data = build(here)
    with open(os.path.join(here, "network.js"), "w", encoding="utf-8") as f:
        f.write("// Generated by build.py from the publication list in data.js. Do not edit by hand.\n")
        f.write("const NET = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
    return data


if __name__ == "__main__":
    d = write_network_js(os.path.dirname(os.path.abspath(__file__)))
    print(d["stats"])
    for g in d["groups"]:
        print(g)
    print(d["nodes"][:12])
