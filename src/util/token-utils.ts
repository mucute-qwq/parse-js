import { keywordTokenTypes, operatorTokenTypes } from "../tokenize/types";

export function isNewLine(char: string): boolean {
    const charCode = char.charCodeAt(0);
    return charCode == 0x0A || charCode == 0x0D || charCode == 0x2028 || charCode == 0x2029;
}

export function isWhiteSpace(char: string): boolean {
    const charCode = char.charCodeAt(0);
    return isNewLine(char) || charCode == 0x20 || charCode == 0x09 || charCode == 0x0B || charCode == 0x0C ||
        charCode == 0xA0 || charCode == 0xFEFF || charCode == 0x1680 || (charCode >= 0x2000 && charCode <= 0x200A) ||
        charCode == 0x202F || charCode == 0x205F || charCode == 0x3000;
}

export function isIdentifierStart(char: string): boolean {
    const charCode = char.charCodeAt(0);
    if (charCode < 128) return (charCode >= 65 && charCode <= 90) || (charCode >= 97 && charCode <= 122) || charCode == 36 || charCode == 95;
    return /^\p{ID_Start}$/u.test(char);
}

export function isIdentifierPart(char: string): boolean {
    const charCode = char.charCodeAt(0);
    return (charCode >= 65 && charCode <= 90) || (charCode >= 97 && charCode <= 122) || (charCode >= 48 && charCode <= 57) || charCode == 36 || charCode == 95;
}

export function isKeyword(content: string): boolean {
    return keywordTokenTypes.get(content) != null;
}

export function isBoolean(content: string): boolean {
    return content == "false" || content == "true";
}

export function isNull(content: string): boolean {
    return content == "null";
}

export function isDigit(char: string): boolean {
    return char >= '0' && char <= '9';
}

export function isOctalDigit(char: string): boolean {
    return char >= '0' && char <= '7';
}

export function isHexDigit(char: string) {
    return isDigit(char) || (char >= 'a' && char <= 'f') || (char >= 'A' && char <= 'F');
}

export function isOperator(content: string): boolean {
    return operatorTokenTypes.get(content) != null;
}