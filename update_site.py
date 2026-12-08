"""Mise à jour du catalogue depuis le tableau Excel des fournisseurs.

Ce que fait le script :
  1. Relit le tableau (copie temporaire, même si Excel est ouvert).
  2. Met à jour automatiquement les PHOTOS qui viennent du tableau.
  3. Signale dans A_VERIFIER.txt :
       - les produits dont le texte a changé dans le tableau (le texte du tableau contient
         prix / noms / contacts : il n'est JAMAIS publié tel quel, on le relit avant),
       - les nouveaux produits "complets" (ligne verte) pas encore dans le catalogue.
  4. Publie sur GitHub (git add / commit / push) tout ce qui a changé dans le dossier.

Usage : double-clic sur MISE_A_JOUR_SITE.bat   (ou : python update_site.py --init  pour refaire la référence)
"""
import hashlib, json, os, shutil, subprocess, sys, tempfile, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
EXCEL = os.path.join(os.path.dirname(HERE), "Fournisseurs_Bornes_Multifonction.xlsx")
REFS = os.path.join(HERE, "refs.json")
REPORT = os.path.join(HERE, "A_VERIFIER.txt")

B, A, PI = "Bornes multifonction", "POS - Autres fournisseurs", "POS & Imprimantes"
# id produit -> (feuille, ligne)
ROWS = {
    "p01": (B, 2), "p02": (B, 12), "p03": (B, 3), "p04": (B, 7), "p05": (B, 16), "p06": (B, 19),
    "p07": (B, 20), "p08": (B, 5), "p09": (B, 15), "p10": (B, 4), "p11": (B, 10),
    "t01": (A, 7), "t02": (A, 8), "t03": (PI, 3), "t04": (PI, 4), "t05": (A, 28), "t06": (A, 3),
    "t07": (A, 4), "t08": (PI, 13), "t09": (A, 22), "t10": (A, 18), "t11": (A, 9), "t12": (PI, 5),
    "t13": (A, 30), "t14": (A, 5), "t15": (PI, 14), "t16": (A, 24), "t17": (A, 10), "t18": (PI, 6),
}
# photos du catalogue qui viennent des images du tableau : fichier -> (feuille, ligne, n° image dans la ligne)
PHOTOS = {
    "img/p08/1.jpg": (B, 5, 0), "img/p10/1.jpg": (B, 4, 0), "img/p11/1.jpg": (B, 10, 0),
    "img/p06/2.jpg": (B, 19, 0), "img/p06/3.jpg": (B, 18, 0), "img/p07/2.jpg": (B, 20, 0),
}
# colonnes lues pour détecter un changement de texte : type, produit, caractéristiques, garantie
TEXT_COLS = {B: (4, 5, 6, 11), A: (4, 5, 6, 10), PI: (4, 5, 6, 10)}
PENDING = ("modèle à proposer", "en attente", "a demander", "à demander", "pas encore")


def h(s):
    return hashlib.md5(s.encode("utf-8")).hexdigest()


def row_text(ws, sheet, r):
    return " | ".join(str(ws.cell(r, c).value or "") for c in TEXT_COLS[sheet])


def load():
    import openpyxl
    tmp = os.path.join(tempfile.gettempdir(), "catalogue_tableau_copie.xlsx")
    shutil.copy2(EXCEL, tmp)
    return openpyxl.load_workbook(tmp)


def photos(wb):
    out = {}
    for name in (B, A, PI):
        ws = wb[name]
        cnt = {}
        for im in ws._images:
            r = im.anchor._from.row + 1
            i = cnt.get(r, 0)
            cnt[r] = i + 1
            out[(name, r, i)] = im._data()
    return out


def snapshot(wb, imgs):
    texts = {pid: h(row_text(wb[s], s, r)) for pid, (s, r) in ROWS.items()}
    pics = {f: h(imgs[k].hex()) for f, k in PHOTOS.items() if k in imgs}
    return {"texts": texts, "pics": pics}


def save_jpg(data, dest):
    import io
    from PIL import Image
    im = Image.open(io.BytesIO(data))
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, "white")
        bg.paste(im, mask=im.split()[3])
        im = bg
    im = im.convert("RGB")
    im.thumbnail((1400, 1400))
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    im.save(dest, quality=88)


def new_complete_rows(wb):
    known = {(s, r) for s, r in ROWS.values()}
    found = []
    ws = wb[B]
    for r in range(2, ws.max_row + 1):
        e, f = str(ws.cell(r, 5).value or "").strip(), str(ws.cell(r, 6).value or "").strip()
        if not e or not f or (B, r) in known:
            continue
        if ws.cell(r, 2).fill.fgColor.rgb != "FFC6EFCE":  # vert = discussion terminée
            continue
        if any(k in (e + f).lower()[:200] for k in PENDING):
            continue
        found.append(f"{B} ligne {r} : {e[:90]}")
    for name in (A, PI):
        ws = wb[name]
        for r in range(2, ws.max_row + 1):
            e, f = str(ws.cell(r, 5).value or "").strip(), str(ws.cell(r, 6).value or "").strip()
            if not e or not f or (name, r) in known:
                continue
            if ws.cell(r, 5).fill.fgColor.rgb != "FFC6EFCE":
                continue
            d = str(ws.cell(r, 4).value or "").lower()
            if "mprimante" in d or not any(k in d for k in ("pos android", "unattended", "intégrée", "integree")):
                continue  # imprimantes / autres : hors catalogue
            found.append(f"{name} ligne {r} : {e[:90]}")
    return found


PROFORMA = os.path.join(os.path.dirname(HERE), "Proforma_TPE_non_bancaires_30-11-2026.xlsx")
PHOTO_DIR = os.path.join(os.path.dirname(HERE), "Fournisseurs_Bornes_Multifonction",
                         "Photos TPE non bancaires par modele (30-11)")
AUTO_JS = os.path.join(HERE, "auto.js")
# jamais publiés dans le catalogue clients (règle d'Oussema)
BLOCK = ("nexgo", "xgd", "pax", "verifone", "ingenico", "p300")


def slug(s):
    import re
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def known_ids():
    import re
    txt = open(os.path.join(HERE, "data.js"), encoding="utf-8").read()
    ids = set(re.findall(r'"([a-z0-9\-]+)":\s*\d+', txt))  # table nimg de data.js
    return ids


def auto_products(notes):
    """Produits du tableau TPE avec statut « Terminée » qui ne sont pas encore dans data.js :
    ajoutés automatiquement dans auto.js (nom du modèle + caractéristiques techniques + photo seulement,
    JAMAIS prix / fournisseur / contact)."""
    import re, glob, unicodedata
    if not os.path.exists(PROFORMA):
        return []
    import openpyxl
    tmp = os.path.join(tempfile.gettempdir(), "catalogue_proforma_copie.xlsx")
    shutil.copy2(PROFORMA, tmp)
    ws = openpyxl.load_workbook(tmp)["TPE non bancaires"]
    known = known_ids()
    out = []
    norm = lambda s: unicodedata.normalize("NFD", str(s or "")).encode("ascii", "ignore").decode().lower()
    for r in range(4, ws.max_row + 1):
        supplier, model, status = ws.cell(r, 1).value, ws.cell(r, 3).value, ws.cell(r, 16).value
        if not supplier or not model or norm(status).strip() != "terminee":
            continue
        if any(b in norm(supplier + " " + model) for b in BLOCK):
            continue
        name = re.split(r"\s*\(", str(model), 1)[0].strip()
        pid = slug(name)
        if not pid or any(pid == k or pid.startswith(k + "-") or k.startswith(pid + "-") for k in known):
            continue  # déjà dans le catalogue
        det = re.search(r"\((.*)\)", str(model), re.S)
        parts = [p.strip() for p in det.group(1).split(",")] if det else []
        spec, tags = [], []
        for p in parts:
            pl = p.lower()
            if pl.startswith("android"):
                spec.append(["Système", p]); tags.append(p)
            elif re.search(r"\d\s*go\s*\+\s*\d+\s*go", pl):
                spec.append(["Mémoire", p]); tags.append(p)
            elif "écran" in pl or "ecran" in pl:
                v = re.sub(r"(?i)^\W*[ée]cran\s*", "", p); spec.append(["Écran", v]); tags.append(v)
            elif p and not re.search(r"\d+\s*(usd|\$)", pl):
                spec.append(["Caractéristique", p])
        photo = next((f for f in glob.glob(os.path.join(PHOTO_DIR, "*")) if name.lower() in os.path.basename(f).lower()), None)
        if not photo:
            notes.append(f"PRODUIT COMPLET {name} : photo introuvable dans '{os.path.basename(PHOTO_DIR)}' -> pas encore publié")
            continue
        from PIL import Image
        import io
        buf = io.BytesIO(); Image.open(photo).convert("RGBA").save(buf, "PNG")
        save_jpg(buf.getvalue(), os.path.join(HERE, "img", pid, "1.jpg"))
        unatt = "unattended" in norm(model)
        out.append({"id": pid, "c": "unattended" if unatt else "non-bancaire", "n": name,
                    "s": "Terminal de paiement unattended pour bornes" if unatt else "TPE Android non bancaire",
                    "tags": tags[:4], "spec": spec, "warn": "", "n_img": 1})
        notes.append(f"AUTO : produit ajouté automatiquement au catalogue : {name} (nom + caractéristiques + photo)")
    return out


def write_auto(items):
    body = "(function(){const A=" + json.dumps(items, ensure_ascii=False) + \
           ";if(window.PRODUCTS)A.forEach(a=>window.PRODUCTS.push(a));})();\n"
    old = open(AUTO_JS, encoding="utf-8").read() if os.path.exists(AUTO_JS) else ""
    if body != old:
        open(AUTO_JS, "w", encoding="utf-8").write(body)


def git(*args):
    return subprocess.run(["git", *args], cwd=HERE, capture_output=True, text=True, encoding="utf-8", errors="replace")


def main():
    if "--auto-only" in sys.argv:  # test : régénère auto.js sans publier ni toucher refs.json
        notes = []
        items = auto_products(notes)
        write_auto(items)
        print("\n".join(notes) or "Aucun nouveau produit complet.")
        print(f"auto.js : {len(items)} produit(s)")
        return 0
    if not os.path.exists(EXCEL):
        print("Tableau introuvable :", EXCEL)
        return 1
    wb = load()
    imgs = photos(wb)
    snap = snapshot(wb, imgs)
    if "--init" in sys.argv or not os.path.exists(REFS):
        json.dump(snap, open(REFS, "w"), indent=1)
        print("Référence enregistrée (refs.json).")
        return 0
    ref = json.load(open(REFS))
    notes, updated = [], []
    # 1) photos
    for f, k in PHOTOS.items():
        if k in imgs and snap["pics"].get(f) != ref["pics"].get(f):
            save_jpg(imgs[k], os.path.join(HERE, f))
            updated.append(f)
    # 2) textes modifiés
    for pid, hv in snap["texts"].items():
        if hv != ref["texts"].get(pid):
            s, r = ROWS[pid]
            notes.append(f"TEXTE MODIFIE dans le tableau : produit {pid} ({s}, ligne {r}) -> à relire / mettre à jour dans data.js")
    # 2 bis) produits « Terminée » du tableau TPE ajoutés automatiquement (auto.js)
    auto_items = auto_products(notes)
    write_auto(auto_items)
    # 3) nouveaux produits complets
    for n in new_complete_rows(wb):
        notes.append("NOUVEAU PRODUIT complet à ajouter au catalogue : " + n)
    if notes:
        open(REPORT, "w", encoding="utf-8").write(
            "A VERIFIER (" + datetime.datetime.now().strftime("%d/%m/%Y %H:%M") + ")\n\n" + "\n".join(notes) + "\n")
        print("\n".join(notes))
        print("\n-> détails dans A_VERIFIER.txt : donne ce fichier à Claude pour mettre le catalogue à jour.")
    elif os.path.exists(REPORT):
        os.remove(REPORT)
    if updated:
        print("Photos mises à jour depuis le tableau :", ", ".join(updated))
    json.dump({"texts": ref["texts"], "pics": snap["pics"]}, open(REFS, "w"), indent=1)
    # 4) publication
    git("add", "-A")
    if not git("status", "--porcelain").stdout.strip():
        print("Rien à publier : le site est déjà à jour.")
        return 0
    msg = "Mise à jour " + datetime.datetime.now().strftime("%d/%m/%Y %H:%M")
    c = git("commit", "-m", msg)
    p = git("push", "origin", "main")
    if p.returncode != 0:
        print("ERREUR push :", p.stderr.strip()[-400:])
        return 1
    print("Site publié :", msg, "(visible sur le site dans 1 à 2 minutes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
