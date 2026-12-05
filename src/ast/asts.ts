export enum ASTNodeType {
  ASTNode = "ASTNode",
  Program = "Program",
  Statement = "Statement",
  VariableDeclaration = "VariableDeclaration",
  VariableDeclarator = "VariableDeclarator",
  ExpressionStatement = "ExpressionStatement",
  EmptyStatement = "EmptyStatement",
  SequenceExpression = "SequenceExpression",
  Expression = "Expression",
  AssignmentExpression = "AssignmentExpression",
  BinaryExpression = "BinaryExpression",
  UnaryExpression = "UnaryExpression",
  UpdateExpression = "UpdateExpression",
  Literal = "Literal",
  Identifier = "Identifier"
}

export abstract class ASTNode {
  type: ASTNodeType;
  start: number;
  end: number;

  constructor(start: number = 0, end: number = 0) {
    this.type = ASTNodeType.ASTNode;
    this.start = start;
    this.end = end;
  }

}

export type SourceType = "module" | "commonjs";

export type LiteralValueType = string | number | null | boolean

export type VariableDeclarationKindType = "var" | "let" | "const";

export type VariableDeclaratorInitType = Expression | null;

export class Program extends ASTNode {
  override type = ASTNodeType.Program;
  body: Statement[] = [];
  sourceType: SourceType =  "module";
}

export abstract class Statement extends ASTNode {
  override type = ASTNodeType.Statement;
}

export class VariableDeclaration extends Statement {
  override type = ASTNodeType.VariableDeclaration;
  declarations: VariableDeclarator[] = [];
  kind: VariableDeclarationKindType = "var";
}

export class VariableDeclarator extends ASTNode {
  override type = ASTNodeType.VariableDeclarator;
  id: Identifier = new Identifier();
  init: VariableDeclaratorInitType = null;
}

export class ExpressionStatement extends Statement {
  override type = ASTNodeType.ExpressionStatement;
  expression: Expression = new Literal();
}

export class EmptyStatement extends Statement {
  override type = ASTNodeType.EmptyStatement;
}

export class SequenceExpression extends Statement {
  override type = ASTNodeType.SequenceExpression;
  expressions: Expression[] = [];
}

export abstract class Expression extends ASTNode {
  override type = ASTNodeType.Expression;
}

export class AssignmentExpression extends Expression {
  override type = ASTNodeType.AssignmentExpression;
  operator: string = "";
  left: Expression = new Literal();
  right: Expression = new Literal();
}

export class BinaryExpression extends Expression {
  override type = ASTNodeType.BinaryExpression;
  left: Expression = new Literal();
  operator: string = "";
  right: Expression = new Literal();
}

export class UnaryExpression extends Expression {
  override type = ASTNodeType.UnaryExpression;
  operator: string = "";
  prefix: boolean = false;
  argument: Expression = new Literal();
}

export class UpdateExpression extends Expression {
  override type = ASTNodeType.UpdateExpression;
  operator: string = "";
  prefix: boolean = false;
  argument: Expression = new Literal();
}

export class Literal extends Expression {
  override type = ASTNodeType.Literal;
  value: LiteralValueType = null;
  raw: string = ""
}

export class Identifier extends Expression {
  override type = ASTNodeType.Identifier;
  name: string = ""
}