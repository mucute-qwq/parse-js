import { isBoolean, isDigit, isHexDigit, isIdentifierPart, isIdentifierStart, isKeyword, isNewLine, isNull, isOctalDigit, isOperator, isWhiteSpace } from "../util/token-utils.ts";
import { Token, tokenTypes } from "./types.ts";

export type TokenizerOptions = {
    source: string,
    start?: number,
    end?: number
};

export class Tokenizer {

    private _tokens: Token[] = [];

    private _isPushed: boolean = false;

    private _source: string = "";

    private _start: number = -1;

    private _prevIndex: number = -1;

    private _index: number = -1;

    private _end: number = -1;

     private _eofToken = new Token(tokenTypes.get("eof")!);

    constructor(options: TokenizerOptions) {
        this.reset(options);
    }

    reset(options: TokenizerOptions) {
        this._tokens.splice(0, this._tokens.length);
        this._isPushed = false;
        this._source = options.source;
        const start = options.start ?? 0;
        const end = options.end ?? options.source.length;
        if (start > end) throw Error(`start: ${start} > end: ${end}`);

        this._start = start;
        this._prevIndex = start;
        this._index = start;
        this._end = end;
        this._eofToken.start = this._end;
        this._eofToken.end = this._end;
    }

    next(): Token {
        this._isPushed = false;
        if (this.eof) {
            return this.finish();
        }

        this.skipWhiteSpace();
        this.scanOperator();
        this.scanKeywordOrLiteral();

        if (this.eof) {
            return this.finish();
        }

        return this.tokens[this.tokens.length - 1]!
    }

    private finish(): Token {
        const lastToken = this.tokens[this.tokens.length - 1];
        if (lastToken === this.eofToken) {
            return this.eofToken;
        }

        this.tokens.push(this.eofToken);
        return this.eofToken;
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

        const content = this.slice();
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
        token.value = this.slice();
        token.start = this.prevIndex;
        token.end = this.index;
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

    slice(start: number = this.prevIndex, end: number = this.index): string {
        return this.source.substring(start, end);
    }

    get advancedChar(): string { this._index++; return this.char; }
    get eof(): boolean { return this.index >= this.end; }
    get tokens(): Token[] { return this._tokens; }
    get source(): string { return this._source; }
    get start(): number { return this._start; }
    get prevIndex(): number { return this._prevIndex; }
    get index(): number { return this._index; }
    get end(): number { return this._end; }
    get length(): number { return this.end - this.start; }
    get char(): string { return this.charAt(); }
    get eofToken(): Token { return this._eofToken; }
    charAt(offset: number = 0): string {
        if (this.index + offset >= this.end) return '\0';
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