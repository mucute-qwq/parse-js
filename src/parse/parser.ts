import { AssignmentExpression, ASTNode, BinaryExpression, EmptyStatement, Expression, ExpressionStatement, Identifier, Literal, Program, SequenceExpression, Statement, UnaryExpression, UpdateExpression, VariableDeclaration, VariableDeclarator, type VariableDeclarationKindType, type VariableDeclaratorInitType } from "../ast/asts";
import { Tokenizer } from "../tokenize/tokenizer";
import { operatorTokenTypes, Token, tokenTypes } from "../tokenize/types";
import { Stack } from "../util/stack";
import { isNewLine } from "../util/token-utils";

type ParserOptions = {
  source: string,
  start?: number,
  end?: number
};

export class Parser {

  private _source: string = "";

  private _start: number = -1;

  private _end: number = -1;

  private _tokens: Token[] = [];

  private _tokenIndex: number = -1;

  constructor(options: ParserOptions) {
    this.reset(options);
  }

  reset(options: ParserOptions) {
    this._source = options.source;
    const start = options.start ?? 0;
    const end = options.end ?? options.source.length;
    if (start > end) throw Error(`start: ${start} > end: ${end}`);

    this._start = start;
    this._end = end;
    this._tokens = [];
    this._tokenIndex = -1;
  }

  parse() { return this.parseProgram(); }

  parseProgram(): Program {
    const program = new Program(this._start, this._end);

    const tokenizer = new Tokenizer({ source: this._source, start: this._start, end: this._end });
    let token = tokenizer.next();
    while (token.type.name != "eof") {
      this._tokens.push(token);
      token = tokenizer.next();
    }

    this.next();
    while (!this.eof) {
      program.body.push(this.parseStatement());
    }

    return program;
  }

  parseStatement(): Statement {
    switch (this.token.type.name) {
      case "var":
      case "let":
      case "const":
        return this.parseVariableDeclaration();
      case ";":
        return this.parseEmptyStatement();
      default:
        return this.parseExpressionStatement();
    }
  }

  parseExpressionStatement(): ExpressionStatement {
    const expressionStatement = this.startNode(new ExpressionStatement());
    expressionStatement.expression = this.parseExpression();

    this.endNode(expressionStatement);
    this.semicolon();
    return expressionStatement;
  }

  parseEmptyStatement(): EmptyStatement {
    const emptyStatement = this.startNode(new EmptyStatement());
    this.expect(";");

    return this.endNode(emptyStatement);
  }

  parseVariableDeclaration(): VariableDeclaration {
    const variableDeclaration = this.startNode(new VariableDeclaration());
    variableDeclaration.kind = this.token.type.name as VariableDeclarationKindType;

    this.expect("var", "let", "const");
    do {
      variableDeclaration.declarations.push(this.parseVariableDeclarator());
    } while (this.eat(","))

    this.endNode(variableDeclaration);

    this.semicolon();
    return variableDeclaration;

  }

  parseVariableDeclarator(): VariableDeclarator {
    const variableDeclarator = this.startNode(new VariableDeclarator());
    const id = this.parseIdentifier();
    variableDeclarator.id = id;

    if (!this.eat("=")) return this.endNode(variableDeclarator);


    variableDeclarator.init = this.parseExpression(false);
    return this.endNode(variableDeclarator);

  }

  parseExpression(parseSequence: boolean = true): Expression {
    let left = this.parseExprAtom();
    const convertStack = new Stack<Token>();
    const postfixStack: (Token | Expression)[] = [left];
    const expressionTreeStack = new Stack<Expression>();
    while (!this.eof && this.token.type.isBinary) {
      while (!convertStack.isEmpty() && convertStack.top()!.type.priority >= this.token.type.priority && !this.token.type.isRightAssociative) {
        postfixStack.push(convertStack.pop()!);
      }
      convertStack.push(this.token);

      this.next();

      let right = this.parseExprAtom();
      postfixStack.push(right);
    }
    while (!convertStack.isEmpty()) postfixStack.push(convertStack.pop()!);

    for (const value of postfixStack) {
      if (value instanceof Expression) {
        expressionTreeStack.push(value);
        continue;
      }

      const binaryExpression = new BinaryExpression();
      binaryExpression.right = expressionTreeStack.pop()!;
      binaryExpression.left = expressionTreeStack.pop()!;
      binaryExpression.start = binaryExpression.left.start;
      binaryExpression.end = binaryExpression.right.end;
      binaryExpression.operator = this.slice(value.start, value.end);
      expressionTreeStack.push(binaryExpression);
      left = expressionTreeStack.pop()!;
    }

    if (parseSequence && this.match(",")) {
      const sequenceExpression = this.startNodeAtNode(new SequenceExpression(), left);
      sequenceExpression.expressions.push(left);
      while (!this.eof && this.eat(",")) {
        sequenceExpression.expressions.push(this.parseExpression(false));
      }

      return this.endNode(sequenceExpression);
    }

    return left;
  }

  private parseExprAtom(): Expression {
    if (this.eat("(")) {
      const expression = this.parseExpression();
      this.expect(")");
      return expression;
    }

    if (this.token.type.isUnary) {
      const unaryExpression = this.startNode(new UnaryExpression());
      unaryExpression.operator = this.slice(this.token.start, this.token.end);
      unaryExpression.prefix = true;

      this.next();
      unaryExpression.argument = this.parseExpression();
      return this.endNode(unaryExpression);
    }

    if (this.token.type.isUpdate) {
      const updateExpression = this.startNode(new UpdateExpression());
      updateExpression.operator = this.slice(this.token.start, this.token.end);
      updateExpression.prefix = true;

      this.next();
      updateExpression.argument = this.parseExpression();
      return this.endNode(updateExpression);
    }

    let exprAtom;
    if (this.match("identifier")) {
      exprAtom = this.parseIdentifier();
    } else {
      exprAtom = this.parseLiteral();
    }

    if (this.token.type.isUpdate) {
      const updateExpression = this.startNodeAtNode(new UpdateExpression(), exprAtom);
      updateExpression.operator = this.slice(this.token.start, this.token.end);
      updateExpression.prefix = false;
      updateExpression.argument = exprAtom;

      this.next();
      return this.endNode(updateExpression);
    }

    if (this.token.type.isAssign) {
      const assignmentExpression = this.startNodeAtNode(new AssignmentExpression(), exprAtom);
      assignmentExpression.operator = this.slice(this.token.start, this.token.end);
      assignmentExpression.left = exprAtom;

      this.next();
      assignmentExpression.right = this.parseExpression();
      return this.endNode(assignmentExpression);
    }

    return this.endNode(exprAtom);
  }

  parseLiteral(): Literal {
    const token = this.token;

    const literal = this.startNode(new Literal());
    literal.raw = this.slice(token.start, token.end);

    switch (this.token.type.name) {
      case "string":
        literal.value = this.slice(token.start + 1, token.end - 1);
        break;

      case "number":
        literal.value = Number(literal.raw);
        break;

      case "boolean":
        literal.value = Boolean(literal.raw);
        break;

      case "null":
        literal.value = null;
        break;

      default:
        return this.unexpected();
    }

    this.expect("string", "number", "boolean", "null");
    return this.endNode(literal);
  }

  parseIdentifier(): Identifier {
    const identifier = this.startNode(new Identifier());
    const token = this.expect("identifier");
    identifier.name = this.slice(token.start, token.end);
    return this.endNode(identifier);
  }

  private semicolon() {
    const prevToken = this.tokens[this.tokenIndex - 1]!;
    for (let index = prevToken.end; index < this.token.start; index++) {
      if (isNewLine(this._source[index]!)) {
        return;
      }
    }

    this.expect("eof", ";")
  }

  private match(...names: string[]): Token | void {
    const token = this.token;
    for (let index = 0; index < names.length; index++) {
      if (token.type.name == names[index]) {
        return token;
      }
    }
  }

  private eat(...names: string[]): Token | void {
    const token = this.token;
    if (!this.match(...names)) {
      return
    }

    this.next();
    return token;
  }

  private expect(...names: string[]): Token {
    const token = this.token;
    if (!this.eat(...names)) {
      return this.unexpected();
    }

    return token;
  }

  private unexpected(): never {
    throw new SyntaxError(`Invalid or unexpected token ${this.token.type.name} at index ${this.token.start}`);
  }

  private startNode<T extends ASTNode>(astNode: T, start: number = this.token.start): T {
    astNode.start = start;
    return astNode;
  }

  private startNodeAtNode<T extends ASTNode, E extends ASTNode>(node: T, atNode: E) {
    node.start = atNode.start;
    return node;
  }

  private endNode<T extends ASTNode>(astNode: T, end: number = this.token.start): T {
    astNode.end = end;
    return astNode;
  }

  private endNodeAtNode<T extends ASTNode, E extends ASTNode>(node: T, atNode: E) {
    node.end = atNode.end;
    return node;
  }

  get tokens() { return this._tokens; }
  get token() {
    if (this.eof) {
      const eofToken = new Token(tokenTypes.get("eof")!);
      eofToken.start = this.tokens[this.tokens.length - 1]?.end ?? 0;
      eofToken.end = this.tokens[this.tokens.length - 1]?.end ?? 0;
      return eofToken;
    }
    return this.tokens[this.tokenIndex]!;
  }
  get tokenIndex() { return this._tokenIndex; }
  get eof(): boolean { return this.tokenIndex >= this.tokens.length; }
  next(): Token {
    this._tokenIndex++;
    return this.token;
  }
  slice(start: number, end: number): string {
    return this._source.substring(start, end);
  }

}

export function parse(source: string): Program {
  const parser = new Parser({ source });
  return parser.parse();
}