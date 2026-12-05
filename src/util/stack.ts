export class Stack<T> {

    private _values: T[] = [];

    push(value: T) {
        this._values.push(value)
    }

    pop(): T | undefined {
        return this._values.pop();
    }

    top(): T | undefined {
        return this._values[this._values.length - 1];
    }

    isEmpty(): boolean {
        return this._values.length == 0;
    }

    value() { return this._values; }

}