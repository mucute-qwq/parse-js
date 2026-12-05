import fs from "node:fs";
import { tokenize } from "./tokenize/tokenizer";
import { parse } from "./parse/parser";

const source: string = fs.readFileSync("source.js").toString();


fs.rmSync("out", {
  force: true,
  recursive: true
});
fs.mkdirSync("out");

const tokens = tokenize(source);
fs.writeFileSync("out/tokenize.json", JSON.stringify(tokens, null, 4));

const ast = parse(source);
fs.writeFileSync("out/ast.json", JSON.stringify(ast, null, 4));
