import { AssignmentExpression, AssignmentExpression, ASTNode, BinaryExpression, Expression, Identifier, Literal, Program, Statement, UnaryExpression, UpdateExpression, VariableDeclaration, VariableDeclaration, VariableDeclarator, type VariableDeclarationKindType, type VariableDeclaratorInitType } from "../ast/asts";
import { Tokenizer } from "../tokenize/tokenizer";
import { operatorTokenTypes, Token, tokenTypes } from "../tokenize/types";

type ParserOptions = {
  source: string,
  start?: number,
  end?: number
};

export class Parser extends Tokenizer {

  private _tokenIndex = -1;

  constructor(options: ParserOptions) {
    const { source, start, end } = options;
    super({ source, start, end });
    this._tokenIndex = -1;
  }

  override reset(options: ParserOptions) {
    const { source, start, end } = options;
    super.reset({ source, start: start, end });
    this._tokenIndex = -1;
  }

  parse() { return this.parseProgram(); }

  parseProgram(): Program {
    return this.runInRange(() => {
      const program = new Program();

      while (!this.eof) {
        program.body.push(this.parseStatement());
      }

      return program;
    });
  }

  parseStatement(): Statement {
    this.next();
    switch (this.token.type.name) {
      case "var":
      case "let":
      case "const":
        return this.parseVariableDeclaration();
      default:
        this.unexpected();
    }
  }

  parseVariableDeclaration(): VariableDeclaration {
    return this.runInRange(() => {
      const variableDeclaration = new VariableDeclaration();
      variableDeclaration.kind = this.token.type.name as VariableDeclarationKindType;

      this.next();
      while (!this.eof) {
        variableDeclaration.declarations.push(this.parseVariableDeclarator());
      }

      return variableDeclaration;
    });
  }

  parseVariableDeclarator(): VariableDeclarator {
    return this.runInRange(() => {
      const variableDeclarator = new VariableDeclarator();
      const id = this.parseIdentifier();
      variableDeclarator.id = id;

      if (!this.eat("=")) return variableDeclarator;

      variableDeclarator.init = this.parseExpression();

      return variableDeclarator;
    });
  }

  parseExpression(): Expression {
    return this.runInRange(() => {
      let expression = this.parseExprAtom();

      while (!this.eof && this.token.type.isBinary) {
        const binaryOp = this.token;

        this.next();
        let right = this.parseExprAtom();
        
        const binaryExpression = new BinaryExpression(expression.start, right.end);
        binaryExpression.left = expression;
        binaryExpression.operator = this.slice(binaryOp.start, binaryOp.end);
        binaryExpression.right = right;

        if (expression instanceof BinaryExpression) {
          const lastBinaryOp = operatorTokenTypes.get(expression.operator)!;
          if (lastBinaryOp.priority >= binaryOp.type.priority) {
            expression = binaryExpression;
          } else {
            console.log(expression);
            console.log(right);
            
            binaryExpression.left = expression.right;
            expression.right = binaryExpression;
          }
        } else {
          expression = binaryExpression;
        }
      }

      return expression;
    });
  }

  private parseExprAtom(): Expression {
    if (this.eat("(")) {
      const expression = this.parseExpression();
      this.expect(")");
      return expression;
    }

    if (this.token.type.isUnary) {
      const unaryExpression = new UnaryExpression(this.token.start);
      unaryExpression.operator = this.slice(this.token.start, this.token.end);
      unaryExpression.prefix = true;

      this.next();
      unaryExpression.argument = this.parseExpression();
      unaryExpression.end = this.token.end;
      return unaryExpression;
    }

    if (this.token.type.isUpdate) {
      const updateExpression = new UpdateExpression(this.token.start);
      updateExpression.operator = this.slice(this.token.start, this.token.end);
      updateExpression.prefix = true;

      this.next();
      updateExpression.argument = this.parseExpression();
      updateExpression.end = this.token.end;
      return updateExpression;
    }

    let exprAtom;
    if (this.match("identifier")) {
      exprAtom = this.parseIdentifier();
    } else {
      exprAtom = this.parseLiteral();
    }
    
    if (this.token.type.isUpdate) {
      const updateExpression = new UpdateExpression(exprAtom.start, this.token.end);
      updateExpression.operator = this.slice(this.token.start, this.token.end);
      updateExpression.prefix = false;
      updateExpression.argument = exprAtom;

      this.next();
      return updateExpression;
    }

    if (this.token.type.isAssign) {
      const assignmentExpression = new AssignmentExpression(exprAtom.start);
      assignmentExpression.operator = this.slice(this.token.start, this.token.end);
      assignmentExpression.left = exprAtom;

      this.next();
      assignmentExpression.right = this.parseExpression();
      assignmentExpression.end = this.token.end;
      return assignmentExpression;
    }

    return exprAtom;
  }

  parseLiteral(): Literal {
    const token = this.token;
    
    const literal = new Literal(token.start, token.end);
    literal.raw = this.slice(literal.start, literal.end);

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

    this.next();
    return literal;
  }

  parseIdentifier(): Identifier {
    const token = this.expect("identifier");
    const identifier = new Identifier(token.start, token.end);
    identifier.name = this.slice(token.start, token.end);
    return identifier;
  }

  private runInRange<T extends ASTNode>(callback: () => T): T {
    const start = this.index;
    const astNode = callback();
    astNode.start = start;
    astNode.end = this.index;
    return astNode;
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

  get token(): Token {
    return this.tokenAt()!;
  }

  tokenAt(offset: number = 0): Token {
    if (this.tokenIndex + offset > this.tokens.length) return this.eofToken;
    return this.tokens[this.tokenIndex + offset]!;
  }

  get tokenIndex(): number { return this._tokenIndex; }

  override next(): Token {
    const token = super.next()
    if (this.tokenIndex < this.tokens.length) {
      ++this._tokenIndex;
    }
    return token;
  }

}

export function parse(source: string): Program {
  const parser = new Parser({ source });
  return parser.parse();
}