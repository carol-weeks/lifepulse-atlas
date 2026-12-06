#!/usr/bin/env python3
"""Copy data/world_data.json and data/daily_quotes.json into mobile/www/data.js
for the phone apps. Run from the project folder: python3 mobile/tools/export_data.py"""
import json
import os

root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
with open(os.path.join(root, "data", "world_data.json"), encoding="utf-8") as f:
    world = json.load(f)
with open(os.path.join(root, "data", "daily_quotes.json"), encoding="utf-8") as f:
    quotes = json.load(f)
out = os.path.join(root, "mobile", "www", "data.js")
with open(out, "w", encoding="utf-8") as f:
    f.write("// Made by mobile/tools/export_data.py from the data folder. Do not edit by hand.\n")
    f.write("window.WORLD_DATA = " + json.dumps(world, ensure_ascii=False, indent=1) + ";\n")
    f.write("window.DAILY_QUOTES = " + json.dumps(quotes, ensure_ascii=False, indent=1) + ";\n")
print("wrote", out)
