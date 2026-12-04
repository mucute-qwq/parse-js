import fs from "node:fs";
import { tokenize } from "./tokenize/tokenizer";
import { parse } from "./parse/parser";

const source: string = `var a >>>= 10;`;

const tokens = tokenize(source);

// const ast = parse(source);
fs.rmSync("out", {
  force: true,
  recursive: true
});

fs.mkdirSync("out");
fs.writeFileSync("out/tokenize.json", JSON.stringify(tokens, null, 4));
// fs.writeFileSync("out/ast.json", JSON.stringify(ast, null, 4));
