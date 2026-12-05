import { isBoolean, isDigit, isHexDigit, isIdentifierPart, isIdentifierStart, isKeyword, isNewLine, isNull, isOctalDigit, isOperator, isWhiteSpace } from "../util/token-utils.ts";
import { Token, tokenTypes } from "./types.ts";

export type TokenizerOptions = {
    source: string,
    start?: number,
    end?: number
};

export class Tokenizer {

    private _source: string = "";

    private _start: number = -1;

    private _prevIndex: number = -1;

    private _index: number = -1;

    private _end: number = -1;

    private scanFns: (() => (Token | void))[] = [
        this.scanOperator,
        this.scanNumber,
        this.scanString,
        this.scanKeywordOrLiteral
    ];

    constructor(options: TokenizerOptions) {
        this.reset(options);
    }

    reset(options: TokenizerOptions) {
        this._source = options.source;
        const start = options.start ?? 0;
        const end = options.end ?? options.source.length;
        if (start > end) throw Error(`start: ${start} > end: ${end}`);

        this._start = start;
        this._prevIndex = start;
        this._index = start;
        this._end = end;
    }

    next(): Token {
        this.skipWhiteSpace();

        if (this.eof) {
            return this.createToken("eof");
        }
        
        let token: Token | void
        for (const fn of this.scanFns) {
            token = fn.call(this);
            if (token) break;
        }

        return token!;
    }

    private skipWhiteSpace() {
        while (!this.eof && isWhiteSpace(this.char)) {
            this.advancedChar;
        }
        this.updatePrevIndex();
    }

    private scanOperator() {
        let content = ""
        while (!this.eof && isOperator(content + this.char)) {
            content += this.char;
            this.advancedChar;
        }

        return this.createTokenIfNeeded(content);
    }

    private scanKeywordOrLiteral() {
        if (!isIdentifierStart(this.char)) return;

        this.advancedChar;
        while (!this.eof && isIdentifierPart(this.char)) {
            this.advancedChar
        }

        const content = this.slice();
        if (isKeyword(content) || isBoolean(content) || isNull(content)) return this.createTokenIfNeeded(content);
        return this.createTokenIfNeeded("identifier");
    }

    private scanNumber() {
        // 0x[a-fA-F0-9]+ -> Hex Number
        if (this.char == '0' && this.charAt(1) == 'x' && isHexDigit(this.charAt(2))) {
            this._index += 2;
            while (!this.eof && isHexDigit(this.char)) {
                this.advancedChar;
            }
            return this.createTokenIfNeeded("number");
        }

        // 0o[0-7]+ -> Octal Number
        if (this.char == '0' && this.charAt(1) == 'o' && isOctalDigit(this.charAt(2))) {
            this._index += 2;
            while (!this.eof && isOctalDigit(this.char)) {
                this.advancedChar;
            }
            return this.createTokenIfNeeded("number");
        }

        // [0-9]+ -> Decimal Number
        while (!this.eof && isDigit(this.char)) {
            this.advancedChar;
        }
        return this.createTokenIfNeeded("number");
    }

    private scanString() {
        const prefixChar = this.char;
        if (prefixChar != "\"" && prefixChar != "'" && prefixChar != "`") return;
        this.advancedChar;

        while (!this.eof && !isNewLine(this.char) && this.char != prefixChar) {
            this.advancedChar;
        }

        if (this.char != prefixChar) return this.trace();
        this.advancedChar;
        return this.createTokenIfNeeded("string");
    }

    private createTokenIfNeeded(name: string): Token | void {
        if (this.prevIndex == this.index) return;
        return this.createToken(name);
    }

    protected createToken(name: string): Token {
        const tokenType = tokenTypes.get(name);
        if (!tokenType) {
            throw new Error(`Cannot get token type named '${name}'`);
        }

        const token = new Token(tokenType);
        token.value = this.slice();
        token.start = this.prevIndex;
        token.end = this.index;
        this.updatePrevIndex();
        return token;
    }

    private trace() {
        this._index = this.prevIndex;
    }

    private updatePrevIndex() {
        this._prevIndex = this.index;
    }

    slice(start: number = this.prevIndex, end: number = this.index): string {
        return this.source.substring(start, end);
    }

    get advancedChar(): string { this._index++; return this.char; }
    get eof(): boolean { return this.index >= this.end; }
    get source(): string { return this._source; }
    get start(): number { return this._start; }
    get prevIndex(): number { return this._prevIndex; }
    get index(): number { return this._index; }
    get end(): number { return this._end; }
    get length(): number { return this.end - this.start; }
    get char(): string { return this.charAt(); }
    charAt(offset: number = 0): string {
        if (this.index + offset >= this.end) return '\0';
        return this.source[this.index + offset]!;
    }
}

export function tokenize(source: string): Token[] {
    const tokenizer = new Tokenizer({ source });
    const tokens: Token[] = [];
    let token = tokenizer.next();
    while (token.type.name != "eof") {
      tokens.push(token);
      token = tokenizer.next();
    }
    return tokens;
}