export enum ASTType {
  Program,
  ExpressionStatement,
  Literal,
  Identifier
}

export abstract class ASTNode {
  abstract type: ASTType;
  startIndex: number = 0;
  endIndex: number = 0;

  constructor() { }
}

export type SourceType = "module" | "commonjs";

export class Program extends ASTNode {
  override readonly type = ASTType.Program;
  body: Statement[] = [];
  sourceType: SourceType = "module";
}

export abstract class Statement extends ASTNode { }

export class ExpressionStatement extends Statement {
  override readonly type = ASTType.ExpressionStatement;

  constructor(public expression: Expression) {
    super();
  }
}

export abstract class Expression extends ASTNode { }

export type LiteralType = boolean | number | string | null;

export class Literal extends Expression {
  override readonly type = ASTType.Literal;
  value: LiteralType = null;
  raw: string = ""
}

export class Identifier extends Expression {
  override readonly type = ASTType.Identifier;
  name: string = ""
}