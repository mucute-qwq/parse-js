import { Program } from "../ast/asts";
import { Tokenizer } from "../tokenize/tokenizer";

type ParserOptions = {
  source: string,
  startIndex?: number,
  endIndex?: number
};

export class Parser extends Tokenizer {

  private _ast: Program | null = null;

  constructor(options: ParserOptions) {
    const { source, startIndex, endIndex } = options;
    super({ source, startIndex, endIndex });
  }

  override reset(options: ParserOptions) {
    const { source, startIndex, endIndex } = options;
    super.reset({ source, startIndex, endIndex });
    this._ast = null;
  }

  parse() { this.parseProgram(); }

  parseProgram() {
    const program = new Program();
    program.startIndex = this.startIndex;
    program.endIndex = this.endIndex;
    program.body = [];
    program.sourceType = "module";

    while (!this.eof) {
      this.next();
    }

    this._ast = program;
  }

  get ast() {
    return this._ast;
  }

}

export function parse(source: string): Program {
  const parser = new Parser({ source });
  parser.parse();
  return parser.ast!
}