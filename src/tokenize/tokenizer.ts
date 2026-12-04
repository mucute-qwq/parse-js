import { isBoolean, isDigit, isHexDigit, isIdentifierPart, isIdentifierStart, isKeyword, isNewLine, isNull, isOctalDigit, isOperator, isWhiteSpace } from "../util/token-utils.ts";
import { TokenType, Token, tokenTypes, keywordTokenTypes } from "./types.ts";

export type TokenizerOptions = {
    source: string,
    startIndex?: number,
    endIndex?: number
};

export class Tokenizer {

    private _tokens: Token[] = [];

    private _isPushed: boolean = false;

    private _source: string = "";

    private _startIndex: number = -1;

    private _prevIndex: number = -1;

    private _index: number = -1;

    private _endIndex: number = -1;

    constructor(options: TokenizerOptions) {
        this.reset(options);
    }

    reset(options: TokenizerOptions) {
        this._tokens.splice(0, this._tokens.length);
        this._isPushed = false;
        this._source = options.source;
        const startIndex = options.startIndex ?? 0;
        const endIndex = options.endIndex ?? options.source.length;
        if (startIndex > endIndex) throw Error(`startIndex: ${startIndex} > endIndex: ${endIndex}`);

        this._startIndex = startIndex;
        this._prevIndex = startIndex;
        this._index = startIndex;
        this._endIndex = endIndex;
    }

    next() {
        this._isPushed = false;
        if (this.eof) {
            return;
        }

        this.skipWhiteSpace();
        this.scanOperator();
        this.scanKeywordOrLiteral();

        if (!this._isPushed) {
            console.log(this._tokens);
            console.error(new SyntaxError(`Index: ${this.index} and unexpected char: '${this.char}'`));
            this._index = this.endIndex;
            this.push("eof");
            return;
        }

        if (this.eof) {
            this.push("eof");
            return;
        }
    }

    private skipWhiteSpace() {
        while (!this.eof && isWhiteSpace(this.char)) {
            this.advancedChar;
        }
        this.updatePrevIndex();
    }

    private scanOperator() {
        if (this._isPushed) return;

        let content = ""
        while (!this.eof && isOperator(content + this.char)) {
            content += this.char;
            this.advancedChar;
        }

        this.pushIfNeeded(content);
    }

    private scanKeywordOrLiteral() {
        this.scanNumber();
        this.scanString();
        if (this._isPushed) return;

        if (!isIdentifierStart(this.char)) return;

        this.advancedChar;
        while (!this.eof && isIdentifierPart(this.char)) {
            this.advancedChar
        }

        const content = this.source.substring(this.prevIndex, this.index);
        if (isKeyword(content) || isBoolean(content) || isNull(content)) return this.pushIfNeeded(content);
        this.pushIfNeeded("identifier");
    }

    private scanNumber() {
        if (this._isPushed) return;
        // 0x[a-fA-F0-9]+ -> Hex Number
        if (this.char == '0' && this.charAt(1) == 'x' && isHexDigit(this.charAt(2))) {
            this._index += 2;
            while (!this.eof && isHexDigit(this.char)) {
                this.advancedChar;
            }
            this.pushIfNeeded("number");
            return
        }

        // 0o[0-7]+ -> Octal Number
        if (this.char == '0' && this.charAt(1) == 'o' && isOctalDigit(this.charAt(2))) {
            this._index += 2;
            while (!this.eof && isOctalDigit(this.char)) {
                this.advancedChar;
            }
            this.pushIfNeeded("number");
            return
        }

        // [0-9]+ -> Decimal Number
        while (!this.eof && isDigit(this.char)) {
            this.advancedChar;
        }
        this.pushIfNeeded("number");
    }

    private scanString() {
        if (this._isPushed) return;

        const prefixChar = this.char;
        if (prefixChar != "\"" && prefixChar != "'" && prefixChar != "`") return;
        this.advancedChar;

        while (!this.eof && !isNewLine(this.char) && this.char != prefixChar) {
            this.advancedChar;
        }

        if (this.char != prefixChar) return this.trace();
        this.advancedChar;
        this.pushIfNeeded("string");
    }

    private pushIfNeeded(name: string) {
        if (this.prevIndex == this.index) return;
        this.push(name);
    }

    private push(name: string) {
        const tokenType = tokenTypes.get(name);
        if (!tokenType) {
            throw new Error(`Cannot get token type named '${name}'`);
        }

        const token = new Token(tokenType);
        token.value = this.source.substring(this.prevIndex, this.index);
        token.startIndex = this.prevIndex;
        token.endIndex = this.index;
        this.tokens.push(token);
        this._isPushed = true;
        this.updatePrevIndex();
    }

    private trace() {
        this._index = this.prevIndex;
    }

    private updatePrevIndex() {
        this._prevIndex = this.index;
    }

    get advancedChar(): string { this._index++; return this.char; }
    get eof(): boolean { return this.index >= this.endIndex; }
    get tokens(): Token[] { return this._tokens; }
    get source(): string { return this._source; }
    get startIndex(): number { return this._startIndex; }
    get prevIndex(): number { return this._prevIndex; }
    get index(): number { return this._index; }
    get endIndex(): number { return this._endIndex; }
    get length(): number { return this.length; }
    get char(): string { return this.charAt(); }
    charAt(offset: number = 0): string {
        if (this.index + offset >= this.endIndex) return '\0';
        return this.source[this.index + offset]!;
    }
}

export function tokenize(source: string): Token[] {
    const tokenizer = new Tokenizer({ source });
    const tokens = tokenizer.tokens
    while (!tokenizer.eof) {
        tokenizer.next();
    } tokens.pop
    const lastToken = tokens.pop();
    if (lastToken?.type.name != "eof") throw new Error(`Last token is: ${lastToken?.type.name}, not eof`);
    return tokens;
}