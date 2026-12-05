type TokenTypeOptions = {
  priority?: number,
  isAssign?: boolean,
  isPrefix?: boolean,
  isPostfix?: boolean,
  isBinary?: boolean,
  isRightAssociative?: boolean
}

export class TokenType {
  name: string;
  priority: number;
  isAssign?: boolean;
  isPrefix?: boolean;
  isPostfix?: boolean;
  isBinary?: boolean;
  isRightAssociative?: boolean;

  constructor(
    name: string,
    options: TokenTypeOptions = {}
  ) {
    this.name = name;
    this.priority = options.priority ?? 0;
    this.isAssign = options.isAssign ?? false;
    this.isPrefix = options.isPrefix ?? false;
    this.isPostfix = options.isPostfix ?? false;
    this.isBinary = options.isBinary ?? false;
    this.isRightAssociative = options.isRightAssociative ?? false;
  }

  get isUnary(): boolean { return this.isPrefix! && !this.isPostfix!; }

  get isUpdate(): boolean { return this.isPrefix! && this.isPostfix!; }

}

export class Token {
  start: number = 0;
  end: number = 0;
  value?: string;

  constructor(
    public type: TokenType
  ) { }
}

export const keywordTokenTypes = new Map<string, TokenType>();
export const operatorTokenTypes = new Map<string, TokenType>();
export const tokenTypes = new Map<string, TokenType>([
  createTokenType("eof"),
  createTokenType("null"),
  createTokenType("true"),
  createTokenType("false"),
  createTokenType("identifier"),
  createTokenType("string"),
  createTokenType("number"),

  createKeyword("var"),
  createKeyword("let"),
  createKeyword("const"),
  createKeyword("instanceof", { isBinary: true, priority: 10 }),
  createKeyword("delete", { isPrefix: true }),
  createKeyword("typeof", { isPrefix: true }),
  createKeyword("void", { isPrefix: true }),
  createKeyword("break"),
  createKeyword("case"),
  createKeyword("catch"),
  createKeyword("continue"),
  createKeyword("debugger"),
  createKeyword("default"),
  createKeyword("do"),
  createKeyword("else"),
  createKeyword("finally"),
  createKeyword("for"),
  createKeyword("function"),
  createKeyword("if"),
  createKeyword("new"),
  createKeyword("return"),
  createKeyword("switch"),
  createKeyword("throw"),
  createKeyword("try"),
  createKeyword("while"),
  createKeyword("with"),
  createKeyword("this"),
  createKeyword("super"),
  createKeyword("get"),
  createKeyword("set"),
  createKeyword("using"),
  createKeyword("of"),
  createKeyword("accessor"),
  createKeyword("in", { isBinary: true, priority: 10 }),
  createKeyword("async"),
  createKeyword("await"),
  createKeyword("yield"),
  createKeyword("static"),
  createKeyword("enum"),
  createKeyword("class"),
  createKeyword("export"),
  createKeyword("extends"),
  createKeyword("import"),

  createOperator("??", { isBinary: true, priority: 3 }),
  createOperator("||", { isBinary: true, priority: 4 }),
  createOperator("&&", { isBinary: true, priority: 5 }),
  createOperator("|", { isBinary: true, priority: 6 }),
  createOperator("^", { isBinary: true, priority: 7 }),
  createOperator("&", { isBinary: true, priority: 8 }),
  createOperator("<<", { isBinary: true, priority: 11 }),
  createOperator(">>", { isBinary: true, priority: 11 }),
  createOperator(">>>", { isBinary: true, priority: 11 }),
  createOperator("*", { isBinary: true, priority: 13 }),
  createOperator("/", { isBinary: true, priority: 13 }),
  createOperator("%", { isBinary: true, priority: 13 }),
  createOperator("**", { isBinary: true, priority: 14, isRightAssociative: true }),
  createOperator("+", { isBinary: true, isPrefix: true, priority: 12 }),
  createOperator("-", { isBinary: true, isPrefix: true, priority: 12 }),

  createOperator("=", { isAssign: true, priority: 2 }),
  createOperator("??=", { isAssign: true, priority: 2 }),
  createOperator("||=", { isAssign: true, priority: 2 }),
  createOperator("&&=", { isAssign: true, priority: 2 }),
  createOperator("|=", { isAssign: true, priority: 2 }),
  createOperator("^=", { isAssign: true, priority: 2 }),
  createOperator("&=", { isAssign: true, priority: 2 }),
  createOperator("<<=", { isAssign: true, priority: 2 }),
  createOperator(">>=", { isAssign: true, priority: 2 }),
  createOperator(">>>=", { isAssign: true, priority: 2 }),
  createOperator("*=", { isAssign: true, priority: 2 }),
  createOperator("/=", { isAssign: true, priority: 2 }),
  createOperator("%=", { isAssign: true, priority: 2 }),
  createOperator("**=", { isAssign: true, priority: 2 }),
  createOperator("+=", { isAssign: true, priority: 2 }),
  createOperator("-=", { isAssign: true, priority: 2 }),


  createOperator(",", { isBinary: false, priority: 2 }),
  createOperator("==", { isBinary: true, priority: 9 }),
  createOperator("===", { isBinary: true, priority: 9 }),
  createOperator("!=", { isBinary: true, priority: 9 }),
  createOperator("!==", { isBinary: true, priority: 9 }),
  createOperator("<", { isBinary: true, priority: 10 }),
  createOperator(">", { isBinary: true, priority: 10 }),
  createOperator("<=", { isBinary: true, priority: 10 }),
  createOperator(">=", { isBinary: true, priority: 10 }),

  createOperator("."),
  createOperator("["),
  createOperator("?."),
  createOperator("("),
  createOperator(")"),
  createOperator("]"),
  createOperator("{"),
  createOperator(":"),
  createOperator("..."),
  createOperator("?"),
  createOperator(";"),
  createOperator("}"),
  createOperator("=>"),

  createOperator("!", { isPrefix: true }),
  createOperator("~", { isPrefix: true }),
  createOperator("++", { isPrefix: true, isPostfix: true }),
  createOperator("--", { isPrefix: true, isPostfix: true }),


].map((value: TokenType) => [value.name, value]));


function createTokenType(name: string, options: TokenTypeOptions = {}): TokenType {
  return new TokenType(name, options)
}

function createKeyword(name: string, options: TokenTypeOptions = {}): TokenType {
  const tokenType = createTokenType(name, options);
  keywordTokenTypes.set(name, tokenType);
  return tokenType;
}

function createOperator(name: string, options: TokenTypeOptions = {}): TokenType {
  const tokenType = createTokenType(name, options);
  operatorTokenTypes.set(name, tokenType);
  return tokenType;
}